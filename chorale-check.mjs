import pg from "pg";
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
const r = await pool.query(
  "SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename LIKE 'chorale%' ORDER BY tablename"
);
console.log(r.rows.map((x) => x.tablename).join("\n"));
await pool.end();
