import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
export const TOKEN_KEY = 'clinica_odonto_token';
export const USER_KEY = 'clinica_odonto_user';

const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      window.dispatchEvent(new CustomEvent('auth:unauthorized'));
    }
    return Promise.reject(error);
  }
);

/**
 * Extracts a human-readable error message from FastAPI/Axios errors.
 */
export function getErrorMessage(error, fallback = 'Ocorreu um erro inesperado. Tente novamente.') {
  if (!error) return fallback;
  if (!error.response) {
    return 'Não foi possível conectar ao servidor. Verifique se a API está em execução.';
  }
  const detail = error.response.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((item) => item.msg || JSON.stringify(item)).join(' • ');
  }
  return error.response.data?.message || fallback;
}

export const authApi = {
  login: (email, senha) => api.post('/auth/login', { email, senha }),
  register: (payload) => api.post('/auth/register', payload),
  me: () => api.get('/auth/me'),
};

export const clinicApi = {
  getStatus: () => api.get('/status'),
  updateStatus: (payload) => api.put('/admin/status', payload),
};

export const noticesApi = {
  list: () => api.get('/notices'),
  create: (payload) => api.post('/admin/notices', payload),
  update: (id, payload) => api.put(`/admin/notices/${id}`, payload),
  remove: (id) => api.delete(`/admin/notices/${id}`),
};

export const slotsApi = {
  list: (date) =>
    api.get('/slots/available', {
      params: date ? { data_inicio: date, data_fim: date } : {},
    }),
  generate: (payload) => api.post('/admin/slots/generate', payload),
  toggleBlock: (id, payload) => api.patch(`/admin/slots/${id}/toggle-block`, payload),
};

export const appointmentsApi = {
  myAppointments: () => api.get('/appointments/me'),
  create: (payload) => api.post('/appointments', payload),
  cancel: (id) => api.patch(`/appointments/${id}/cancel`),
  listByDate: (data) => api.get('/admin/appointments', { params: data ? { data } : {} }),
  updateStatus: (id, status) => api.patch(`/admin/appointments/${id}/status`, { status }),
};

export default api;
