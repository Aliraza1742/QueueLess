import axios from 'axios';

// ─── Axios Instance ────────────────────────────────────────────────────────────
const api = axios.create({
  baseURL: '/api',
});

// Attach JWT token to every request if available
api.interceptors.request.use((config) => {
  const user = JSON.parse(localStorage.getItem('user'));
  if (user?.token) {
    config.headers.Authorization = `Bearer ${user.token}`;
  }
  return config;
});

// Unwrap { success, data } envelope on success, surface error message on failure
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error.response?.data?.message || error.message || 'Something went wrong';
    return Promise.reject(new Error(message));
  }
);

// ─── Clinic Service (Patient-facing) ───────────────────────────────────────────
export const clinicService = {
  /**
   * GET /api/clinics
   * Returns array of { id, name, department, location }
   */
  getClinics: async () => {
    const res = await api.get('/clinics');
    return res.data;
  },

  /**
   * POST /api/queue/join
   * Returns { tokenId, tokenNumber, estimatedWaitTime, peopleAhead, clinicName }
   */
  joinQueue: async (name, phone, clinicId, department) => {
    const res = await api.post('/queue/join', {
      name,
      phone,
      clinicId,
      ...(department ? { department } : {}),
    });
    return res.data;
  },

  /**
   * GET /api/queue/status/:tokenId
   * Returns { tokenNumber, status, currentServing, peopleAhead, ... }
   */
  getQueueStatus: async (tokenId) => {
    const res = await api.get(`/queue/status/${tokenId}`);
    return res.data;
  },
};

// ─── Admin Service ─────────────────────────────────────────────────────────────
export const adminService = {
  /**
   * POST /api/admin/login
   * Returns { id, name, email, clinicName, clinicId, role, token }
   */
  login: async (email, password) => {
    const res = await api.post('/admin/login', { email, password });
    return res.data;
  },

  /**
   * POST /api/admin/register
   * Returns { id, name, email, clinicName, clinicId, role, token }
   */
  register: async (data) => {
    const res = await api.post('/admin/register', data);
    return res.data;
  },

  /**
   * GET /api/admin/me
   * Returns current admin profile
   */
  getMe: async () => {
    const res = await api.get('/admin/me');
    return res.data;
  },
};

// ─── Queue Admin Service (Dashboard) ───────────────────────────────────────────
export const queueAdminService = {
  /**
   * GET /api/clinics/:id
   * Returns clinic details used by admin settings
   */
  getClinic: async (clinicId) => {
    const res = await api.get(`/clinics/${clinicId}`);
    return res.data;
  },

  /**
   * GET /api/queue/tokens/:clinicId
   * Returns today's active tokens for the admin's clinic
   */
  getTokens: async (clinicId) => {
    const res = await api.get(`/queue/tokens/${clinicId}`);
    return res.data;
  },

  /**
   * PUT /api/queue/call/:tokenId
   * Calls the next patient
   */
  callToken: async (tokenId) => {
    const res = await api.put(`/queue/call/${tokenId}`);
    return res.data;
  },

  /**
   * DELETE /api/queue/:tokenId
   * Removes a token from the queue
   */
  removeToken: async (tokenId) => {
    const res = await api.delete(`/queue/${tokenId}`);
    return res.data;
  },

  /**
   * DELETE /api/queue/reset/:clinicId
   * Cancels today's active queue tokens
   */
  resetQueue: async (clinicId) => {
    const res = await api.delete(`/queue/reset/${clinicId}`);
    return res.data;
  },

  /**
   * GET /api/queue/history/:clinicId
   * Returns aggregated queue history for the past 7 days
   */
  getHistory: async (clinicId) => {
    const res = await api.get(`/queue/history/${clinicId}`);
    return res.data;
  },

  /**
   * PUT /api/clinics/:clinicId
   * Updates clinic settings
   */
  updateClinicSettings: async (clinicId, settings) => {
    const res = await api.put(`/clinics/${clinicId}`, settings);
    return res.data;
  },
};

export const systemService = {
  getRuntimeInfo: async () => {
    const res = await api.get('/runtime-info');
    return res.data;
  },
};

export default api;

// ─── Notifications Service ───────────────────────────────────────────────────
export const notificationsService = {
  getVapidPublicKey: async () => {
    const res = await api.get('/notifications/vapidPublicKey');
    return res.data?.publicKey;
  },
  subscribe: async (tokenId, subscription) => {
    const res = await api.post('/notifications/subscribe', { tokenId, subscription });
    return res;
  },
};
