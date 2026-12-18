import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Clock, MapPin, Calendar, Ticket, AlertTriangle, XCircle } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import PaymentButton from '../components/PaymentButton';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';
import Button from '../components/Button';
import Badge from '../components/Badge';
import { bookingService } from '../services/bookingService';
import { resolveAssetUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

const Checkout = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { notify } = useAuth();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    const loadBooking = async () => {
      setLoading(true);
      try {
        const res = await bookingService.getBookingById(bookingId);
        const data = res.data;
        if (data.paymentStatus === 'paid' && data.bookingStatus === 'confirmed') {
          navigate(`/payment-success/${data._id}`, { replace: true });
          return;
        }
        setBooking(data);
        if (data.lockExpiresAt) {
          const diff = Math.max(
            0,
            Math.floor((new Date(data.lockExpiresAt).getTime() - Date.now()) / 1000)
          );
          setSecondsLeft(diff);
        }
      } catch (err) {
        notify(err.response?.data?.message || 'Booking not found', 'error');
      } finally {
        setLoading(false);
      }
    };
    loadBooking();
  }, [bookingId, navigate, notify]);

  useEffect(() => {
    if (secondsLeft === null || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const handleCancelReservation = async () => {
    setCancelling(true);
    try {
      await bookingService.cancelBooking(booking._id, 'Customer cancelled checkout reservation');
      notify('Reservation cancelled and seats released.', 'info');
      const showId = booking.show?._id || booking.show;
      navigate(showId ? `/shows/${showId}/seats` : '/movies');
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to cancel reservation', 'error');
    } finally {
      setCancelling(false);
      setCancelOpen(false);
    }
  };

  const formatTimer = (secs) => {
    const m = String(Math.floor(secs / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const isExpired =
    booking?.bookingStatus === 'expired' ||
    booking?.bookingStatus === 'cancelled' ||
    secondsLeft === 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#070a13] text-slate-100">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {loading ? (
          <div className="py-24 flex justify-center">
            <Loader size="lg" text="Loading checkout details..." />
          </div>
        ) : !booking ? (
          <div className="text-center py-20 space-y-4">
            <h1 className="text-2xl font-bold">Booking Not Found</h1>
            <Link to="/movies">
              <Button>Back to Movies</Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                  Complete Your Booking
                </h1>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Booking Reference: <span className="font-mono text-slate-200">{booking.bookingCode}</span>
                </p>
              </div>

              {secondsLeft !== null && booking.bookingStatus === 'pending' && (
                <div
                  className={`px-4 py-2 rounded-xl border text-sm font-bold flex items-center gap-2 ${
                    secondsLeft <= 60
                      ? 'bg-red-500/15 border-red-500/40 text-red-300'
                      : 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                  }`}
                >
                  <Clock size={16} />
                  <span>
                    {secondsLeft > 0 ? `Seats held for ${formatTimer(secondsLeft)}` : 'Reservation Expired'}
                  </span>
                </div>
              )}
            </div>

            {isExpired && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 text-red-300 text-sm">
                  <AlertTriangle size={20} className="shrink-0" />
                  <span>
                    This seat reservation is no longer active ({booking.bookingStatus}). Please select seats again.
                  </span>
                </div>
                <Link to={`/shows/${booking.show?._id || booking.show}/seats`}>
                  <Button size="sm">Select Seats Again</Button>
                </Link>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              {/* Booking Summary Details */}
              <div className="md:col-span-7 cinema-card rounded-2xl p-6 space-y-5">
                <div className="flex items-start gap-4 border-b border-white/10 pb-5">
                  {booking.movie?.posterUrl && (
                    <img
                      src={resolveAssetUrl(booking.movie.posterUrl)}
                      alt={booking.movie.title}
                      className="w-20 h-28 object-cover rounded-xl border border-white/10"
                    />
                  )}
                  <div className="space-y-1.5">
                    <Badge variant="primary">{booking.movie?.certificate || 'UA'}</Badge>
                    <h2 className="text-xl font-extrabold text-white">{booking.movie?.title}</h2>
                    <p className="text-xs text-slate-400">
                      {(booking.movie?.language || []).join(', ')} • {booking.movie?.duration} mins
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div className="bg-slate-900/60 p-3.5 rounded-xl border border-white/5 space-y-1">
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <MapPin size={13} className="text-rose-400" /> Theatre
                    </span>
                    <p className="font-bold text-white">{booking.theatre?.name}</p>
                    <p className="text-xs text-slate-400">
                      {booking.screen?.name} ({booking.screen?.screenType})
                    </p>
                  </div>

                  <div className="bg-slate-900/60 p-3.5 rounded-xl border border-white/5 space-y-1">
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <Calendar size={13} className="text-rose-400" /> Schedule
                    </span>
                    <p className="font-bold text-white">{booking.dateStr}</p>
                    <p className="text-xs text-slate-300">Showtime: {booking.showTime}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Ticket size={14} className="text-rose-400" />
                    Selected Seats ({booking.totalSeats})
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {(booking.seats || []).map((s) => (
                      <span
                        key={s.seatNumber}
                        className="px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs font-bold text-rose-200"
                      >
                        {s.seatNumber} ({s.category.toUpperCase()}) • ₹{s.price}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Payment Box */}
              <div className="md:col-span-5 cinema-card rounded-2xl p-6 space-y-5">
                <h3 className="text-lg font-bold text-white border-b border-white/10 pb-3">
                  Order Summary
                </h3>

                <div className="space-y-2.5 text-sm">
                  <div className="flex justify-between text-slate-300">
                    <span>Ticket Subtotal ({booking.totalSeats} seats)</span>
                    <span>₹{Number(booking.ticketSubtotal).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Convenience Fee (5%)</span>
                    <span>₹{Number(booking.convenienceFee || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-extrabold text-white pt-3 border-t border-white/10">
                    <span>Total Amount</span>
                    <span className="text-rose-400">₹{Number(booking.totalAmount).toFixed(2)}</span>
                  </div>
                </div>

                {!isExpired && (
                  <>
                    <PaymentButton
                      booking={booking}
                      onSuccess={(verifiedBooking) =>
                        navigate(`/payment-success/${verifiedBooking._id}`, { replace: true })
                      }
                    />

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setCancelOpen(true)}
                      disabled={cancelling}
                      className="w-full text-slate-400 hover:text-red-400 gap-1.5"
                    >
                      <XCircle size={14} />
                      <span>Cancel Reservation & Change Seats</span>
                    </Button>
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </main>

      <ConfirmDialog
        isOpen={cancelOpen}
        title="Release Reserved Seats?"
        message="This will cancel your temporary reservation and make these seats available to other customers."
        confirmText={cancelling ? 'Cancelling...' : 'Yes, Release Seats'}
        onConfirm={handleCancelReservation}
        onCancel={() => setCancelOpen(false)}
      />

      <Footer />
    </div>
  );
};

export default Checkout;
