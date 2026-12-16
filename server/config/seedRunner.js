require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./db');
const { seedDatabase } = require('./seedData');

const runSeed = async () => {
  try {
    await connectDB();
    const force = process.argv.includes('--force');
    const result = await seedDatabase({ force });
    console.log('Database seed complete:', result);
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exit(1);
  }
};

runSeed();
