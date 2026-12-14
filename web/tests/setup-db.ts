import { Client } from "pg";
import { migrate } from "../scripts/migrate";

/** Wipes the test database and applies all migrations. */
export async function resetDb() {
  const url = process.env.DATABASE_URL!;
  const c = new Client({ connectionString: url });
  await c.connect();
  await c.query("drop schema public cascade; create schema public;");
  await c.end();
  await migrate(url);
}
