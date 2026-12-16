const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');
const { doctorLookupStages } = require('./patientController');

/**
 * GET /api/dashboard/stats
 * Dynamically calculates hospital KPIs, gender distribution, and recent admissions from MongoDB.
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const [
      totalDoctors,
      totalPatients,
      statusAggregation,
      genderAggregation,
      recentAdmissions,
    ] = await Promise.all([
      Doctor.countDocuments(),
      Patient.countDocuments(),
      Patient.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),
      Patient.aggregate([
        {
          $group: {
            _id: '$gender',
            count: { $sum: 1 },
          },
        },
      ]),
      Patient.aggregate([
        { $sort: { admittedDate: -1, createdAt: -1 } },
        { $limit: 5 },
        ...doctorLookupStages,
      ]),
    ]);

    const statusCounts = {
      Stable: 0,
      'Under Observation': 0,
      Discharged: 0,
    };

    for (const item of statusAggregation) {
      if (item._id && Object.prototype.hasOwnProperty.call(statusCounts, item._id)) {
        statusCounts[item._id] = item.count;
      }
    }

    const genderCounts = {
      Male: 0,
      Female: 0,
      Other: 0,
    };

    for (const item of genderAggregation) {
      if (item._id && Object.prototype.hasOwnProperty.call(genderCounts, item._id)) {
        genderCounts[item._id] = item.count;
      }
    }

    res.status(200).json({
      success: true,
      data: {
        totalDoctors,
        totalPatients,
        stablePatients: statusCounts.Stable,
        underObservationPatients: statusCounts['Under Observation'],
        dischargedPatients: statusCounts.Discharged,
        statusDistribution: statusCounts,
        genderDistribution: genderCounts,
        recentAdmissions,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/dashboard/doctor-statistics
 * Uses MongoDB $group and $lookup on patients collection to compute total patients per doctor,
 * and includes doctors with 0 assigned patients for complete hospital reporting.
 */
const getDoctorStatistics = async (req, res, next) => {
  try {
    const [aggregatedStats, allDoctors] = await Promise.all([
      Patient.aggregate([
        {
          $group: {
            _id: '$assignedDoctorId',
            totalPatients: { $sum: 1 },
            stableCount: {
              $sum: { $cond: [{ $eq: ['$status', 'Stable'] }, 1, 0] },
            },
            underObservationCount: {
              $sum: { $cond: [{ $eq: ['$status', 'Under Observation'] }, 1, 0] },
            },
            dischargedCount: {
              $sum: { $cond: [{ $eq: ['$status', 'Discharged'] }, 1, 0] },
            },
          },
        },
        {
          $lookup: {
            from: 'doctors',
            localField: '_id',
            foreignField: '_id',
            as: 'doctorDetails',
          },
        },
        {
          $unwind: '$doctorDetails',
        },
        {
          $project: {
            _id: '$doctorDetails._id',
            doctorId: '$doctorDetails._id',
            doctorName: '$doctorDetails.name',
            specialization: '$doctorDetails.specialization',
            email: '$doctorDetails.email',
            phone: '$doctorDetails.phone',
            totalPatients: 1,
            stableCount: 1,
            underObservationCount: 1,
            dischargedCount: 1,
          },
        },
        {
          $sort: { totalPatients: -1, doctorName: 1 },
        },
      ]),
      Doctor.find().sort({ name: 1 }).lean(),
    ]);

    const statsByDoctorId = new Map(
      aggregatedStats.map((entry) => [String(entry.doctorId), entry])
    );

    const completeStats = allDoctors.map((doc) => {
      const existing = statsByDoctorId.get(String(doc._id));
      if (existing) return existing;
      return {
        _id: doc._id,
        doctorId: doc._id,
        doctorName: doc.name,
        specialization: doc.specialization,
        email: doc.email,
        phone: doc.phone,
        totalPatients: 0,
        stableCount: 0,
        underObservationCount: 0,
        dischargedCount: 0,
      };
    });

    completeStats.sort(
      (a, b) => b.totalPatients - a.totalPatients || a.doctorName.localeCompare(b.doctorName)
    );

    res.status(200).json({
      success: true,
      count: completeStats.length,
      data: completeStats,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
  getDoctorStatistics,
};
