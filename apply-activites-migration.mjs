import 'dotenv/config';
import pg from 'pg';

const statements = [
  "ALTER TABLE activities ADD COLUMN IF NOT EXISTS instagram_url text NOT NULL DEFAULT ''",
  "ALTER TABLE activities ADD COLUMN IF NOT EXISTS tiktok_url text NOT NULL DEFAULT ''",
  "ALTER TABLE departments ADD COLUMN IF NOT EXISTS active boolean NOT NULL DEFAULT true"
];

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

for (const sql of statements) {
  await client.query(sql);
  console.log('OK:', sql);
}

await client.end();
console.log('MIGRATION ACTIVITES TERMINEE');
