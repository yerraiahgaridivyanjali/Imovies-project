import api from './api';

export const bookingService = {
  createBooking: async (payload) => {
    const res = await api.post('/bookings', payload);
    return res.data;
  },
  getMyBookings: async (params = {}) => {
    const res = await api.get('/bookings/my', { params });
    return res.data;
  },
  getBookingById: async (id) => {
    const res = await api.get(`/bookings/${id}`);
    return res.data;
  },
  getAllBookings: async (params = {}) => {
    const res = await api.get('/bookings', { params });
    return res.data;
  },
  cancelBooking: async (id, reason = '') => {
    const res = await api.patch(`/bookings/${id}/cancel`, { reason });
    return res.data;
  },
  downloadTicket: async (bookingId, bookingCode = 'ticket') => {
    const res = await api.get(`/tickets/${bookingId}/download`, {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `IMOVIES-Ticket-${bookingCode}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
  verifyTicket: async (payload) => {
    const res = await api.post('/tickets/verify', payload);
    return res.data;
  },
  getVerificationLogs: async () => {
    const res = await api.get('/tickets/verifications');
    return res.data;
  },
};
