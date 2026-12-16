const express = require('express');
const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');
const { seedDatabase } = require('../config/seedData');

const router = express.Router();

router.get('/health', async (req, res, next) => {
  try {
    const stateMap = {
      0: 'Disconnected',
      1: 'Connected',
      2: 'Connecting',
      3: 'Disconnecting',
    };
    const [doctorsCount, patientsCount] = await Promise.all([
      Doctor.countDocuments(),
      Patient.countDocuments(),
    ]);

    res.status(200).json({
      success: true,
      data: {
        status: 'OK',
        database: {
          name: mongoose.connection.name || 'hospitalDB',
          host: mongoose.connection.host || 'unknown',
          state: stateMap[mongoose.connection.readyState] || 'Unknown',
        },
        collections: {
          doctors: doctorsCount,
          patients: patientsCount,
        },
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

router.post('/seed', async (req, res, next) => {
  try {
    const force = Boolean(req.body?.force);
    const result = await seedDatabase({ force });
    res.status(200).json({
      success: true,
      message: force
        ? 'Sample hospital data reset and seeded successfully'
        : 'Sample hospital data verified',
      data: result,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
