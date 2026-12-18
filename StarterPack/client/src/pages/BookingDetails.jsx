import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, XCircle, CreditCard } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import TicketCard from '../components/TicketCard';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';
import Button from '../components/Button';
import { bookingService } from '../services/bookingService';
import { useAuth } from '../context/AuthContext';

const BookingDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { notify } = useAuth();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await bookingService.getBookingById(id);
        setBooking(res.data);
      } catch (err) {
        notify(err.response?.data?.message || 'Booking not found', 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, notify]);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      const res = await bookingService.cancelBooking(booking._id, 'Cancelled from booking details');
      notify(res.message || 'Booking cancelled', 'success');
      setBooking(res.data);
      // Reload populated booking
      const fresh = await bookingService.getBookingById(id);
      setBooking(fresh.data);
    } catch (err) {
      notify(err.response?.data?.message || 'Unable to cancel booking', 'error');
    } finally {
      setCancelling(false);
      setCancelOpen(false);
    }
  };

  const canCancel = () => {
    if (!booking) return false;
    if (booking.bookingStatus === 'cancelled' || booking.bookingStatus === 'expired') return false;
    if (booking.ticketVerified) return false;
    if (booking.bookingStatus === 'pending') return true;
    const showDt = new Date(`${booking.dateStr}T${booking.showTime}:00`).getTime();
    return (showDt - Date.now()) / (1000 * 60 * 60) >= 2;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#070a13] text-slate-100">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <Link
          to="/my-bookings"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-400 hover:underline"
        >
          <ArrowLeft size={14} />
          <span>Back to My Bookings</span>
        </Link>

        {loading ? (
          <div className="py-24 flex justify-center">
            <Loader size="lg" text="Loading booking details..." />
          </div>
        ) : !booking ? (
          <div className="text-center py-20 space-y-4">
            <h1 className="text-2xl font-bold">Booking not found</h1>
            <Button onClick={() => navigate('/my-bookings')}>Back to My Bookings</Button>
          </div>
        ) : (
          <>
            <TicketCard booking={booking} />

            {/* Payment Transaction Info */}
            {booking.payment && (
              <div className="cinema-card rounded-2xl p-6 space-y-3 text-sm">
                <h3 className="text-base font-bold text-white border-b border-white/10 pb-2">
                  Payment Transaction Details
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 block">Razorpay Order ID</span>
                    <span className="font-mono text-slate-200">{booking.payment.razorpayOrderId}</span>
                  </div>
                  {booking.payment.razorpayPaymentId && (
                    <div>
                      <span className="text-slate-400 block">Razorpay Payment ID</span>
                      <span className="font-mono text-slate-200">{booking.payment.razorpayPaymentId}</span>
                    </div>
                  )}
                  <div>
                    <span className="text-slate-400 block">Transaction Status</span>
                    <span className="font-semibold text-slate-200 uppercase">{booking.payment.status}</span>
                  </div>
                  {booking.payment.paidAt && (
                    <div>
                      <span className="text-slate-400 block">Paid At</span>
                      <span className="text-slate-200">{new Date(booking.payment.paidAt).toLocaleString()}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3">
              {booking.bookingStatus === 'pending' && (
                <Link to={`/checkout/${booking._id}`}>
                  <Button className="gap-2">
                    <CreditCard size={16} />
                    <span>Proceed to Payment</span>
                  </Button>
                </Link>
              )}

              {canCancel() && (
                <Button variant="danger" onClick={() => setCancelOpen(true)} className="gap-2">
                  <XCircle size={16} />
                  <span>Cancel Booking</span>
                </Button>
              )}
            </div>
          </>
        )}
      </main>

      <ConfirmDialog
        isOpen={cancelOpen}
        title="Confirm Booking Cancellation"
        message="Cancelled tickets cannot be restored and your reserved seats will be released."
        confirmText={cancelling ? 'Cancelling...' : 'Cancel Booking'}
        onConfirm={handleCancel}
        onCancel={() => setCancelOpen(false)}
      />

      <Footer />
    </div>
  );
};

export default BookingDetails;
