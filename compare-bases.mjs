import pg from 'pg';

async function check(label, useDotenv) {
  if (useDotenv) await import('dotenv/config');
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.log(label, ': DATABASE_URL absent');
    return;
  }
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  const r = await c.query(`
    select
      current_database() as base,
      current_user as utilisateur,
      exists (
        select 1 from information_schema.columns
        where table_name = 'announcements' and column_name = 'end_date'
      ) as end_date_presente,
      exists (
        select 1 from information_schema.columns
        where table_name = 'attendance' and column_name = 'day_number'
      ) as day_number_present
  `);
  console.log(label, r.rows[0]);
  await c.end();
}

await check('BASE DU TERMINAL', false);
await check('BASE DU FICHIER .ENV', true);
