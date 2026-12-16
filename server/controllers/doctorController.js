const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');

const buildHttpError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

/**
 * GET /api/doctors
 * Retrieves all doctors with assigned patient count computed dynamically via $lookup.
 */
const getDoctors = async (req, res, next) => {
  try {
    const search = (req.query.search || '').trim();
    const specialization = (req.query.specialization || '').trim();

    const matchStage = {};
    if (search) {
      matchStage.$or = [
        { name: { $regex: search, $options: 'i' } },
        { specialization: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }
    if (specialization && specialization !== 'All') {
      matchStage.specialization = specialization;
    }

    const pipeline = [];
    if (Object.keys(matchStage).length > 0) {
      pipeline.push({ $match: matchStage });
    }

    pipeline.push(
      {
        $lookup: {
          from: 'patients',
          localField: '_id',
          foreignField: 'assignedDoctorId',
          as: 'assignedPatients',
        },
      },
      {
        $addFields: {
          patientCount: { $size: '$assignedPatients' },
          stableCount: {
            $size: {
              $filter: {
                input: '$assignedPatients',
                as: 'p',
                cond: { $eq: ['$$p.status', 'Stable'] },
              },
            },
          },
          underObservationCount: {
            $size: {
              $filter: {
                input: '$assignedPatients',
                as: 'p',
                cond: { $eq: ['$$p.status', 'Under Observation'] },
              },
            },
          },
          dischargedCount: {
            $size: {
              $filter: {
                input: '$assignedPatients',
                as: 'p',
                cond: { $eq: ['$$p.status', 'Discharged'] },
              },
            },
          },
        },
      },
      {
        $project: {
          assignedPatients: 0,
        },
      },
      {
        $sort: { name: 1 },
      }
    );

    const doctors = await Doctor.aggregate(pipeline);
    res.status(200).json({
      success: true,
      count: doctors.length,
      data: doctors,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/doctors/:id
 * Retrieves a single doctor along with their assigned patients.
 */
const getDoctorById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw buildHttpError('Invalid doctor ID format', 400);
    }

    const doctor = await Doctor.findById(id).lean();
    if (!doctor) {
      throw buildHttpError('Doctor not found', 404);
    }

    const assignedPatients = await Patient.find({ assignedDoctorId: doctor._id })
      .sort({ admittedDate: -1 })
      .lean();

    res.status(200).json({
      success: true,
      data: {
        ...doctor,
        patientCount: assignedPatients.length,
        assignedPatients,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/doctors
 * Creates a new doctor record.
 */
const createDoctor = async (req, res, next) => {
  try {
    const { name, specialization, email, phone } = req.body;

    if (!name || !specialization || !email || !phone) {
      throw buildHttpError('Name, specialization, email, and phone are required', 400);
    }

    const doctor = await Doctor.create({
      name: String(name).trim(),
      specialization: String(specialization).trim(),
      email: String(email).trim().toLowerCase(),
      phone: String(phone).trim(),
    });

    res.status(201).json({
      success: true,
      message: 'Doctor added successfully',
      data: {
        ...doctor.toObject(),
        patientCount: 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/doctors/:id
 * Updates an existing doctor record.
 */
const updateDoctor = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw buildHttpError('Invalid doctor ID format', 400);
    }

    const { name, specialization, email, phone } = req.body;
    if (!name || !specialization || !email || !phone) {
      throw buildHttpError('Name, specialization, email, and phone are required', 400);
    }

    const updatedDoctor = await Doctor.findByIdAndUpdate(
      id,
      {
        name: String(name).trim(),
        specialization: String(specialization).trim(),
        email: String(email).trim().toLowerCase(),
        phone: String(phone).trim(),
      },
      { new: true, runValidators: true }
    ).lean();

    if (!updatedDoctor) {
      throw buildHttpError('Doctor not found', 404);
    }

    const patientCount = await Patient.countDocuments({ assignedDoctorId: updatedDoctor._id });

    res.status(200).json({
      success: true,
      message: 'Doctor updated successfully',
      data: {
        ...updatedDoctor,
        patientCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/doctors/:id
 * Deletes a doctor record by ID.
 */
const deleteDoctor = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw buildHttpError('Invalid doctor ID format', 400);
    }

    const doctor = await Doctor.findById(id);
    if (!doctor) {
      throw buildHttpError('Doctor not found', 404);
    }

    const assignedPatientsCount = await Patient.countDocuments({ assignedDoctorId: doctor._id });

    await Doctor.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message:
        assignedPatientsCount > 0
          ? `Doctor deleted. Note: ${assignedPatientsCount} patient(s) remain without an active doctor assignment.`
          : 'Doctor deleted successfully',
      data: { _id: id, unassignedPatients: assignedPatientsCount },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDoctors,
  getDoctorById,
  createDoctor,
  updateDoctor,
  deleteDoctor,
};
