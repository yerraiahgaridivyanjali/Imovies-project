import React from 'react';
import { Calendar, Clock, MapPin, Ticket, ArrowRight } from 'lucide-react';
import { resolveAssetUrl } from '../services/api';
import Button from './Button';

const CONVENIENCE_FEE_RATE = 0.05;

const BookingSummary = ({
  show,
  selectedSeats = [],
  onProceed,
  loading = false,
  actionLabel = 'Proceed to Checkout',
}) => {
  const subtotal = selectedSeats.reduce((sum, seat) => sum + (seat.price || 0), 0);
  const convenienceFee = Math.round(subtotal * CONVENIENCE_FEE_RATE);
  const totalAmount = subtotal + convenienceFee;

  const formattedDate = show?.dateStr
    ? new Date(`${show.dateStr}T00:00:00`).toLocaleDateString('en-IN', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '';

  return (
    <div className="cinema-card rounded-2xl p-6 space-y-5 sticky top-24">
      <div className="flex items-start gap-4 border-b border-white/10 pb-4">
        {show?.movie?.posterUrl && (
          <img
            src={resolveAssetUrl(show.movie.posterUrl)}
            alt={show.movie.title}
            className="w-16 h-24 object-cover rounded-xl border border-white/10 shrink-0"
          />
        )}
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-white leading-tight">
            {show?.movie?.title || 'Movie'}
          </h3>
          <p className="text-xs text-slate-400">
            {show?.movie?.certificate || 'UA'} • {(show?.movie?.language || []).join(', ')}
          </p>
          <p className="text-xs text-rose-400 font-semibold flex items-center gap-1 pt-1">
            <MapPin size={12} />
            {show?.theatre?.name} ({show?.screen?.name})
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs bg-slate-900/60 rounded-xl p-3 border border-white/5">
        <div>
          <span className="text-slate-400 block">Date</span>
          <span className="text-slate-100 font-semibold flex items-center gap-1 mt-0.5">
            <Calendar size={12} className="text-rose-400" />
            {formattedDate || '-'}
          </span>
        </div>
        <div>
          <span className="text-slate-400 block">Showtime</span>
          <span className="text-slate-100 font-semibold flex items-center gap-1 mt-0.5">
            <Clock size={12} className="text-rose-400" />
            {show?.startTime || '-'}
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
          <span>Selected Seats ({selectedSeats.length})</span>
          <span className="text-slate-300">Max 10</span>
        </div>

        {selectedSeats.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {selectedSeats.map((s) => (
              <span
                key={s.seatNumber}
                className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30"
              >
                {s.seatNumber} · ₹{s.price}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500 italic py-2">
            Click available seats on the seating map to select them.
          </p>
        )}
      </div>

      <div className="border-t border-white/10 pt-4 space-y-2 text-sm">
        <div className="flex justify-between text-slate-300">
          <span>Tickets ({selectedSeats.length})</span>
          <span>₹{subtotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-slate-400 text-xs">
          <span>Convenience Fee (5%)</span>
          <span>₹{convenienceFee.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-base font-extrabold text-white pt-2 border-t border-white/10">
          <span>Total Payable</span>
          <span className="text-rose-400">₹{totalAmount.toFixed(2)}</span>
        </div>
      </div>

      {onProceed && (
        <Button
          onClick={onProceed}
          disabled={selectedSeats.length === 0 || loading}
          size="lg"
          className="w-full gap-2"
        >
          <Ticket size={17} />
          <span>{loading ? 'Reserving Seats...' : actionLabel}</span>
          {!loading && <ArrowRight size={16} />}
        </Button>
      )}
    </div>
  );
};

export default BookingSummary;
