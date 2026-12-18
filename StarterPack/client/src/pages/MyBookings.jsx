import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Ticket, Download, Eye, XCircle, Calendar, Clock, MapPin, CreditCard } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import { bookingService } from '../services/bookingService';
import { resolveAssetUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

const MyBookings = () => {
  const { notify } = useAuth();
  const [filter, setFilter] = useState('all');
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await bookingService.getMyBookings({ filter });
      setBookings(res.data || []);
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to load bookings', 'error');
    } finally {
      setLoading(false);
    }
  }, [filter, notify]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleDownload = async (booking) => {
    try {
      await bookingService.downloadTicket(booking._id, booking.bookingCode);
      notify('PDF ticket downloaded!', 'success');
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to download ticket', 'error');
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await bookingService.cancelBooking(cancelTarget._id, 'Cancelled by customer');
      notify(res.message || 'Booking cancelled', 'success');
      await loadBookings();
    } catch (err) {
      notify(err.response?.data?.message || 'Could not cancel booking', 'error');
    } finally {
      setCancelling(false);
      setCancelTarget(null);
    }
  };

  const canCancel = (booking) => {
    if (booking.bookingStatus === 'cancelled' || booking.bookingStatus === 'expired') return false;
    if (booking.ticketVerified) return false;
    if (booking.bookingStatus === 'pending') return true;
    const showDt = new Date(`${booking.dateStr}T${booking.showTime}:00`).getTime();
    return (showDt - Date.now()) / (1000 * 60 * 60) >= 2;
  };

  const tabs = [
    { key: 'all', label: 'All Bookings' },
    { key: 'upcoming', label: 'Upcoming' },
    { key: 'previous', label: 'Previous' },
    { key: 'cancelled', label: 'Cancelled' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#070a13] text-slate-100">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">My Bookings</h1>
            <p className="text-sm text-slate-400 mt-1">
              Manage your upcoming movie tickets, past bookings, PDF downloads, and cancellations.
            </p>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-slate-900 border border-slate-800 self-start overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                  filter === tab.key
                    ? 'bg-gradient-to-r from-rose-600 to-violet-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="py-24 flex justify-center">
            <Loader size="lg" text="Loading your bookings..." />
          </div>
        ) : bookings.length === 0 ? (
          <EmptyState
            icon={Ticket}
            title="No bookings found"
            description="You haven't booked any movie tickets in this category yet."
            actionText="Explore Now Showing"
            onAction={() => (window.location.href = '/movies')}
          />
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => {
              const isConfirmedPaid =
                booking.bookingStatus === 'confirmed' && booking.paymentStatus === 'paid';
              const isPending = booking.bookingStatus === 'pending';

              return (
                <div
                  key={booking._id}
                  className="cinema-card rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-5"
                >
                  <div className="flex items-start gap-4">
                    {booking.movie?.posterUrl && (
                      <img
                        src={resolveAssetUrl(booking.movie.posterUrl)}
                        alt={booking.movie.title}
                        className="w-20 h-28 object-cover rounded-xl border border-white/10 shrink-0"
                      />
                    )}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-rose-300 bg-rose-500/10 px-2.5 py-0.5 rounded-md border border-rose-500/25">
                          {booking.bookingCode}
                        </span>
                        <Badge
                          variant={
                            isConfirmedPaid
                              ? 'success'
                              : booking.bookingStatus === 'cancelled'
                              ? 'danger'
                              : 'warning'
                          }
                        >
                          {booking.bookingStatus.toUpperCase()}
                        </Badge>
                        <Badge variant={booking.paymentStatus === 'paid' ? 'info' : 'secondary'}>
                          {booking.paymentStatus.toUpperCase()}
                        </Badge>
                        {booking.ticketVerified && <Badge variant="primary">USED</Badge>}
                      </div>

                      <h3 className="text-lg font-extrabold text-white">
                        {booking.movie?.title || 'Movie'}
                      </h3>

                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300">
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={13} className="text-rose-400" />
                          {booking.theatre?.name} ({booking.screen?.name})
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar size={13} className="text-rose-400" />
                          {booking.dateStr}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock size={13} className="text-rose-400" />
                          {booking.showTime}
                        </span>
                      </div>

                      <p className="text-xs text-slate-400">
                        Seats:{' '}
                        <span className="text-slate-200 font-semibold">
                          {(booking.seatNumbers || []).join(', ')}
                        </span>{' '}
                        • Total:{' '}
                        <span className="text-emerald-400 font-bold">
                          ₹{Number(booking.totalAmount || 0).toFixed(2)}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap md:flex-col items-stretch sm:items-center md:items-end gap-2 shrink-0">
                    {isPending && (
                      <Link to={`/checkout/${booking._id}`}>
                        <Button size="sm" className="gap-1.5 w-full md:w-auto">
                          <CreditCard size={14} />
                          <span>Complete Payment</span>
                        </Button>
                      </Link>
                    )}

                    {isConfirmedPaid && (
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => handleDownload(booking)}
                        className="gap-1.5"
                      >
                        <Download size={14} />
                        <span>Download PDF</span>
                      </Button>
                    )}

                    <Link to={`/bookings/${booking._id}`}>
                      <Button size="sm" variant="outline" className="gap-1.5 w-full md:w-auto">
                        <Eye size={14} />
                        <span>View Ticket</span>
                      </Button>
                    </Link>

                    {canCancel(booking) && (
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => setCancelTarget(booking)}
                        className="gap-1.5"
                      >
                        <XCircle size={14} />
                        <span>Cancel</span>
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        title="Cancel Booking?"
        message={`Are you sure you want to cancel booking ${cancelTarget?.bookingCode}? Seats will be released immediately${
          cancelTarget?.paymentStatus === 'paid' ? ' and your refund will be marked for processing' : ''
        }.`}
        confirmText={cancelling ? 'Cancelling...' : 'Confirm Cancellation'}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />

      <Footer />
    </div>
  );
};

export default MyBookings;
