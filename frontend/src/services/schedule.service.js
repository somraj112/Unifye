import api from './api';

const verifierKey = 'unifye.calendarVerifier';

export function clearCalendarVerifier() {
  sessionStorage.removeItem(verifierKey);
}

const scheduleService = {
  getSchedule: async (range, { signal } = {}) => {
    const response = await api.get('/schedule', { params: range, signal });
    return response.data;
  },

  createSchedule: async (scheduleData) => {
    const response = await api.post('/schedule', scheduleData);
    return response.data;
  },

  updateSchedule: async (id, scheduleData) => {
    const response = await api.put(`/schedule/${id}`, scheduleData);
    return response.data;
  },

  deleteSchedule: async (id) => {
    const response = await api.delete(`/schedule/${id}`);
    return response.data;
  },

  connectGoogle: async () => {
    const { data } = await api.get('/schedule/connect');
    if (!data.url || !data.codeVerifier) throw new Error('Incomplete Calendar connection');
    // Only the initiating tab needs this secret. Never put it in a URL.
    sessionStorage.setItem(verifierKey, data.codeVerifier);
    return { url: data.url };
  },

  completeGoogle: async (ticket) => {
    const codeVerifier = sessionStorage.getItem(verifierKey);
    clearCalendarVerifier();
    if (!ticket || !codeVerifier) return false;
    const { data } = await api.post('/schedule/connect/complete', { ticket, codeVerifier });
    return data.googleConnected === true;
  },

  // Keeping this for backward compatibility if used elsewhere, though req didn't specify strict removal
  addToSchedule: async (classData) => {
    const response = await api.post('/schedule', classData);
    return response.data;
  },

  removeFromSchedule: async (id) => {
    const response = await api.delete(`/schedule/${id}`);
    return response.data;
  },
};

export default scheduleService;
