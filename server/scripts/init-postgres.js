const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const { Client } = require('pg');

async function main() {
  const host = process.env.PGHOST || 'localhost';
  const port = Number(process.env.PGPORT || 5433);
  const user = process.env.PGUSER || 'postgres';
  const password = process.env.PGPASSWORD || '';
  const dbName = process.env.PGDATABASE || 'lifehub_db';

  // 1. Connect to default 'postgres' database to ensure target DB exists
  const adminClient = new Client({ host, port, user, password, database: 'postgres' });
  await adminClient.connect();
  const existsRes = await adminClient.query(
    'SELECT 1 FROM pg_database WHERE datname = $1',
    [dbName]
  );
  if (existsRes.rowCount === 0) {
    await adminClient.query(`CREATE DATABASE "${dbName}" ENCODING 'UTF8'`);
    console.log(`✅ Đã tạo database "${dbName}" trên PostgreSQL (${host}:${port}).`);
  } else {
    console.log(`ℹ️ Database "${dbName}" đã tồn tại trên PostgreSQL (${host}:${port}).`);
  }
  await adminClient.end();

  // 2. Connect to target DB and apply schema
  const targetClient = new Client({ host, port, user, password, database: dbName });
  await targetClient.connect();
  const schemaPath = path.resolve(__dirname, '../sql/postgres_schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  await targetClient.query(schemaSql);
  console.log(`✅ Đã khởi tạo đầy đủ 14 bảng và chỉ mục từ postgres_schema.sql.`);

  const tablesRes = await targetClient.query(`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public'
    ORDER BY tablename
  `);
  console.log('📋 Danh sách bảng:', tablesRes.rows.map(r => r.tablename).join(', '));
  await targetClient.end();
}

main().catch((err) => {
  console.error('❌ Lỗi khởi tạo PostgreSQL:', err.message);
  process.exit(1);
});
