// Applies db/migrations/*.sql in order, once each. Usage: DATABASE_URL=... npm run db:migrate
import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}
const client = new pg.Client({ connectionString: url, ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false } });
await client.connect();
await client.query("create table if not exists schema_migrations (id text primary key, applied_at timestamptz not null default now())");
const dir = path.join(process.cwd(), "db", "migrations");
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
  const { rowCount } = await client.query("select 1 from schema_migrations where id = $1", [file]);
  if (rowCount) {
    console.log(`skip  ${file}`);
    continue;
  }
  const sql = fs.readFileSync(path.join(dir, file), "utf8");
  await client.query("begin");
  try {
    await client.query(sql);
    await client.query("insert into schema_migrations(id) values ($1)", [file]);
    await client.query("commit");
    console.log(`apply ${file}`);
  } catch (e) {
    await client.query("rollback");
    console.error(`failed ${file}:`, e.message);
    process.exit(1);
  }
}
await client.end();
