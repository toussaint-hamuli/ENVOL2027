require("dotenv").config();
const { Client } = require("pg");

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL absente");
  process.exit(1);
}

let host = "inconnu";
try {
  host = new URL(url).hostname;
} catch {}

const client = new Client({ connectionString: url, connectionTimeoutMillis: 15000 });

client.connect()
  .then(async () => {
    const r = await client.query("select 1 as ok");
    console.log("Connexion PostgreSQL réussie :", r.rows[0].ok === 1);
    console.log("Hôte :", host);
    await client.end();
  })
  .catch((e) => {
    console.error("Échec de connexion PostgreSQL");
    console.error("Hôte :", host);
    console.error("Code :", e.code);
    console.error("Message :", e.message);
    process.exit(1);
  });
