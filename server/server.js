require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { seedDatabase } = require('./config/seedData');
const createApp = require('./app');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    if (process.env.AUTO_SEED !== 'false') {
      const seedResult = await seedDatabase({ force: false });
      console.log(
        `Database initialized (Doctors: ${seedResult.doctorsCount}, Patients: ${seedResult.patientsCount})`
      );
    }

    const app = createApp();
    const server = app.listen(PORT, () => {
      console.log(`Server listening on http://localhost:${PORT}`);
    });

    const shutdown = async () => {
      console.log('Shutting down server...');
      server.close(async () => {
        await mongoose.connection.close();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
