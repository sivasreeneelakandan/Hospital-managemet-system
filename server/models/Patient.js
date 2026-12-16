const mongoose = require('mongoose');

const PATIENT_STATUSES = ['Stable', 'Under Observation', 'Discharged'];
const PATIENT_GENDERS = ['Male', 'Female', 'Other'];

const patientSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Patient name is required'],
      trim: true,
      minlength: [2, 'Patient name must be at least 2 characters'],
      maxlength: [100, 'Patient name cannot exceed 100 characters'],
    },
    age: {
      type: Number,
      required: [true, 'Age is required'],
      min: [0, 'Age cannot be negative'],
      max: [150, 'Age cannot exceed 150'],
    },
    gender: {
      type: String,
      required: [true, 'Gender is required'],
      enum: {
        values: PATIENT_GENDERS,
        message: 'Gender must be Male, Female, or Other',
      },
    },
    assignedDoctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: [true, 'Assigned doctor is required'],
    },
    admittedDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      required: [true, 'Status is required'],
      enum: {
        values: PATIENT_STATUSES,
        message: 'Status must be Stable, Under Observation, or Discharged',
      },
      default: 'Stable',
    },
  },
  {
    collection: 'patients',
    timestamps: true,
  }
);

module.exports = mongoose.model('Patient', patientSchema);
module.exports.PATIENT_STATUSES = PATIENT_STATUSES;
module.exports.PATIENT_GENDERS = PATIENT_GENDERS;
