import 'dotenv/config';
import pg from 'pg';

const statements = [
  "ALTER TABLE announcements ADD COLUMN IF NOT EXISTS end_date text",
  "ALTER TABLE announcements ADD COLUMN IF NOT EXISTS activity_id integer",
  "ALTER TABLE announcements ADD COLUMN IF NOT EXISTS registration_open boolean NOT NULL DEFAULT false",
  "ALTER TABLE announcements ADD COLUMN IF NOT EXISTS is_paid boolean NOT NULL DEFAULT false",
  "ALTER TABLE announcements ADD COLUMN IF NOT EXISTS price text NOT NULL DEFAULT ''",
  "ALTER TABLE announcements ADD COLUMN IF NOT EXISTS payment_instructions text NOT NULL DEFAULT ''",
  "ALTER TABLE attendance ADD COLUMN IF NOT EXISTS day_number integer NOT NULL DEFAULT 1",
  "CREATE UNIQUE INDEX IF NOT EXISTS attendance_registration_day_unique ON attendance (registration_id, day_number)"
];

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

for (const sql of statements) {
  await client.query(sql);
  console.log('OK:', sql);
}

await client.end();
console.log('MIGRATION MULTI-JOURS TERMINEE');
