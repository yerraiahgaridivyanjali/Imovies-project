import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, RefreshCw, MapPin, Calendar, Clock } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import SeatLayout from '../components/SeatLayout';
import SeatLegend from '../components/SeatLegend';
import BookingSummary from '../components/BookingSummary';
import Loader from '../components/Loader';
import Button from '../components/Button';
import { showService } from '../services/showService';
import { bookingService } from '../services/bookingService';
import { useAuth } from '../context/AuthContext';

const SeatSelection = () => {
  const { showId } = useParams();
  const navigate = useNavigate();
  const { user, notify } = useAuth();

  const [show, setShow] = useState(null);
  const [seats, setSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadShowSeats = useCallback(async () => {
    setLoading(true);
    try {
      const res = await showService.getShowById(showId);
      setShow(res.data.show);
      setSeats(res.data.seats || []);
      // Drop any selected seats that became unavailable
      setSelectedSeats((prev) =>
        prev.filter((sel) => {
          const fresh = (res.data.seats || []).find((s) => s.seatNumber === sel.seatNumber);
          return fresh && fresh.status === 'available';
        })
      );
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to load seat layout', 'error');
    } finally {
      setLoading(false);
    }
  }, [showId, notify]);

  useEffect(() => {
    loadShowSeats();
  }, [loadShowSeats]);

  const handleToggleSeat = (seat) => {
    if (seat.status !== 'available') return;

    setSelectedSeats((prev) => {
      const exists = prev.some((s) => s.seatNumber === seat.seatNumber);
      if (exists) {
        return prev.filter((s) => s.seatNumber !== seat.seatNumber);
      }
      if (prev.length >= 10) {
        notify('You can select up to 10 seats per booking', 'error');
        return prev;
      }
      return [...prev, seat];
    });
  };

  const handleProceed = async () => {
    if (selectedSeats.length === 0) {
      notify('Please select at least one seat', 'error');
      return;
    }

    if (!user) {
      notify('Please sign in to reserve seats and complete your booking', 'info');
      navigate('/login', { state: { from: { pathname: `/shows/${showId}/seats` } } });
      return;
    }

    setSubmitting(true);
    try {
      const res = await bookingService.createBooking({
        showId,
        seatNumbers: selectedSeats.map((s) => s.seatNumber),
      });
      notify('Seats reserved for 10 minutes! Complete payment to confirm.', 'success');
      navigate(`/checkout/${res.data._id}`);
    } catch (err) {
      notify(err.response?.data?.message || 'Could not reserve selected seats', 'error');
      await loadShowSeats();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#070a13] text-slate-100">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {loading ? (
          <div className="py-24 flex justify-center">
            <Loader size="lg" text="Loading live theatre seat layout..." />
          </div>
        ) : !show ? (
          <div className="text-center py-20 space-y-4">
            <p className="text-lg font-bold">Show not found</p>
            <Link to="/movies">
              <Button>Browse Movies</Button>
            </Link>
          </div>
        ) : (
          <>
            {/* Top Bar */}
            <div className="glass rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-white/10">
              <div className="space-y-1">
                <Link
                  to={`/movies/${show.movie?._id}/theatres`}
                  className="text-xs font-semibold text-rose-400 hover:underline inline-flex items-center gap-1"
                >
                  <ArrowLeft size={13} /> Change Showtime
                </Link>
                <h1 className="text-xl sm:text-2xl font-extrabold text-white">
                  {show.movie?.title}
                </h1>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={13} className="text-rose-400" />
                    {show.theatre?.name} ({show.screen?.name} • {show.screen?.screenType})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar size={13} className="text-rose-400" />
                    {show.dateStr}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock size={13} className="text-rose-400" />
                    {show.startTime}
                  </span>
                </div>
              </div>

              <Button variant="outline" size="sm" onClick={loadShowSeats} className="gap-1.5 self-start sm:self-center">
                <RefreshCw size={14} />
                <span>Refresh Seats</span>
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Seat Map Panel */}
              <div className="lg:col-span-8 cinema-card rounded-2xl p-5 sm:p-6 space-y-6">
                <SeatLegend pricing={show.pricing} />
                <SeatLayout
                  seats={seats}
                  selectedSeatNumbers={selectedSeats.map((s) => s.seatNumber)}
                  onToggleSeat={handleToggleSeat}
                  pricing={show.pricing}
                />
              </div>

              {/* Sticky Summary Panel */}
              <div className="lg:col-span-4">
                <BookingSummary
                  show={show}
                  selectedSeats={selectedSeats}
                  onProceed={handleProceed}
                  loading={submitting}
                  actionLabel="Proceed to Checkout"
                />
              </div>
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default SeatSelection;
