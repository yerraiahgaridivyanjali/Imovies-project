import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle2, Ticket, Film } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import TicketCard from '../components/TicketCard';
import Loader from '../components/Loader';
import Button from '../components/Button';
import { bookingService } from '../services/bookingService';
import { useAuth } from '../context/AuthContext';

const PaymentSuccess = () => {
  const { bookingId } = useParams();
  const { notify } = useAuth();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBooking = async () => {
      setLoading(true);
      try {
        const res = await bookingService.getBookingById(bookingId);
        setBooking(res.data);
      } catch (err) {
        notify(err.response?.data?.message || 'Unable to load confirmed booking', 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchBooking();
  }, [bookingId, notify]);

  return (
    <div className="min-h-screen flex flex-col bg-[#070a13] text-slate-100">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {loading ? (
          <div className="py-24 flex justify-center">
            <Loader size="lg" text="Generating your digital e-ticket..." />
          </div>
        ) : !booking ? (
          <div className="text-center py-20 space-y-4">
            <h1 className="text-2xl font-bold">Booking not found</h1>
            <Link to="/my-bookings">
              <Button>View My Bookings</Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="glass rounded-3xl p-6 sm:p-8 border border-emerald-500/30 bg-emerald-950/20 text-center space-y-3">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mx-auto text-emerald-400">
                <CheckCircle2 size={34} />
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                Booking Confirmed!
              </h1>
              <p className="text-sm text-slate-300 max-w-lg mx-auto">
                Your payment has been verified on the server. Download your PDF ticket or scan the QR code below at the theatre entrance.
              </p>
            </div>

            <TicketCard booking={booking} />

            <div className="flex flex-wrap items-center justify-center gap-4">
              <Link to="/my-bookings">
                <Button variant="secondary" className="gap-2">
                  <Ticket size={16} />
                  <span>Go to My Bookings</span>
                </Button>
              </Link>
              <Link to="/movies">
                <Button variant="outline" className="gap-2">
                  <Film size={16} />
                  <span>Browse More Movies</span>
                </Button>
              </Link>
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default PaymentSuccess;
