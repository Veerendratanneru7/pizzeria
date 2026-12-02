import dotenv from 'dotenv';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { seedDatabase } from './seed/seedData.js';

dotenv.config();

const PORT = Number(process.env.PORT) || 5001;

let server = null;

async function start() {
  await connectDB();
  await seedDatabase();
  server = app.listen(PORT, () => {
    console.log(`Pizzeria API running on http://localhost:${PORT}`);
  });
}

async function shutdown() {
  if (server) {
    server.close();
  }
  await disconnectDB();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

start();
