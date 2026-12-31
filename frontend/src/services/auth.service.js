import api, { setApiToken } from './api';
import { clearCalendarVerifier } from './schedule.service';

function clearSession() {
  clearCalendarVerifier();
  setApiToken(null);
  localStorage.removeItem('token');
  sessionStorage.removeItem('token');
}

function saveSession(token, remember) {
  clearCalendarVerifier();
  const target = remember ? localStorage : sessionStorage;
  const other = remember ? sessionStorage : localStorage;
  other.removeItem('token');
  target.setItem('token', token);
  setApiToken(token);
}

const authService = {
  restoreSession() {
    const saved = localStorage.getItem('token');
    const temporary = sessionStorage.getItem('token');
    // Older versions could leave two different account tokens behind.
    if (saved && temporary && saved !== temporary) {
      clearSession();
      return null;
    }
    const token = temporary || saved;
    setApiToken(token);
    return token;
  },

  clearSession,
  saveSession,

  login: async (credentials, { signal }) => {
    const { data } = await api.post('/auth/login', credentials, { signal });
    return data;
  },

  register: async (userData, { signal }) => {
    const { data } = await api.post('/auth/signup', userData, { signal });
    return data;
  },

  logout: async () => {
    clearSession();
    // Cookie expiry is best effort. A slow or offline API must never block sign-out.
    try {
      await api.post('/auth/logout', null, { timeout: 5000 });
    } catch {
      return false;
    }
    return true;
  },

  getCurrentUser: async () => {
    const response = await api.get('/users/me');
    return response.data;
  },

  updateProfile: async (formData) => {
    const response = await api.patch('/users/profile', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }
};

export default authService;
