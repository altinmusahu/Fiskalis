/**
 * Unit tests always run. The database scenarios need a disposable, migrated
 * local database and are skipped without it:
 *   PAYMENTS_TEST_DATABASE_URL=postgres://…@127.0.0.1:5432/fiskalis_test npm run test:payments
 */
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { test } from "node:test";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../src/server/db/schema";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { getAppDictionary } from "../src/i18n/app";
import { LOCALES } from "../src/i18n/config";
import { billingState } from "../src/server/modules/payments/billing-state";
import { cancellationPolicy } from "../src/server/modules/cancellations/policy";
import { CancellationsService } from "../src/server/modules/cancellations/cancellations.service";
import { isKnownStatus, nextStatus, reconcileRefunds, statusAfterRefunds } from "../src/server/modules/payments/payment-status";
import { mismatch, PaymentsService } from "../src/server/modules/payments/payments.service";
import { startPaymentSchema } from "../src/server/modules/payments/payments.validation";
import { isRefusal, payrexxClient, PayrexxError, type NewGateway, type PayrexxApi, type PayrexxTransaction } from "../src/server/modules/payments/payrexx.client";
import { printable, receiptPdf } from "../src/server/modules/payments/receipt";
import { isValidSignature, parseEvent } from "../src/server/modules/payments/payrexx.webhook";

const transaction = (over: Partial<PayrexxTransaction> = {}): PayrexxTransaction => ({
  uuid: "tx-1", status: "confirmed", amountCents: 11900, currency: "CHF", referenceId: null, mode: "TEST",
  time: "2027-02-01T10:00:00+01:00", brand: "twint", originalUuid: null, refundedCents: null, ...over,
});
const eventBody = (uuid: string, status: string) => Buffer.from(JSON.stringify({ transaction: { uuid, status, amount: 11900, mode: "TEST" } }));

test("webhook signature: raw body, lowercase hex, right key", () => {
  const body = eventBody("tx-1", "confirmed");
  const sign = (key: string) => createHmac("sha256", key).update(body).digest("hex");
  assert.equal(isValidSignature(body, sign("secret"), "secret"), true);
  assert.equal(isValidSignature(body, sign("other"), "secret"), false);
  assert.equal(isValidSignature(Buffer.concat([body, Buffer.from(" ")]), sign("secret"), "secret"), false);
  assert.equal(isValidSignature(body, sign("secret").toUpperCase(), "secret"), false);
  assert.equal(isValidSignature(body, null, "secret"), false);
  assert.equal(isValidSignature(body, "", "secret"), false);
});

test("webhook body: only selected fields are kept", () => {
  const event = parseEvent(Buffer.from(JSON.stringify({ transaction: { uuid: "a", status: "waiting", contact: { email: "x@example.test" } } })));
  assert.deepEqual(Object.keys(event!).sort(), ["amountCents", "bodySha256", "mode", "status", "uuid"]);
  assert.equal(parseEvent(Buffer.from('{"subscription":{}}')), null);
  assert.throws(() => parseEvent(Buffer.from("transaction[uuid]=a")));
});

test("status changes: late events never undo a payment", () => {
  assert.equal(nextStatus("pending", "confirmed"), "paid");
  assert.equal(nextStatus("pending", "declined"), "failed");
  assert.equal(nextStatus("pending", "error"), "failed");
  assert.equal(nextStatus("pending", "waiting"), null);
  for (const late of ["waiting", "expired", "cancelled", "declined", "confirmed"]) assert.equal(nextStatus("paid", late), null);
  for (const closed of ["expired", "cancelled", "failed"] as const) assert.equal(nextStatus(closed, "confirmed"), "paid");
  assert.equal(nextStatus("refunded", "confirmed"), null);
  assert.equal(nextStatus("paid", "partially-refunded"), null); // see reconcileRefunds
  assert.equal(nextStatus("paid", "chargeback"), "charged_back");
  assert.equal(nextStatus("paid", "constructor"), null);
  assert.equal(isKnownStatus("refund_pending") && isKnownStatus("refund-pending"), true);
  assert.equal(isKnownStatus("something-new"), false);
});

