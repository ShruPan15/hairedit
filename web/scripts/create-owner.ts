// Creates (or resets the password of) the owner account.
// Usage: npm run create-owner -- owner@example.com "a long password" "Owner name"
import { Client } from "pg";
import { randomBytes, scrypt } from "node:crypto";

const [email, password, name] = process.argv.slice(2);
if (!email || !password || password.length < 10) {
  console.error('Usage: npm run create-owner -- <email> "<password, 10+ characters>" "<name>"');
  process.exit(1);
}
const salt = randomBytes(16);
scrypt(password, salt, 64, async (err, key) => {
  if (err) throw err;
  const hash = `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
  const c = new Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  await c.query(
    `insert into users (email, name, role, password_hash) values ($1, $2, 'owner', $3)
     on conflict (email) do update set role = 'owner', password_hash = excluded.password_hash, name = coalesce(excluded.name, users.name)`,
    [email.toLowerCase(), name ?? null, hash],
  );
  await c.end();
  console.log("Owner account ready:", email.toLowerCase());
});
