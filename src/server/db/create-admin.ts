/**
 * Creates the first admin (or promotes an existing account), since staff
 * can't sign up by themselves:
 *
 *   npm run admin:create -- nora@fiskalis.ch "Nora Keller"
 *
 * On Railway: run it once from the service's shell (or locally with
 * DATABASE_PUBLIC_URL as DATABASE_URL). The person then signs in at the admin
 * host with an e-mail code and sets up their authenticator app. Further
 * advisors and admins are added from the panel (Clients & staff).
 */
import { config } from "dotenv";
import { Client } from "pg";

config({ path: [".env.local", ".env"], quiet: true });

async function main() {
  const [emailArg, ...nameParts] = process.argv.slice(2);
  const email = emailArg?.trim().toLowerCase();
  const name = nameParts.join(" ").trim() || null;
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    console.error('Usage: npm run admin:create -- <email> "<Full Name>"');
    process.exit(1);
  }
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");

  const db = new Client({ connectionString: url });
  await db.connect();
  try {
    const existing = await db.query<{ id: string; role: string }>("select id, role from users where lower(email) = $1", [email]);
    let id: string;
    if (existing.rows[0]) {
      id = existing.rows[0].id;
      await db.query("update users set role = 'admin', name = coalesce(name, $2), updated_at = now() where id = $1", [id, name]);
      // A role change signs the person out everywhere.
      await db.query("update user_sessions set revoked_at = now() where user_id = $1 and revoked_at is null", [id]);
      console.log(`[admin] ${email} was ${existing.rows[0].role}, now admin.`);
    } else {
      const res = await db.query<{ id: string }>("insert into users (email, name, role, language) values ($1, $2, 'admin', 'en') returning id", [email, name]);
      id = res.rows[0].id;
      console.log(`[admin] created admin ${email}.`);
    }
    await db.query("insert into access_logs (actor_id, action, detail) values (null, 'staff.created', $1)", [`${email} (admin, command line)`]);
    console.log("[admin] Sign in at your ADMIN_HOST; the first sign-in sets up the authenticator app.");
  } finally {
    await db.end();
  }
}

main().catch((err) => {
  console.error("[admin] failed:", err);
  process.exit(1);
});
