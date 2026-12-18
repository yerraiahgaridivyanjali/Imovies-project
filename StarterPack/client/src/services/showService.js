import api from './api';

export const showService = {
  getShows: async (params = {}) => {
    const res = await api.get('/shows', { params });
    return res.data;
  },
  getShowById: async (id) => {
    const res = await api.get(`/shows/${id}`);
    return res.data;
  },
  createShow: async (payload) => {
    const res = await api.post('/shows', payload);
    return res.data;
  },
  updateShow: async (id, payload) => {
    const res = await api.put(`/shows/${id}`, payload);
    return res.data;
  },
  deleteShow: async (id) => {
    const res = await api.delete(`/shows/${id}`);
    return res.data;
  },
};
