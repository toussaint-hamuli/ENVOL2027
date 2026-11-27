require("dotenv").config();
const { Client } = require("pg");

const client = new Client({ connectionString: process.env.DATABASE_URL });

client.connect()
  .then(async () => {
    const { rows } = await client.query(`
      SELECT image, COUNT(*) AS total
      FROM slides
      GROUP BY image
      HAVING COUNT(*) > 1
      ORDER BY total DESC, image
    `);

    console.log("Images dupliquées :", rows.length);
    for (const row of rows) {
      console.log(`${row.total} x ${row.image}`);
    }

    const total = await client.query("SELECT COUNT(*)::int AS total FROM slides");
    console.log("Total d'entrées dans le slider :", total.rows[0].total);

    await client.end();
  })
  .catch((e) => {
    console.error("Erreur :", e.message);
    process.exit(1);
  });
