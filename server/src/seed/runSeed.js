import dotenv from 'dotenv';
import { connectDB, disconnectDB } from '../config/db.js';
import { seedDatabase } from './seedData.js';

dotenv.config();

async function run() {
  await connectDB();
  await seedDatabase();
  await disconnectDB();
}

run();
