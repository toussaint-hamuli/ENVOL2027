import pg from "pg";
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
const r = await pool.query(`
  SELECT w.id, w.nom, w.whatsapp, w.statut, d.name AS departement, wd.chief_position
  FROM workers w
  JOIN worker_departments wd ON wd.worker_id = w.id
  JOIN departments d ON d.id = wd.department_id
  WHERE d.name = 'Chorale'
  ORDER BY w.id
`);
console.log(JSON.stringify(r.rows, null, 2));
await pool.end();
