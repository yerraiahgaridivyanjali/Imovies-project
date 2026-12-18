import api from './api';

export const paymentService = {
  createOrder: async (bookingId) => {
    const res = await api.post('/payments/create-order', { bookingId });
    return res.data;
  },
  verifyPayment: async (payload) => {
    const res = await api.post('/payments/verify', payload);
    return res.data;
  },
  recordFailure: async (payload) => {
    const res = await api.post('/payments/failure', payload);
    return res.data;
  },
};