test("a transaction must match amount, currency, mode and payment", () => {
  const payment = { amountChf: "119.00", providerMode: "test", providerReference: null };
  assert.equal(mismatch(payment, transaction()), null);
  assert.equal(mismatch(payment, transaction({ amountCents: 100 })), "wrong_amount");
  assert.equal(mismatch(payment, transaction({ currency: "EUR" })), "wrong_currency");
  assert.equal(mismatch({ ...payment, providerMode: "live" }, transaction()), "wrong_mode");
  assert.equal(mismatch({ ...payment, providerReference: "tx-0" }, transaction()), "other_transaction");
});

test("the browser can't send an amount", () => {
  assert.equal(startPaymentSchema.safeParse({ dossierId: randomUUID() }).success, true);
  assert.equal(startPaymentSchema.safeParse({ dossierId: randomUUID(), amount: 1 }).success, false);
});

test("Payrexx client: request format, safe links and errors without secrets", async () => {
  const input: NewGateway = { amountCents: 11900, referenceId: "ref", purpose: "Fiskalis 2027", methods: ["twint"], language: "fr", validityMinutes: 60, successUrl: "https://a.test/s", failedUrl: "https://a.test/f", cancelUrl: "https://a.test/c" };
  let link = "https://demo.payrexx.com/fr/?payment=abc";
  const seen: { url: string; init?: RequestInit }[] = [];
  const api = payrexxClient({ instance: "demo", apiSecret: "top-secret" }, async (url, init) => {
    seen.push({ url: String(url), init });
    return Response.json({ status: "success", data: [{ id: 7, status: "waiting", link }] });
  });
  assert.deepEqual(await api.createGateway(input), { id: "7", link });
  assert.equal(seen[0].url, "https://api.payrexx.com/v1.19/Gateway/?instance=demo");
  assert.equal(new Headers(seen[0].init?.headers).get("x-api-key"), "top-secret");
  const body = JSON.parse(String(seen[0].init?.body));
  assert.deepEqual([body.amount, body.currency, body.referenceId, body.validity], [11900, "CHF", "ref", 60]);
  link = "https://payrexx.com.evil.test/";
  await assert.rejects(api.createGateway(input), PayrexxError);

  const failing = payrexxClient({ instance: "demo", apiSecret: "top-secret" }, async () => { throw new Error("top-secret"); });
  await assert.rejects(failing.transaction("x"), (e: PayrexxError) => e.reason === "network" && !e.message.includes("top-secret"));
  const missing = payrexxClient({ instance: "demo", apiSecret: "k" }, async () => new Response("{}", { status: 404 }));
  assert.equal(await missing.gatewayStatus("1"), null);
});

test("refund totals: ours, partial and made directly in Payrexx", () => {
  assert.equal(statusAfterRefunds(11900, 0), "paid");
  assert.equal(statusAfterRefunds(11900, 5000), "partially_refunded");
  assert.equal(statusAfterRefunds(11900, 11900), "refunded");
  const r = (returnedCents: number, recordedCents: number, pendingCents: number | null) => reconcileRefunds({ returnedCents, recordedCents, pendingCents });
  assert.deepEqual(r(5000, 0, 5000), { settlePending: true, outsideCents: 0 });
  assert.deepEqual(r(7000, 0, 5000), { settlePending: true, outsideCents: 2000 });
  assert.deepEqual(r(2000, 0, 5000), { settlePending: false, outsideCents: 2000 });
  assert.deepEqual(r(5000, 5000, 3000), { settlePending: false, outsideCents: 0 });
  assert.deepEqual(r(5000, 0, null), { settlePending: false, outsideCents: 5000 });
});

