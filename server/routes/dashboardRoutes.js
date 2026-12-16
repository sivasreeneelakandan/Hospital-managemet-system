const express = require('express');
const {
  getDashboardStats,
  getDoctorStatistics,
} = require('../controllers/dashboardController');

const router = express.Router();

router.get('/stats', getDashboardStats);
router.get('/doctor-statistics', getDoctorStatistics);

module.exports = router;
