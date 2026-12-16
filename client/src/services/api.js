import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.message) {
    return error.message;
  }
  return fallback;
};

export const doctorService = {
  getAll: async (params = {}) => {
    const res = await api.get('/doctors', { params });
    return res.data;
  },
  getById: async (id) => {
    const res = await api.get(`/doctors/${id}`);
    return res.data;
  },
  create: async (payload) => {
    const res = await api.post('/doctors', payload);
    return res.data;
  },
  update: async (id, payload) => {
    const res = await api.put(`/doctors/${id}`, payload);
    return res.data;
  },
  remove: async (id) => {
    const res = await api.delete(`/doctors/${id}`);
    return res.data;
  },
};

export const patientService = {
  getAll: async (params = {}) => {
    const res = await api.get('/patients', { params });
    return res.data;
  },
  getById: async (id) => {
    const res = await api.get(`/patients/${id}`);
    return res.data;
  },
  create: async (payload) => {
    const res = await api.post('/patients', payload);
    return res.data;
  },
  update: async (id, payload) => {
    const res = await api.put(`/patients/${id}`, payload);
    return res.data;
  },
  remove: async (id) => {
    const res = await api.delete(`/patients/${id}`);
    return res.data;
  },
};

export const dashboardService = {
  getStats: async () => {
    const res = await api.get('/dashboard/stats');
    return res.data;
  },
  getDoctorStatistics: async () => {
    const res = await api.get('/dashboard/doctor-statistics');
    return res.data;
  },
};

export const systemService = {
  getHealth: async () => {
    const res = await api.get('/health');
    return res.data;
  },
  seedData: async (force = false) => {
    const res = await api.post('/seed', { force });
    return res.data;
  },
};

export default api;
