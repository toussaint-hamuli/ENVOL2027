import pg from "pg";
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
const r1 = await pool.query(`
  SELECT column_name, data_type
  FROM information_schema.columns
  WHERE table_name = 'chorale_songs'
  ORDER BY ordinal_position
`);
const r2 = await pool.query(`
  SELECT column_name, data_type
  FROM information_schema.columns
  WHERE table_name = 'activities'
  ORDER BY ordinal_position
`);
console.log("CHORALE_SONGS:", JSON.stringify(r1.rows, null, 2));
console.log("ACTIVITIES:", JSON.stringify(r2.rows, null, 2));
await pool.end();
