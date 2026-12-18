import api from './api';

export const theatreService = {
  getCities: async () => {
    const res = await api.get('/theatres/cities');
    return res.data;
  },
  getTheatres: async (params = {}) => {
    const res = await api.get('/theatres', { params });
    return res.data;
  },
  getTheatreById: async (id) => {
    const res = await api.get(`/theatres/${id}`);
    return res.data;
  },
  createTheatre: async (payload) => {
    const res = await api.post('/theatres', payload);
    return res.data;
  },
  updateTheatre: async (id, payload) => {
    const res = await api.put(`/theatres/${id}`, payload);
    return res.data;
  },
  deleteTheatre: async (id) => {
    const res = await api.delete(`/theatres/${id}`);
    return res.data;
  },
  getScreens: async (theatreId) => {
    const res = await api.get(`/theatres/${theatreId}/screens`);
    return res.data;
  },
  createScreen: async (theatreId, payload) => {
    const res = await api.post(`/theatres/${theatreId}/screens`, payload);
    return res.data;
  },
  updateScreen: async (theatreId, screenId, payload) => {
    const res = await api.put(`/theatres/${theatreId}/screens/${screenId}`, payload);
    return res.data;
  },
  deleteScreen: async (theatreId, screenId) => {
    const res = await api.delete(`/theatres/${theatreId}/screens/${screenId}`);
    return res.data;
  },
};
