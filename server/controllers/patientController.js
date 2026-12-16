const mongoose = require('mongoose');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');

const buildHttpError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

/**
 * Reusable aggregation pipeline stages to dynamically join doctorDetails using $lookup and $unwind.
 */
const doctorLookupStages = [
  {
    $lookup: {
      from: 'doctors',
      localField: 'assignedDoctorId',
      foreignField: '_id',
      as: 'doctorDetails',
    },
  },
  {
    $unwind: {
      path: '$doctorDetails',
      preserveNullAndEmptyArrays: true,
    },
  },
];

/**
 * Helper to fetch a single patient with populated doctorDetails via MongoDB aggregation.
 */
const findPatientWithDoctorById = async (id) => {
  const results = await Patient.aggregate([
    { $match: { _id: new mongoose.Types.ObjectId(id) } },
    ...doctorLookupStages,
  ]);
  return results[0] || null;
};

/**
 * GET /api/patients
 * Supports search by name, filter by status, gender, and doctorId.
 * Uses $lookup and $unwind to include doctorDetails dynamically.
 */
const getPatients = async (req, res, next) => {
  try {
    const { search, status, gender, doctorId } = req.query;
    const matchStage = {};

    if (search && search.trim()) {
      matchStage.name = { $regex: search.trim(), $options: 'i' };
    }
    if (status && status !== 'All') {
      matchStage.status = status;
    }
    if (gender && gender !== 'All') {
      matchStage.gender = gender;
    }
    if (doctorId && doctorId !== 'All') {
      if (!mongoose.Types.ObjectId.isValid(doctorId)) {
        throw buildHttpError('Invalid doctor filter ID', 400);
      }
      matchStage.assignedDoctorId = new mongoose.Types.ObjectId(doctorId);
    }

    const pipeline = [];
    if (Object.keys(matchStage).length > 0) {
      pipeline.push({ $match: matchStage });
    }

    pipeline.push(...doctorLookupStages, {
      $sort: { admittedDate: -1, createdAt: -1 },
    });

    const patients = await Patient.aggregate(pipeline);

    res.status(200).json({
      success: true,
      count: patients.length,
      data: patients,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/patients/:id
 * Retrieves a single patient with doctorDetails via $lookup and $unwind.
 */
const getPatientById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw buildHttpError('Invalid patient ID format', 400);
    }

    const patient = await findPatientWithDoctorById(id);
    if (!patient) {
      throw buildHttpError('Patient not found', 404);
    }

    res.status(200).json({
      success: true,
      data: patient,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/patients
 * Creates a new patient and returns the record with doctorDetails.
 */
const createPatient = async (req, res, next) => {
  try {
    const { name, age, gender, assignedDoctorId, admittedDate, status } = req.body;

    if (!name || age === undefined || age === null || age === '' || !gender || !assignedDoctorId) {
      throw buildHttpError('Name, age, gender, and assigned doctor are required', 400);
    }

    if (!mongoose.Types.ObjectId.isValid(assignedDoctorId)) {
      throw buildHttpError('Invalid assignedDoctorId format', 400);
    }

    const doctorExists = await Doctor.findById(assignedDoctorId).lean();
    if (!doctorExists) {
      throw buildHttpError('Selected doctor does not exist', 404);
    }

    const numericAge = Number(age);
    if (Number.isNaN(numericAge) || numericAge < 0 || numericAge > 150) {
      throw buildHttpError('Age must be a valid number between 0 and 150', 400);
    }

    const patient = await Patient.create({
      name: String(name).trim(),
      age: numericAge,
      gender,
      assignedDoctorId,
      admittedDate: admittedDate ? new Date(admittedDate) : new Date(),
      status: status || 'Stable',
    });

    const populatedPatient = await findPatientWithDoctorById(patient._id);

    res.status(201).json({
      success: true,
      message: 'Patient admitted successfully',
      data: populatedPatient,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/patients/:id
 * Updates a patient record and returns the updated document with doctorDetails.
 */
const updatePatient = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw buildHttpError('Invalid patient ID format', 400);
    }

    const { name, age, gender, assignedDoctorId, admittedDate, status } = req.body;

    if (!name || age === undefined || age === null || age === '' || !gender || !assignedDoctorId || !status) {
      throw buildHttpError('Name, age, gender, assigned doctor, and status are required', 400);
    }

    if (!mongoose.Types.ObjectId.isValid(assignedDoctorId)) {
      throw buildHttpError('Invalid assignedDoctorId format', 400);
    }

    const doctorExists = await Doctor.findById(assignedDoctorId).lean();
    if (!doctorExists) {
      throw buildHttpError('Selected doctor does not exist', 404);
    }

    const numericAge = Number(age);
    if (Number.isNaN(numericAge) || numericAge < 0 || numericAge > 150) {
      throw buildHttpError('Age must be a valid number between 0 and 150', 400);
    }

    const updatePayload = {
      name: String(name).trim(),
      age: numericAge,
      gender,
      assignedDoctorId,
      status,
    };

    if (admittedDate) {
      updatePayload.admittedDate = new Date(admittedDate);
    }

    const updated = await Patient.findByIdAndUpdate(id, updatePayload, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      throw buildHttpError('Patient not found', 404);
    }

    const populatedPatient = await findPatientWithDoctorById(updated._id);

    res.status(200).json({
      success: true,
      message: 'Patient updated successfully',
      data: populatedPatient,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/patients/:id
 * Deletes a patient record.
 */
const deletePatient = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw buildHttpError('Invalid patient ID format', 400);
    }

    const deletedPatient = await Patient.findByIdAndDelete(id).lean();
    if (!deletedPatient) {
      throw buildHttpError('Patient not found', 404);
    }

    res.status(200).json({
      success: true,
      message: 'Patient record deleted successfully',
      data: { _id: id },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPatients,
  getPatientById,
  createPatient,
  updatePatient,
  deletePatient,
  doctorLookupStages,
};
