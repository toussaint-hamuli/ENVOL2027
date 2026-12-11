import pg from "pg";
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
const updates = [
  [46, "images/hero1.webp"],
  [47, "images/hero2.webp"],
  [48, "images/hero3.webp"],
  [49, "images/hero4.webp"],
  [50, "images/hero5.webp"],
];
for (const [id, image] of updates) {
  await pool.query(`UPDATE slides SET image = $1 WHERE id = $2`, [image, id]);
}
const r = await pool.query(`SELECT id, image, position FROM slides ORDER BY position`);
console.log(JSON.stringify(r.rows, null, 2));
await pool.end();