test("a refund is only failed when Payrexx clearly refused it", async () => {
  const refund = (res: () => Response) => {
    const seen: { url: string; init?: RequestInit }[] = [];
    const api = payrexxClient({ instance: "demo", apiSecret: "k" }, async (url, init) => (seen.push({ url: String(url), init }), res()));
    return api.refund("tx-1", 5000).then((ok) => ({ ok, err: null, seen }), (err) => ({ ok: null, err, seen }));
  };
  const done = await refund(() => Response.json({ status: "success", data: [{ uuid: "re-1", status: "partially-refunded", amount: 6900 }] }));
  assert.deepEqual(done.ok, { uuid: "re-1", status: "partially-refunded" });
  assert.equal(done.seen[0].url, "https://api.payrexx.com/v1.19/Transaction/uuid:tx-1/refund/?instance=demo");
  assert.deepEqual(JSON.parse(String(done.seen[0].init?.body)), { amount: 5000 });
  const refused = await refund(() => Response.json({ status: "error", reason: "not_refundable" }, { status: 403 }));
  assert.equal(isRefusal(refused.err), true);
  assert.equal(refused.err.detail, "not_refundable");
  for (const res of [() => new Response("", { status: 502 }), () => new Response("<html>"), () => { throw new Error("timeout"); }]) {
    const unclear = await refund(res);
    assert.ok(unclear.err instanceof PayrexxError);
    assert.equal(isRefusal(unclear.err), false);
    assert.equal(unclear.seen.length, 1); // never sent twice
  }
});

test("cancellation table", () => {
  assert.deepEqual(cancellationPolicy("draft", false), { action: "immediate", likelyRefund: "nothing_paid" });
  assert.deepEqual(cancellationPolicy("draft", true), { action: "request", likelyRefund: "full" });
  assert.deepEqual(cancellationPolicy("submitted", false), { action: "request", likelyRefund: "nothing_paid" });
  assert.deepEqual(cancellationPolicy("submitted", true), { action: "request", likelyRefund: "full" });
  assert.deepEqual(cancellationPolicy("in_progress", true), { action: "request", likelyRefund: "staff_decides" });
  assert.deepEqual(cancellationPolicy("completed", true), { action: "contact_advisor", likelyRefund: "none" });
  assert.deepEqual(cancellationPolicy("cancelled", false), { action: "none", likelyRefund: "none" });
});

test("payment card state", () => {
  type Attempt = Parameters<typeof billingState>[0]["attempts"][number];
  const later = new Date(Date.now() + 3600_000);
  const attempt = (status: Attempt["status"], over: Partial<Attempt> = {}): Attempt => ({ status, expiresAt: later, checkoutUrl: "https://demo.payrexx.com/", ...over });
  const state = (attempts: Attempt[], over = {}) =>
    billingState({ dossierCancelled: false, configured: true, priceCents: 11900, priceSavedAfterRefund: false, attempts, ...over }).state;
  assert.equal(state([]), "ready");
  assert.equal(state([], { priceCents: null }), "no_price");
  assert.equal(state([], { priceCents: 0 }), "free");
  assert.equal(state([], { configured: false }), "unavailable");
  assert.equal(state([], { dossierCancelled: true }), "closed");
  assert.equal(state([attempt("pending")]), "open");
  assert.equal(state([attempt("pending", { checkoutUrl: null })]), "ready");
  assert.equal(state([attempt("pending", { expiresAt: new Date(0) })]), "expired");
  assert.equal(state([attempt("failed")]), "failed");
  assert.equal(state([attempt("cancelled")]), "ready");
  assert.equal(state([attempt("failed"), attempt("paid")]), "paid");
  assert.equal(state([attempt("refunded"), attempt("paid")]), "paid");
  assert.equal(state([attempt("refunded")]), "refunded");
  assert.equal(state([attempt("refunded")], { priceSavedAfterRefund: true }), "ready");
  for (const s of ["partially_refunded", "disputed", "charged_back"] as const) assert.equal(state([attempt(s)]), s);
});

