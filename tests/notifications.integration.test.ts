import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { request } from "node:http";
import { test } from "node:test";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../src/server/db/schema";
import { processNextNotification } from "../src/server/modules/notifications/delivery-worker";
import { expoPushProvider } from "../src/server/modules/notifications/expo-push";

const url = process.env.NOTIFICATION_TEST_DATABASE_URL;
const api = process.env.NOTIFICATION_TEST_HTTP_URL;
const publicHost = "localhost";
const adminHost = "admin.fiskalis.test";
const noopProvider = expoPushProvider(undefined, async () => { throw new Error("Unexpected real push"); });

test("Expo sender uses a generic payload; tickets and receipts are different", async () => {
  const reply = [
    { data: [{ status: "ok", id: "ticket-123" }] },
    { data: {} },
    { data: { "ticket-123": { status: "error", details: { error: "DeviceNotRegistered" } } } },
  ];
  const requests: { url: string; body: unknown }[] = [];
  const provider = expoPushProvider("fixture-access-token", async (url, init) => {
    assert.equal(new Headers(init?.headers).get("authorization"), "Bearer fixture-access-token");
    requests.push({ url: String(url), body: JSON.parse(String(init?.body)) });
    return Response.json(reply.shift());
  });
  const { pushPayload } = await import("../src/server/modules/notifications/expo-push");
  assert.deepEqual(await provider.send(pushPayload("ExpoPushToken[fixture]", "opaque-id", "en")),
    { status: "ok", value: "ticket-123" });
  assert.deepEqual(requests[0]?.body, [{
    to: "ExpoPushToken[fixture]", title: "Fiskalis", body: "You have a new update in Fiskalis.",
    data: { notificationId: "opaque-id" }, ttl: 3600,
  }]);
  assert.deepEqual(await provider.receipt("ticket-123"), { status: "ok", value: "pending" });
  assert.deepEqual(await provider.receipt("ticket-123"), {
    status: "error", code: "DeviceNotRegistered", retryable: false,
  });
});

