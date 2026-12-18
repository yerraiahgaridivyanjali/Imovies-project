import api from './api';

export const movieService = {
  getMovies: async (params = {}) => {
    const res = await api.get('/movies', { params });
    return res.data;
  },
  getMovieById: async (id) => {
    const res = await api.get(`/movies/${id}`);
    return res.data;
  },
  createMovie: async (payload) => {
    const res = await api.post('/movies', payload);
    return res.data;
  },
  updateMovie: async (id, payload) => {
    const res = await api.put(`/movies/${id}`, payload);
    return res.data;
  },
  deleteMovie: async (id) => {
    const res = await api.delete(`/movies/${id}`);
    return res.data;
  },
};
