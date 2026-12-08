require('dotenv').config();
const app = require('./src/app');
const { initSchema } = require('./src/config/db');
const { seedDatabase } = require('./src/services/seedService');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    // Ensure PostgreSQL schema exists and seed default accounts if needed
    await initSchema();
    await seedDatabase();

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`=======================================================`);
      console.log(`🚀 LifeHub Server (PostgreSQL) đang chạy tại: http://localhost:${PORT}`);
      console.log(`🐘 PostgreSQL: ${process.env.PGHOST || 'localhost'}:${process.env.PGPORT || 5433}/${process.env.PGDATABASE || 'lifehub_db'}`);
      console.log(`🏥 Health check: http://localhost:${PORT}/health`);
      console.log(`=======================================================`);
    });
  } catch (err) {
    console.error('❌ Không thể khởi động server:', err);
    process.exit(1);
  }
}

startServer();
