import pg from "pg";
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
const r = await pool.query(`SELECT id, title, image FROM activities WHERE image IS NOT NULL AND image != '' ORDER BY id DESC LIMIT 20`);
console.log(JSON.stringify(r.rows, null, 2));
await pool.end();
