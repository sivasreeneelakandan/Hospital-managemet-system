const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');

const SAMPLE_DOCTOR_IDS = {
  SARAH: new mongoose.Types.ObjectId('675000000000000000000001'),
  ALEX: new mongoose.Types.ObjectId('675000000000000000000002'),
};

const getSampleDoctors = () => [
  {
    _id: SAMPLE_DOCTOR_IDS.SARAH,
    name: 'Dr. Sarah Jenkins',
    specialization: 'Cardiology',
    email: 'sarah.j@hospital.com',
    phone: '+1234567890',
  },
  {
    _id: SAMPLE_DOCTOR_IDS.ALEX,
    name: 'Dr. Alex Rivera',
    specialization: 'Pediatrics',
    email: 'alex.r@hospital.com',
    phone: '+1987654321',
  },
];

const getSamplePatients = (sarahId, alexId) => {
  const now = Date.now();
  return [
    {
      name: 'John Doe',
      age: 34,
      gender: 'Male',
      assignedDoctorId: sarahId,
      admittedDate: new Date(now - 1 * 24 * 60 * 60 * 1000),
      status: 'Stable',
    },
    {
      name: 'Jane Smith',
      age: 28,
      gender: 'Female',
      assignedDoctorId: sarahId,
      admittedDate: new Date(now - 2 * 24 * 60 * 60 * 1000),
      status: 'Under Observation',
    },
    {
      name: 'Mark Miller',
      age: 7,
      gender: 'Male',
      assignedDoctorId: alexId,
      admittedDate: new Date(now - 5 * 24 * 60 * 60 * 1000),
      status: 'Discharged',
    },
  ];
};

/**
 * Seeds sample doctors and patients if the collections are empty,
 * or resets and re-seeds when { force: true } is passed.
 */
const seedDatabase = async ({ force = false } = {}) => {
  if (force) {
    await Patient.deleteMany({});
    await Doctor.deleteMany({});
  }

  let doctorCount = await Doctor.countDocuments();
  let patientCount = await Patient.countDocuments();

  if (doctorCount === 0) {
    await Doctor.insertMany(getSampleDoctors());
    doctorCount = await Doctor.countDocuments();
  }

  if (patientCount === 0) {
    const sarah =
      (await Doctor.findOne({ email: 'sarah.j@hospital.com' })) ||
      (await Doctor.findById(SAMPLE_DOCTOR_IDS.SARAH));
    const alex =
      (await Doctor.findOne({ email: 'alex.r@hospital.com' })) ||
      (await Doctor.findById(SAMPLE_DOCTOR_IDS.ALEX));

    if (sarah && alex) {
      await Patient.insertMany(getSamplePatients(sarah._id, alex._id));
      patientCount = await Patient.countDocuments();
    }
  }

  return {
    seeded: force || (doctorCount > 0 && patientCount > 0),
    doctorsCount: doctorCount,
    patientsCount: patientCount,
  };
};

module.exports = {
  SAMPLE_DOCTOR_IDS,
  seedDatabase,
};
