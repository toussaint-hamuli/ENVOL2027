require('dotenv').config();
const Database = require('better-sqlite3');
const { Client } = require('pg');

const BOOLEAN_COLUMNS = new Set([
  'published', 'upcoming', 'active', 'account_enabled'
]);
const BIGINT_COLUMNS = new Set([
  'created_at', 'assigned_at', 'scanned_at', 'last_sync_at'
]);

const sqlite = new Database('data.db');
const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

let lastSql = "";
async function runQuery(sql, values = []) {
  lastSql = sql;
  try {
    return await client.query(sql, values);
  } catch (error) {
    console.error("Requête en échec :", sql);
    throw error;
  }
}
const tables = sqlite.prepare(`
  SELECT name FROM sqlite_master
  WHERE type = 'table' AND name NOT LIKE 'sqlite_%'
  ORDER BY name
`).all().map(row => row.name);

function quote(name) {
  return `"${name.replace(/"/g, '""')}"`;
}

function mapType(column, table) {
  if (BOOLEAN_COLUMNS.has(column.name)) return 'boolean';
  const type = (column.type || 'TEXT').toUpperCase();
  if (type.includes('INT')) {
    if (column.pk) return 'integer';
    if (BIGINT_COLUMNS.has(column.name)) return 'bigint';
    return 'integer';
  }
  return 'text';
}

function mapDefault(column) {
  if (column.dflt_value === null) return '';
  let value = column.dflt_value;
  if (BOOLEAN_COLUMNS.has(column.name)) {
    if (value === '0') return ' DEFAULT false';
    if (value === '1') return ' DEFAULT true';
  }
  if (/^datetime\(/i.test(value)) return '';
  if (/^-?\d+(\.\d+)?$/.test(value)) return ` DEFAULT ${value}`;
  if (value.startsWith("'") && value.endsWith("'")) {
    value = value.slice(1, -1);
  }
  return ` DEFAULT '${value.replace(/'/g, "''")}'`;
}

async function main() {
  try {
  await client.connect();
  await runQuery('BEGIN');

  for (const table of tables) {
    const columns = sqlite.prepare(`PRAGMA table_info(${quote(table)})`).all();
    const definitions = columns.map(column => {
      const parts = [quote(column.name), mapType(column, table)];
      if (column.notnull) parts.push('NOT NULL');
      parts.push(mapDefault(column));
      if (column.pk) parts.push('PRIMARY KEY');
      return parts.join(' ');
    });
    await runQuery(`DROP TABLE IF EXISTS ${quote(table)} CASCADE`);
    await runQuery(`CREATE TABLE ${quote(table)} (${definitions.join(', ')})`);
    console.log(`Table créée : ${table}`);
  }

  for (const table of tables) {
    const columns = sqlite.prepare(`PRAGMA table_info(${quote(table)})`).all();
    const rows = sqlite.prepare(`SELECT * FROM ${quote(table)}`).all();
    if (!rows.length) {
      console.log(`Importé : ${table} (0 ligne)`);
      continue;
    }
    const names = columns.map(column => quote(column.name)).join(', ');
    const placeholders = columns.map((_, index) => `$${index + 1}`).join(', ');
    const insertSql = `INSERT INTO ${quote(table)} (${names}) VALUES (${placeholders})`;
    const statement = {
      name: `insert_${table}`,
      text: insertSql
    };
    for (const row of rows) {
      const values = columns.map(column => {
        const value = row[column.name];
        if (BOOLEAN_COLUMNS.has(column.name)) {
          if (value === null) return null;
          return value === 1 || value === true;
        }
        return value;
      });
      await runQuery(statement, values);
    }
    console.log(`Importé : ${table} (${rows.length} lignes)`);
  }

  for (const table of tables) {
    const indexes = sqlite.prepare(`PRAGMA index_list(${quote(table)})`).all();
    for (const index of indexes) {
      if (!index.unique || index.origin === 'pk') continue;
      const columns = sqlite.prepare(`PRAGMA index_info(${quote(index.name)})`).all();
      const columnNames = columns.map(column => quote(column.name)).join(', ');
      const indexName = `idx_${table}_${index.name}`.replace(/[^a-zA-Z0-9_]/g, '_');
      await runQuery(
        `CREATE UNIQUE INDEX IF NOT EXISTS ${quote(indexName)} ON ${quote(table)} (${columnNames})`
      );
    }
  }

  for (const table of tables) {
    const foreignKeys = sqlite.prepare(`PRAGMA foreign_key_list(${quote(table)})`).all();
    const grouped = new Map();
    for (const key of foreignKeys) {
      const group = grouped.get(key.id) || [];
      group.push(key);
      grouped.set(key.id, group);
    }
    for (const [id, keys] of grouped) {
      const first = keys[0];
      const columns = keys.map(key => quote(key.from)).join(', ');
      const references = keys.map(key => quote(key.to)).join(', ');
      const actions = {
        0: 'NO ACTION',
        1: 'RESTRICT',
        2: 'SET NULL',
        3: 'SET DEFAULT',
        4: 'CASCADE'
      };
      const onDelete = actions[first.on_delete] || 'NO ACTION';
      const constraintName = `fk_${table}_${id}`.replace(/[^a-zA-Z0-9_]/g, '_');
      await runQuery(`
        ALTER TABLE ${quote(table)}
        ADD CONSTRAINT ${quote(constraintName)}
        FOREIGN KEY (${columns})
        REFERENCES ${quote(first.table)} (${references})
        ON DELETE ${onDelete}
      `);
    }
  }

  for (const table of tables) {
    const columns = sqlite.prepare(`PRAGMA table_info(${quote(table)})`).all();
    const idColumn = columns.find(column => column.pk);
    if (!idColumn || idColumn.type.toUpperCase().includes('INT') === false) continue;
    const result = await runQuery(
      `SELECT COALESCE(MAX(${quote(idColumn.name)}), 0) AS max_id FROM ${quote(table)}`
    );
    const maxId = result.rows[0].max_id;
    await runQuery(
      `SELECT setval(pg_get_serial_sequence('${table.replace(/'/g, "''")}', '${idColumn.name.replace(/'/g, "''")}'), $1, true)`,
      [maxId]
    );
  }

  await runQuery('COMMIT');
  console.log('Migration terminée avec succès.');
} catch (error) {
  await runQuery('ROLLBACK');
  console.error('Dernière requête :', lastSql);
  console.error('Migration annulée :', error.message);
  process.exitCode = 1;
} finally {
  sqlite.close();
  await client.end();
}

}

main();