test("receipt: every language, long content and names outside Western Europe", async () => {
  const font = await (await PDFDocument.create()).embedFont(StandardFonts.Helvetica);
  assert.equal(printable("Đorđe Kovačić Šaban Çelik Łukasz 李", font), "Dorde Kovacic Šaban Çelik Lukasz ?");
  for (const locale of LOCALES) {
    const { pay } = await getAppDictionary(locale);
    const pdf = await receiptPdf(
      {
        number: "F-2027-000001", paidAt: new Date(), clientName: "Đorđe Kovačić", taxYear: 2027, amountChf: "2360.00", method: "twint",
        lines: Array.from({ length: 20 }, (_, i) => ({ kind: "addon" as const, label: `Ligne ${i} − ${"très longue ".repeat(15)}`, quantity: 2, unitPriceChf: "59.00" })),
        refunds: [{ amountChf: "20.00", completedAt: new Date() }],
      },
      pay,
    );
    assert.ok((await PDFDocument.load(pdf)).getPageCount() >= 2);
  }
});

const url = process.env.PAYMENTS_TEST_DATABASE_URL;

test("payments with a database", { skip: !url }, async (t) => {
  assert.ok(["127.0.0.1", "localhost"].includes(new URL(url!).hostname), "Use a disposable local database");
  const pool = new Pool({ connectionString: url, max: 6 });
  const db = drizzle(pool, { schema, casing: "snake_case" });
  const one = async (sql: string, params: unknown[] = []) => (await pool.query(sql, params)).rows[0];

  const created: NewGateway[] = [];
  const deleted: string[] = [];
  const transactions = new Map<string, PayrexxTransaction>();
  const run = randomUUID().slice(0, 8);
  let gatewayStatus = "waiting";
  let down = false;
  const api: PayrexxApi = {
    async createGateway(input) {
      if (down) throw new PayrexxError("network");
      created.push(input);
      const id = `${run}-${created.length}`;
      return { id, link: `https://demo.payrexx.com/?payment=${id}` };
    },
    gatewayStatus: async () => gatewayStatus,
    deleteGateway: async (id) => void deleted.push(id),
    async transaction(uuid) {
      const found = transactions.get(uuid);
      if (down || !found) throw new PayrexxError("network");
      return found;
    },
    async refund(uuid, amountCents) {
      sent.push(amountCents);
      if (refundError) throw refundError;
      const t = transactions.get(uuid)!;
      t.refundedCents = (t.refundedCents ?? 0) + amountCents;
      t.status = t.refundedCents === t.amountCents ? "refunded" : "partially-refunded";
      return { uuid: `${uuid}-r${sent.length}`, status: t.status };
    },
  };
  const sent: number[] = [];
  let refundError: PayrexxError | null = null;
  const service = new PaymentsService(db, api, { mode: "test", siteUrl: "https://fiskalis.test", sleep: () => new Promise((r) => setTimeout(r, 20)) });

  const canton = (await one("select id from cantons limit 1")).id;
  async function dossier(price: string | null = "119.00") {
    const clientId = (await one("insert into users (email) values ($1) returning id", [`${randomUUID()}@example.test`])).id as string;
    const id = (await one("insert into dossiers (client_id, tax_year, canton_id, client_type, agreed_price_chf) values ($1, 2027, $2, 'new', $3) returning id", [clientId, canton, price])).id as string;
    if (price) await pool.query("insert into dossier_price_items (dossier_id, kind, label, unit_price_chf) values ($1, 'base', 'Tax return', $2)", [id, price]);
    return { id, client: { id: clientId, ip: null } };
  }
  const payment = (id: string) => one("select * from payments where id = $1", [id]);
  const deliver = (paymentId: string, over: Partial<PayrexxTransaction> = {}, salt = "") => {
    const tx = transaction({ uuid: `${paymentId}-tx`, referenceId: paymentId, ...over });
    transactions.set(tx.uuid, tx);
    return service.handleEvent(parseEvent(eventBody(tx.uuid, tx.status + salt))!);
  };

  try {
    await t.test("two clicks create one payment", async () => {
      const d = await dossier();
      const before = created.length;
      const [a, b] = await Promise.all([service.start(d.client, d.id, "en"), service.start(d.client, d.id, "en")]);
      assert.equal(a.paymentId, b.paymentId);
      assert.equal(created.length, before + 1);
      assert.equal(created.at(-1)!.amountCents, 11900);
    });

    await t.test("paid once, also when the webhook comes twice or late", async () => {
      const d = await dossier();
      const { paymentId } = await service.start(d.client, d.id, "fr");
      await deliver(paymentId);
      const paid = await payment(paymentId);
      assert.deepEqual([paid.status, paid.method], ["paid", "twint"]);
      assert.match(paid.receipt_number, /^F-\d{4}-\d{6}$/);
      await deliver(paymentId);
      await deliver(paymentId, { status: "expired" });
      assert.deepEqual(await payment(paymentId), paid);
      await assert.rejects(service.start(d.client, d.id, "fr"), /already paid/);
    });

    await t.test("wrong amount or a test payment in live mode isn't accepted", async () => {
      const d = await dossier();
      const { paymentId } = await service.start(d.client, d.id, "en");
      await deliver(paymentId, { amountCents: 100 });
      assert.equal((await payment(paymentId)).status, "pending");
      await pool.query("update payments set provider_mode = 'live' where id = $1", [paymentId]);
      await deliver(paymentId, {}, " ");
      assert.equal((await payment(paymentId)).status, "pending");
      const { n } = await one("select count(*)::int n from access_logs where dossier_id = $1 and action = 'payment.needs_attention'", [d.id]);
      assert.equal(n, 2);
    });

    await t.test("a failed webhook is processed again", async () => {
      const d = await dossier();
      const { paymentId } = await service.start(d.client, d.id, "en");
      down = true;
      await assert.rejects(deliver(paymentId), PayrexxError);
      down = false;
      assert.equal((await payment(paymentId)).status, "pending");
      await deliver(paymentId);
      assert.equal((await payment(paymentId)).status, "paid");
    });

    await t.test("an expired link gets a new attempt; a late payment of the old one still counts", async () => {
      const d = await dossier();
      const first = await service.start(d.client, d.id, "en");
      await pool.query("update payments set expires_at = now() - interval '1 minute' where id = $1", [first.paymentId]);
      const second = await service.start(d.client, d.id, "en");
      assert.notEqual(second.paymentId, first.paymentId);
      assert.equal((await payment(first.paymentId)).status, "expired");
      const { closeGateways } = await deliver(first.paymentId);
      assert.equal((await payment(first.paymentId)).status, "paid");
      assert.equal((await payment(second.paymentId)).status, "cancelled");
      assert.equal(closeGateways.length, 1);
      await deliver(second.paymentId);
      assert.equal((await payment(second.paymentId)).status, "paid");
      const { n } = await one("select count(*)::int n from access_logs where dossier_id = $1 and detail like '%paid twice%'", [d.id]);
      assert.equal(n, 1);
    });

    await t.test("cancelling an attempt leaves the dossier alone; a confirmed one can't be cancelled", async () => {
      const d = await dossier();
      const { paymentId } = await service.start(d.client, d.id, "en");
      gatewayStatus = "confirmed";
      await assert.rejects(service.cancelOwn(d.client, paymentId), /being confirmed/);
      gatewayStatus = "waiting";
      assert.equal((await service.cancelOwn(d.client, paymentId)).status, "cancelled");
      assert.equal((await one("select status from dossiers where id = $1", [d.id])).status, "draft");
      assert.ok(deleted.length > 0);
    });

    await t.test("Payrexx unavailable: the client can retry", async () => {
      const d = await dossier();
      down = true;
      await assert.rejects(service.start(d.client, d.id, "en"), PayrexxError);
      down = false;
      assert.ok((await service.start(d.client, d.id, "en")).checkoutUrl);
    });

    await t.test("nothing to pay: no price, 0 or an uncorrected old price", async () => {
      const none = await dossier(null);
      await assert.rejects(service.start(none.client, none.id, "en"), /confirmed the price/);
      const free = await dossier("0.00");
      await assert.rejects(service.start(free.client, free.id, "en"), /No payment needed/);
      const old = await dossier(null);
      await pool.query("update dossiers set agreed_price_chf = 29.99 where id = $1", [old.id]);
      await assert.rejects(service.start(old.client, old.id, "en"), /correct the price/);
    });

    await t.test("clients only reach their own dossiers and payments", async () => {
      const [a, b] = [await dossier(), await dossier()];
      const { paymentId } = await service.start(a.client, a.id, "en");
      await assert.rejects(service.start(b.client, a.id, "en"), /not found/);
      await assert.rejects(service.view(b.client.id, paymentId), /not found/);
      await assert.rejects(service.billing(b.client.id, a.id), /not found/);
      await deliver(paymentId);
      assert.equal((await service.receipt(a.client.id, paymentId)).amountChf, "119.00");
      await assert.rejects(service.receipt(b.client.id, paymentId), /not found/);
      assert.deepEqual(await service.list(b.client.id), []);
      assert.equal((await service.list(a.client.id)).length, 1);
      await assert.rejects(service.cancelOwn(b.client, paymentId), /not found/);
    });

    const staff = { id: (await one("insert into users (email, role) values ($1, 'admin') returning id", [`${randomUUID()}@example.test`])).id as string, ip: null };
    const cancellations = new CancellationsService(db, service);
    const paidDossier = async () => {
      const d = await dossier();
      const { paymentId } = await service.start(d.client, d.id, "en");
      await deliver(paymentId);
      return { ...d, paymentId };
    };
    const refund = (paymentId: string, amountChf: string) => service.refund(paymentId, { amountChf, reason: "Test" }, staff);
    const status = async (id: string) => (await one("select status from dossiers where id = $1", [id])).status;

    await t.test("two partial refunds, never more than was paid", async () => {
      const { paymentId } = await paidDossier();
      assert.equal((await refund(paymentId, "50.00")).status, "succeeded");
      assert.equal((await payment(paymentId)).status, "partially_refunded");
      await assert.rejects(refund(paymentId, "69.05"), /At most 69.00/);
      await assert.rejects(refund(paymentId, "1.01"), /0.05/);
      assert.equal((await refund(paymentId, "69.00")).status, "succeeded");
      assert.equal((await payment(paymentId)).status, "refunded");
      await assert.rejects(refund(paymentId, "1.00"), /can't be refunded/);
      await deliver(paymentId, { status: "refunded", refundedCents: 11900 });
      assert.equal((await one("select count(*)::int n from refunds where payment_id = $1", [paymentId])).n, 2);
    });

    await t.test("two staff refunding at once send one refund", async () => {
      const { paymentId } = await paidDossier();
      const before = sent.length;
      const results = await Promise.allSettled([refund(paymentId, "119.00"), refund(paymentId, "119.00")]);
      assert.equal(results.filter((x) => x.status === "fulfilled").length, 1);
      assert.equal(sent.length, before + 1);
    });

    await t.test("refund timeout: stays pending, isn't repeated, and the webhook settles it", async () => {
      const { paymentId } = await paidDossier();
      refundError = new PayrexxError("network");
      assert.equal((await refund(paymentId, "20.00")).status, "pending");
      refundError = null;
      const before = sent.length;
      await assert.rejects(refund(paymentId, "20.00"), /in progress/);
      assert.equal(sent.length, before);
      await deliver(paymentId, { status: "partially-refunded", refundedCents: 2000 });
      assert.deepEqual((await one("select status, amount_chf from refunds where payment_id = $1", [paymentId])), { status: "succeeded", amount_chf: "20.00" });
      assert.equal((await payment(paymentId)).status, "partially_refunded");
    });

    await t.test("a refund Payrexx never received fails after ten minutes", async () => {
      const { paymentId } = await paidDossier();
      refundError = new PayrexxError("network");
      await refund(paymentId, "20.00");
      refundError = null;
      const row = () => one("select status, failure_code from refunds where payment_id = $1", [paymentId]);
      await service.check(paymentId);
      assert.equal((await row()).status, "pending");
      await pool.query("update refunds set created_at = now() - interval '11 minutes' where payment_id = $1", [paymentId]);
      await service.check(paymentId);
      assert.deepEqual(await row(), { status: "failed", failure_code: "unknown_at_payrexx" });
      assert.equal((await payment(paymentId)).status, "paid");
    });

    await t.test("a refused refund fails and leaves the payment paid", async () => {
      const { paymentId } = await paidDossier();
      refundError = new PayrexxError("http_403", "not_refundable");
      assert.deepEqual(await refund(paymentId, "20.00"), { status: "failed", failure: "not_refundable" });
      refundError = null;
      assert.equal((await payment(paymentId)).status, "paid");
    });

    await t.test("unpaid draft: cancelled at once, its payment closed, and a new dossier for the same year", async () => {
      const d = await dossier();
      const { paymentId } = await service.start(d.client, d.id, "en");
      assert.equal((await cancellations.request(d.client, d.id, null)).dossierStatus, "cancelled");
      assert.equal((await payment(paymentId)).status, "cancelled");
      await assert.rejects(cancellations.request(d.client, d.id, null), /already cancelled/);
      await assert.rejects(service.start(d.client, d.id, "en"));
      const results = await Promise.allSettled([cancellations.startAgain(d.client, d.id), cancellations.startAgain(d.client, d.id)]);
      assert.equal(results.filter((x) => x.status === "fulfilled").length, 1); // two clicks, one dossier
    });

    await t.test("paid or submitted: a request that can be withdrawn, declined or approved", async () => {
      const d = await paidDossier();
      assert.equal((await cancellations.request(d.client, d.id, "Moved")).request!.status, "requested");
      assert.equal(await status(d.id), "draft");
      await assert.rejects(cancellations.request(d.client, d.id, null), /already sent/);
      assert.equal((await cancellations.withdraw(d.client, d.id)).request!.status, "withdrawn");
      await assert.rejects(cancellations.decline(staff, d.id, "Note"), /no open request/);
      for (const s of ["submitted", "in_progress"]) {
        await pool.query("update dossiers set status = $1 where id = $2", [s, d.id]);
        await cancellations.request(d.client, d.id, null);
        await cancellations.decline(staff, d.id, "Nearly done");
        assert.equal(await status(d.id), s);
      }
      await cancellations.request(d.client, d.id, null);
      await cancellations.approve(staff, d.id, "Done");
      assert.equal(await status(d.id), "cancelled");
      await assert.rejects(cancellations.withdraw(d.client, d.id), /already decided/);
      // The dossier stays cancelled whatever happens to the refund.
      assert.equal((await refund(d.paymentId, "119.00")).status, "succeeded");
    });

    await t.test("completed dossiers can't be cancelled, other clients' dossiers aren't found", async () => {
      const [a, b] = [await dossier(), await dossier()];
      await assert.rejects(cancellations.request(b.client, a.id, null), /not found/);
      await assert.rejects(cancellations.overview(b.client.id, a.id), /not found/);
      await pool.query("update dossiers set status = 'completed' where id = $1", [a.id]);
      await assert.rejects(cancellations.request(a.client, a.id, null), /Contact your advisor/);
      await assert.rejects(cancellations.approve(staff, a.id, "Note"), /can't be cancelled/);
    });
  } finally {
    await pool.end();
  }
});
