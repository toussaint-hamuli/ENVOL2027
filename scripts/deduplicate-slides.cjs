require("dotenv").config();
const { Client } = require("pg");

const client = new Client({ connectionString: process.env.DATABASE_URL });

client.connect()
  .then(async () => {
    const before = await client.query("SELECT COUNT(*)::int AS total FROM slides");

    const deleted = await client.query(`
      DELETE FROM slides s
      USING slides keep
      WHERE s.image = keep.image
        AND s.position > keep.position
      RETURNING s.id
    `);

    const after = await client.query("SELECT COUNT(*)::int AS total FROM slides");

    console.log("Entrées avant :", before.rows[0].total);
    console.log("Doublons supprimés :", deleted.rowCount);
    console.log("Entrées après :", after.rows[0].total);

    const remaining = await client.query(`
      SELECT image, COUNT(*)::int AS total
      FROM slides
      GROUP BY image
      HAVING COUNT(*) > 1
    `);

    console.log("Images encore dupliquées :", remaining.rowCount);

    await client.end();
  })
  .catch((e) => {
    console.error("Erreur :", e.message);
    process.exit(1);
  });
