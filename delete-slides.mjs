import 'dotenv/config';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
await pool.query('DELETE FROM slides');
const result = await pool.query('SELECT COUNT(*)::int AS total FROM slides');
console.log(`Slides restantes : ${result.rows[0].total}`);
await pool.end();
