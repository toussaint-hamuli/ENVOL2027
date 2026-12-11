import pg from "pg";
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
const r = await pool.query(`SELECT * FROM hero_slides ORDER BY id`);
console.log(JSON.stringify(r.rows, null, 2));
await pool.end();
