import pg from "pg";
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await pool.query(`
CREATE TABLE IF NOT EXISTS chorale_songs (
  id SERIAL PRIMARY KEY,
  activity_id INTEGER,
  titre TEXT NOT NULL,
  artiste TEXT,
  tonalite TEXT,
  audio_url TEXT,
  paroles_url TEXT,
  intervenants TEXT,
  notes TEXT,
  cree_par INTEGER,
  cree_le TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS chorale_repetitions (
  id SERIAL PRIMARY KEY,
  titre TEXT NOT NULL,
  date TEXT NOT NULL,
  heure TEXT,
  lieu TEXT,
  notes TEXT,
  cree_par INTEGER,
  cree_le TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS chorale_presences (
  id SERIAL PRIMARY KEY,
  repetition_id INTEGER NOT NULL,
  worker_id INTEGER NOT NULL,
  statut TEXT NOT NULL DEFAULT 'en_attente',
  confirme_le TEXT
);
CREATE TABLE IF NOT EXISTS chorale_acces (
  id SERIAL PRIMARY KEY,
  worker_id INTEGER NOT NULL,
  peut_annoncer INTEGER NOT NULL DEFAULT 0,
  peut_repertoire INTEGER NOT NULL DEFAULT 0,
  peut_appel INTEGER NOT NULL DEFAULT 0,
  accorde_par INTEGER,
  cree_le TEXT NOT NULL
);
`);
console.log("Tables chorale créées dans Postgres.");
await pool.end();
