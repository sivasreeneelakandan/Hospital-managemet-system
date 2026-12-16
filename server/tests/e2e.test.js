const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const connectDB = require('../config/db');
const { seedDatabase, SAMPLE_DOCTOR_IDS } = require('../config/seedData');
const createApp = require('../app');

const runTests = async () => {
  let mongod;
  let server;

  try {
    console.log('Starting MongoDB instance for E2E verification...');
    mongod = await MongoMemoryServer.create({
      instance: { dbName: 'hospitalDB' },
    });
    const uri = mongod.getUri('hospitalDB');

    await connectDB(uri);
    await seedDatabase({ force: true });

    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', resolve);
    });
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}/api`;

    const request = async (path, options = {}) => {
      const res = await fetch(`${baseUrl}${path}`, {
        headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
        ...options,
      });
      const body = await res.json();
      return { status: res.status, body };
    };

    // 1. Health check
    const healthRes = await request('/health');
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.body.data.database.name, 'hospitalDB');
    assert.equal(healthRes.body.data.database.state, 'Connected');
    assert.equal(healthRes.body.data.collections.doctors, 2);
    assert.equal(healthRes.body.data.collections.patients, 3);
    console.log('[PASS] GET /api/health');

    // 2. Dashboard stats
    const statsRes = await request('/dashboard/stats');
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.body.data.totalDoctors, 2);
    assert.equal(statsRes.body.data.totalPatients, 3);
    assert.equal(statsRes.body.data.stablePatients, 1);
    assert.equal(statsRes.body.data.underObservationPatients, 1);
    assert.equal(statsRes.body.data.dischargedPatients, 1);
    assert.equal(statsRes.body.data.recentAdmissions.length, 3);
    assert.ok(statsRes.body.data.recentAdmissions[0].doctorDetails?.name);
    console.log('[PASS] GET /api/dashboard/stats');

    // 3. Doctor-wise statistics ($group + $lookup)
    const docStatsRes = await request('/dashboard/doctor-statistics');
    assert.equal(docStatsRes.status, 200);
    assert.equal(docStatsRes.body.data.length, 2);
    const sarahStats = docStatsRes.body.data.find(
      (d) => String(d.doctorId) === String(SAMPLE_DOCTOR_IDS.SARAH)
    );
    const alexStats = docStatsRes.body.data.find(
      (d) => String(d.doctorId) === String(SAMPLE_DOCTOR_IDS.ALEX)
    );
    assert.equal(sarahStats.doctorName, 'Dr. Sarah Jenkins');
    assert.equal(sarahStats.totalPatients, 2);
    assert.equal(sarahStats.stableCount, 1);
    assert.equal(sarahStats.underObservationCount, 1);
    assert.equal(alexStats.doctorName, 'Dr. Alex Rivera');
    assert.equal(alexStats.totalPatients, 1);
    assert.equal(alexStats.dischargedCount, 1);
    console.log('[PASS] GET /api/dashboard/doctor-statistics ($group + $lookup)');

    // 4. Patients list with $lookup + $unwind & filters
    const patientsRes = await request('/patients');
    assert.equal(patientsRes.status, 200);
    assert.equal(patientsRes.body.data.length, 3);
    const john = patientsRes.body.data.find((p) => p.name === 'John Doe');
    assert.equal(john.doctorDetails.name, 'Dr. Sarah Jenkins');
    assert.equal(john.doctorDetails.specialization, 'Cardiology');

    const searchRes = await request('/patients?search=Jane');
    assert.equal(searchRes.body.data.length, 1);
    assert.equal(searchRes.body.data[0].name, 'Jane Smith');

    const statusFilterRes = await request('/patients?status=Discharged');
    assert.equal(statusFilterRes.body.data.length, 1);
    assert.equal(statusFilterRes.body.data[0].name, 'Mark Miller');

    const genderFilterRes = await request('/patients?gender=Male');
    assert.equal(genderFilterRes.body.data.length, 2);
    console.log('[PASS] GET /api/patients ($lookup + $unwind + search/status/gender filters)');

    // 5. Doctor CRUD + validation
    const badDoctorRes = await request('/doctors', {
      method: 'POST',
      body: JSON.stringify({ name: 'Incomplete' }),
    });
    assert.equal(badDoctorRes.status, 400);

    const createDocRes = await request('/doctors', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Dr. Elena Rostova',
        specialization: 'Neurology',
        email: 'elena.r@hospital.com',
        phone: '+1555123456',
      }),
    });
    assert.equal(createDocRes.status, 201);
    const newDoctorId = createDocRes.body.data._id;

    const dupDocRes = await request('/doctors', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Dr. Elena Clone',
        specialization: 'Neurology',
        email: 'elena.r@hospital.com',
        phone: '+1555123456',
      }),
    });
    assert.equal(dupDocRes.status, 409);

    const getDocRes = await request(`/doctors/${newDoctorId}`);
    assert.equal(getDocRes.status, 200);
    assert.equal(getDocRes.body.data.name, 'Dr. Elena Rostova');

    const updateDocRes = await request(`/doctors/${newDoctorId}`, {
      method: 'PUT',
      body: JSON.stringify({
        name: 'Dr. Elena Rostova',
        specialization: 'Neurosurgery',
        email: 'elena.r@hospital.com',
        phone: '+1555999888',
      }),
    });
    assert.equal(updateDocRes.status, 200);
    assert.equal(updateDocRes.body.data.specialization, 'Neurosurgery');
    console.log('[PASS] Doctor CRUD (POST, GET/:id, PUT, validation)');

    // 6. Patient CRUD + dynamic stats verification
    const createPatientRes = await request('/patients', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Emily Clark',
        age: 42,
        gender: 'Female',
        assignedDoctorId: newDoctorId,
        status: 'Stable',
      }),
    });
    assert.equal(createPatientRes.status, 201);
    assert.equal(createPatientRes.body.data.doctorDetails.name, 'Dr. Elena Rostova');
    const newPatientId = createPatientRes.body.data._id;

    const getPatientRes = await request(`/patients/${newPatientId}`);
    assert.equal(getPatientRes.status, 200);
    assert.equal(getPatientRes.body.data.doctorDetails.specialization, 'Neurosurgery');

    const updatePatientRes = await request(`/patients/${newPatientId}`, {
      method: 'PUT',
      body: JSON.stringify({
        name: 'Emily Clark',
        age: 43,
        gender: 'Female',
        assignedDoctorId: SAMPLE_DOCTOR_IDS.ALEX,
        status: 'Under Observation',
      }),
    });
    assert.equal(updatePatientRes.status, 200);
    assert.equal(updatePatientRes.body.data.doctorDetails.name, 'Dr. Alex Rivera');
    assert.equal(updatePatientRes.body.data.status, 'Under Observation');

    const updatedStatsRes = await request('/dashboard/stats');
    assert.equal(updatedStatsRes.body.data.totalDoctors, 3);
    assert.equal(updatedStatsRes.body.data.totalPatients, 4);
    assert.equal(updatedStatsRes.body.data.underObservationPatients, 2);

    const deletePatientRes = await request(`/patients/${newPatientId}`, {
      method: 'DELETE',
    });
    assert.equal(deletePatientRes.status, 200);

    const deleteDocRes = await request(`/doctors/${newDoctorId}`, {
      method: 'DELETE',
    });
    assert.equal(deleteDocRes.status, 200);
    console.log('[PASS] Patient CRUD + DELETE doctor/patient + dynamic stats');

    // 7. Re-seed check
    const seedRes = await request('/seed', {
      method: 'POST',
      body: JSON.stringify({ force: true }),
    });
    assert.equal(seedRes.status, 200);
    assert.equal(seedRes.body.data.doctorsCount, 2);
    assert.equal(seedRes.body.data.patientsCount, 3);
    console.log('[PASS] POST /api/seed');

    console.log('\nAll E2E API and MongoDB aggregation tests passed!');
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
    if (mongod) {
      await mongod.stop();
    }
  }
};

runTests().catch((err) => {
  console.error('E2E test failure:', err);
  process.exit(1);
});
