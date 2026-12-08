const { Pool, types } = require('pg');
const path = require('path');
const fs = require('fs');

// Parse PostgreSQL BIGINT (COUNT(*)) as JS integer
types.setTypeParser(20, (val) => (val === null ? null : parseInt(val, 10)));
// Parse PostgreSQL NUMERIC (amount, balance, SUM) as JS float
types.setTypeParser(1700, (val) => (val === null ? null : parseFloat(val)));
// Keep PostgreSQL DATE as raw 'YYYY-MM-DD' string to prevent timezone shift
types.setTypeParser(1082, (val) => val);

const pool = new Pool(
  process.env.DATABASE_URL
    ? { connectionString: process.env.DATABASE_URL }
    : {
        host: process.env.PGHOST || 'localhost',
        port: Number(process.env.PGPORT || 5433),
        user: process.env.PGUSER || 'postgres',
        password: process.env.PGPASSWORD || 'hiep303',
        database: process.env.PGDATABASE || 'lifehub_db'
      }
);

pool.on('error', (err) => {
  console.error('❌ Lỗi kết nối PostgreSQL Pool:', err.message);
});

/**
 * Convert SQLite-style '?' placeholders to PostgreSQL '$1, $2, ...'
 * ignoring '?' inside single-quoted string literals.
 */
function convertPlaceholders(sql) {
  let index = 0;
  let inSingleQuote = false;
  let result = '';

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'") {
      if (inSingleQuote && sql[i + 1] === "'") {
        result += "''";
        i++;
        continue;
      }
      inSingleQuote = !inSingleQuote;
      result += ch;
    } else if (ch === '?' && !inSingleQuote) {
      index += 1;
      result += `$${index}`;
    } else {
      result += ch;
    }
  }
  return result;
}

async function initSchema() {
  const schemaPath = path.resolve(__dirname, '../../sql/postgres_schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  await pool.query(schemaSql);
}

async function queryAll(sql, params = []) {
  const pgSql = convertPlaceholders(sql);
  const res = await pool.query(pgSql, params);
  return res.rows;
}

async function queryOne(sql, params = []) {
  const pgSql = convertPlaceholders(sql);
  const res = await pool.query(pgSql, params);
  return res.rows[0];
}

async function execute(sql, params = []) {
  const pgSql = convertPlaceholders(sql);
  const res = await pool.query(pgSql, params);
  return {
    changes: res.rowCount,
    rowCount: res.rowCount,
    rows: res.rows
  };
}

function parseJson(val, fallback = null) {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

module.exports = {
  pool,
  initSchema,
  queryAll,
  queryOne,
  execute,
  parseJson
};
