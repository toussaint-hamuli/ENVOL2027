import pg from "pg";
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
const r = await pool.query(`
  SELECT table_name
  FROM information_schema.tables
  WHERE table_schema = 'public'
    AND (table_name ILIKE '%hero%' OR table_name ILIKE '%slide%' OR table_name ILIKE '%banner%')
  ORDER BY table_name
`);
console.log(JSON.stringify(r.rows, null, 2));
await pool.end();
