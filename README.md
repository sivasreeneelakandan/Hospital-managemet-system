# Hospital Management System (MERN Stack)

A complete, responsive Hospital Management System built with **MongoDB**, **Express.js**, **React.js**, **Node.js**, **Tailwind CSS**, **Lucide React**, **Axios**, and **React Router DOM**.

---

## Project Structure

```text
hospital-management-system/
├── client/                     # React + Vite + Tailwind CSS frontend
│   ├── src/
│   │   ├── components/         # Reusable UI modals, cards, badges, toasts
│   │   ├── layouts/            # MainLayout with responsive sidebar navigation
│   │   ├── pages/              # Dashboard, Doctors, Patients, Reports, Settings
│   │   ├── services/           # Axios API client & service wrappers
│   │   ├── App.jsx             # React Router configuration
│   │   └── main.jsx            # Entry point
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/                     # Node.js + Express + Mongoose backend
│   ├── config/
│   │   ├── db.js               # MongoDB connection manager
│   │   ├── seedData.js         # Sample doctors & patients initializer
│   │   └── seedRunner.js       # CLI seed runner
│   ├── controllers/            # Business logic & MongoDB aggregation pipelines
│   ├── middleware/             # Centralized error handling
│   ├── models/                 # Mongoose schemas (Doctor, Patient)
│   ├── routes/                 # Express REST API routes
│   ├── tests/                  # End-to-end API & aggregation tests
│   ├── .env.example            # Environment variable template
│   ├── app.js                  # Express app factory
│   ├── package.json
│   └── server.js               # HTTP server entry point
└── README.md
```

---

## Database Schema (`hospitalDB`)

1. **`doctors` Collection**
   - `_id`: `ObjectId`
   - `name`: `String`
   - `specialization`: `String`
   - `email`: `String` (unique)
   - `phone`: `String`

2. **`patients` Collection**
   - `_id`: `ObjectId`
   - `name`: `String`
   - `age`: `Number`
   - `gender`: `String` (`Male` | `Female` | `Other`)
   - `assignedDoctorId`: `ObjectId` (references `doctors._id`)
   - `admittedDate`: `Date`
   - `status`: `String` (`Stable` | `Under Observation` | `Discharged`)

### MongoDB Aggregation Pipelines Used
- **Dynamic Doctor Details (`$lookup` + `$unwind`)**: Used in `GET /api/patients`, `GET /api/patients/:id`, and recent admissions in `GET /api/dashboard/stats`.
- **Doctor-wise Patient Statistics (`$group` + `$lookup`)**: Used in `GET /api/dashboard/doctor-statistics` and `GET /api/doctors` to compute per-doctor patient counts and status breakdowns.

---

## Prerequisites

- **Node.js** (v18+ recommended)
- **npm**
- **MongoDB** (local MongoDB Community Server running on `127.0.0.1:27017` or a MongoDB Atlas connection string)

---

## Installation & Setup

### 1. Configure Backend Environment
```bash
cd server
cp .env.example .env
```
Edit `server/.env` as needed:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/hospitalDB
AUTO_SEED=true
CLIENT_ORIGIN=http://localhost:5173
```

### 2. Install Dependencies
```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 3. Run the Application

Open two terminals:

**Terminal 1 — Start Express Backend:**
```bash
cd server
npm run dev
```
The server starts on `http://localhost:5000`, connects to `hospitalDB`, and automatically seeds the sample doctors and patients if the collections are empty.

**Terminal 2 — Start React Frontend:**
```bash
cd client
npm run dev
```
Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests directly to `http://localhost:5000`.

### 4. Optional: Manually Reset / Re-seed Sample Data
```bash
cd server
npm run seed -- --force
```
Or click **Reset Sample Data** inside the **Settings** page in the UI.

---

## REST API Endpoints

### Doctors
- `GET /api/doctors` — List all doctors with dynamic assigned patient counts
- `GET /api/doctors/:id` — Get individual doctor details and assigned patients
- `POST /api/doctors` — Add a new doctor
- `PUT /api/doctors/:id` — Update doctor details
- `DELETE /api/doctors/:id` — Delete a doctor

### Patients
- `GET /api/patients` — List patients with `doctorDetails` (`$lookup` + `$unwind`); supports `search`, `status`, `gender`, `doctorId` query parameters
- `GET /api/patients/:id` — Get single patient with `doctorDetails`
- `POST /api/patients` — Admit a new patient
- `PUT /api/patients/:id` — Update patient details
- `DELETE /api/patients/:id` — Delete a patient

### Dashboard & System
- `GET /api/dashboard/stats` — Total doctors, total patients, status counts, gender breakdown, and recent admissions
- `GET /api/dashboard/doctor-statistics` — Doctor-wise patient statistics via `$group` and `$lookup`
- `GET /api/health` — Database connection status and collection counts
- `POST /api/seed` — Initialize or reset sample records

---

## Running End-to-End Tests

The backend includes an automated E2E test script (`server/tests/e2e.test.js`) that runs all CRUD operations, validation checks, and MongoDB aggregation pipelines against a real `mongod` instance:

```bash
cd server
npm run test:e2e
```