test("admin actions, notification ownership and push worker with local fixtures", { skip: !url || !api }, async () => {
  assert.equal(new URL(url!).hostname, "127.0.0.1", "Use a disposable local database");
  assert.equal(new URL(api!).hostname, "127.0.0.1", "Use a local app server");
  const pool = new Pool({ connectionString: url, max: 3 });
  async function http(method: string, path: string, opts: { bearer?: string; staff?: string; cookie?: string; body?: unknown } = {}) {
    const staff = Boolean(opts.staff);
    const endpoint = new URL(path, api);
    return new Promise<{ status: number; json: unknown }>((resolve, reject) => {
      const req = request(endpoint, {
        method,
        headers: {
          Host: staff ? adminHost : publicHost,
          ...(opts.bearer ? { Authorization: `Bearer ${opts.bearer}` } : {}),
          ...(staff ? { Cookie: `fiskalis_staff=${opts.staff}`, Origin: `http://${adminHost}` } : {}),
          ...(opts.cookie ? { Cookie: `fiskalis_session=${opts.cookie}` } : {}),
          ...(opts.body ? { "Content-Type": "application/json" } : {}),
        },
      }, res => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", chunk => (body += chunk));
        res.on("end", () => {
          let json: unknown;
          try { json = JSON.parse(body); } catch { json = body; }
          resolve({ status: res.statusCode ?? 0, json });
        });
      });
      req.on("error", reject);
      req.end(opts.body ? JSON.stringify(opts.body) : undefined);
    });
  }

  const markDue = () => pool.query("update notification_outbox set available_at=now() where state in ('pending','awaiting_receipt')");
  const device = (token: string) => ({ token, platform: "android" });
  const db = drizzle(pool, { schema, casing: "snake_case" });
  const addUser = async (role: "client" | "advisor") => {
    const id = randomUUID();
    await pool.query("insert into users (id, email, role, language) values ($1, $2, $3, 'en')",
      [id, `${id}@example.test`, role]);
    return id;
  };
  const session = async (id: string, scope: "client" | "staff") => {
    const bearer = randomBytes(32).toString("base64url");
    await pool.query("insert into user_sessions (user_id, refresh_token_hash, scope, expires_at, last_used_at) values ($1,$2,$3,now() + interval '1 day',now())",
      [id, createHash("sha256").update(bearer).digest("hex"), scope]);
    return bearer;
  };
  try {
    const ids = await Promise.all([addUser("client"), addUser("client"), addUser("advisor"), addUser("advisor")]);
    const [clientId, otherId, advisorId, otherAdvisorId] = ids;
    const [client, other, advisor, otherAdvisor] = await Promise.all([
      session(clientId, "client"), session(otherId, "client"), session(advisorId, "staff"), session(otherAdvisorId, "staff"),
    ]);
    const d = await pool.query<{ id: string }>("insert into dossiers (client_id, advisor_id, tax_year, canton_id, client_type) values ($1,$2,2026,(select id from cantons limit 1),'new') returning id", [clientId, advisorId]);
    const dossierId = d.rows[0].id;
    const token = "ExpoPushToken[local-fixture-one]";
    assert.equal((await http("GET", "/api/me/notifications")).status, 401);
    assert.equal((await http("PUT", "/api/me/push-device", { cookie: client, body: device(token) })).status, 403);
    assert.equal((await http("PUT", "/api/me/push-device", { bearer: client, body: device("not-a-token") })).status, 400);
    for (let attempt = 0; attempt < 2; attempt++) {
      assert.equal((await http("PUT", "/api/me/push-device", { bearer: client, body: device(token) })).status, 204);
    }
    const messagePath = `/api/admin/dossiers/${dossierId}/messages`;
    assert.equal((await http("POST", messagePath, { staff: otherAdvisor, body: { body: "Not my case" } })).status, 404);
    const secret = "Fixture message body must never appear in the worker payload";
    const posted = await http("POST", messagePath, { staff: advisor, body: { body: secret } });
    assert.equal(posted.status, 201, JSON.stringify(posted.json));
    const messageId = (posted.json as { data: { id: string } }).data.id;
    // Two simultaneous completion attempts must produce only one notification.
    const results = await Promise.all([1, 2].map(() => http("PATCH", `/api/admin/dossiers/${dossierId}`,
      { staff: advisor, body: { status: "completed" } })));
    for (const res of results) assert.equal(res.status, 200, JSON.stringify(res.json));
    assert.deepEqual(results.map(r => (r.json as {data: {changed: number}}).data.changed).sort(), [0, 1]);

    const inbox = await http("GET", "/api/me/notifications", { bearer: client });
    assert.equal(inbox.status, 200, JSON.stringify(inbox.json));
    const items = (inbox.json as { data: { items: { id: string; kind: string; messageId: string | null }[] } }).data.items;
    assert.deepEqual(items.map(x => x.kind).sort(), ["advisor_message", "dossier_completed"]);
    const message = items.find(n => n.kind === "advisor_message")!;
    assert.equal(message.messageId, messageId);
    assert(!JSON.stringify(inbox.json).includes(secret));
    assert.deepEqual((await http("GET", "/api/me/notifications", { bearer: other })).json,
      { data: { items: [], nextCursor: null } });
    const readPath = `/api/me/notifications/${message.id}/read`;
    assert.equal((await http("PATCH", readPath, { bearer: other })).status, 404);
    const receipt1 = await http("PATCH", readPath, { bearer: client });
    assert.equal(receipt1.status, 200);
    assert.deepEqual((await http("PATCH", readPath, { bearer: client })).json, receipt1.json);
    assert.equal((await pool.query("select count(*)::int as n from notification_outbox")).rows[0].n, 2);

    let sent = 0;
    const fake = expoPushProvider(undefined, async (requestUrl, init) => {
      const body = JSON.parse(String(init?.body));
      if (String(requestUrl).endsWith("/send")) {
        assert.equal(body[0].to, token);
        assert.deepEqual(Object.keys(body[0].data), ["notificationId"]);
        assert(!JSON.stringify(body).includes(secret));
        sent++;
        return Response.json({ data: [{ status: "ok", id: `local-ticket-${sent}` }] });
      }
      return Response.json({ data: { [body.ids[0]]: { status: "ok" } } });
    });
    assert.equal(await processNextNotification(db, fake), true);
    assert.equal(await processNextNotification(db, fake), true);
    assert.equal(sent, 2);
    assert.equal(await processNextNotification(db, noopProvider), false);
    await markDue();
    assert.equal(await processNextNotification(db, fake), true);
    assert.equal(await processNextNotification(db, fake), true);
    assert.equal((await pool.query("select count(*)::int as n from notification_outbox where state='provider_accepted'")).rows[0].n, 2);

    const post = await http("POST", messagePath, { staff: advisor, body: { body: "Retry fixture" } });
    assert.equal(post.status, 201);
    const transient = expoPushProvider(undefined, async () => new Response(null, { status: 429 }));
    await processNextNotification(db, transient);
    const retry = (await pool.query("select send_attempts, failure_code from notification_outbox where state='pending' and available_at>now()")).rows;
    assert.deepEqual(retry, [{ send_attempts: 1, failure_code: "EXPO_HTTP_429" }]);
    await markDue();
    const rejected = expoPushProvider(undefined, async () => Response.json({
      data: [{ status: "error", details: { error: "DeviceNotRegistered" } }],
    }));
    await processNextNotification(db, rejected);
    assert.equal((await pool.query("select disabled_at is not null as disabled from push_devices where token=$1", [token])).rows[0].disabled, true);

    assert.equal((await http("DELETE", "/api/me/push-device", { bearer: client })).status, 204);
    assert.equal((await http("POST", messagePath, { staff: advisor, body: { body: "Inbox only" } })).status, 201);
    assert.equal(await processNextNotification(db, noopProvider), false);
    assert.equal((await pool.query("select count(*)::int as n from notifications")).rows[0].n, 4);
    assert.equal((await pool.query("select count(*)::int as n from notification_outbox")).rows[0].n, 0);

    assert.equal((await http("PUT", "/api/me/push-device", { bearer: client, body: device(token) })).status, 204);
    assert.equal((await http("POST", messagePath, { staff: advisor, body: { body: "Revocation fixture" } })).status, 201);
    await pool.query("update user_sessions set revoked_at=now() where user_id=$1", [clientId]);
    await processNextNotification(db, noopProvider);
    assert.equal((await pool.query("select count(*)::int as n from notification_outbox where state='skipped'")).rows[0].n, 1);
    assert.equal((await http("GET", "/api/me/notifications", { bearer: client })).status, 401);
  } finally {
    await pool.end();
  }
});
