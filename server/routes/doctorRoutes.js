const express = require('express');
const {
  getDoctors,
  getDoctorById,
  createDoctor,
  updateDoctor,
  deleteDoctor,
} = require('../controllers/doctorController');

const router = express.Router();

router.route('/').get(getDoctors).post(createDoctor);
router.route('/:id').get(getDoctorById).put(updateDoctor).delete(deleteDoctor);

module.exports = router;
