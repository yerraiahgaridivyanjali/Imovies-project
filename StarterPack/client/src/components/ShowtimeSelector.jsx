import React from 'react';
import { Clock, Users } from 'lucide-react';

const ShowtimeSelector = ({ shows = [], onSelectShow }) => {
  if (!shows || shows.length === 0) {
    return (
      <p className="text-xs text-slate-500 italic">No showtimes available for this date.</p>
    );
  }

  return (
    <div className="flex flex-wrap gap-3">
      {shows.map((show) => {
        const isSoldOut = show.availableSeats <= 0;
        const isFillingFast = !isSoldOut && show.availableSeats <= Math.max(10, Math.round(show.totalSeats * 0.25));
        const minPrice = Math.min(
          show.pricing?.regular ?? 0,
          show.pricing?.premium ?? 0,
          show.pricing?.vip ?? 0
        );

        const statusRing = isSoldOut
          ? 'border-slate-800 bg-slate-900/40 text-slate-600 cursor-not-allowed'
          : isFillingFast
          ? 'border-amber-500/40 bg-amber-500/5 hover:bg-amber-500/15 hover:border-amber-400 text-amber-200'
          : 'border-emerald-500/35 bg-emerald-500/5 hover:bg-rose-600/15 hover:border-rose-500 text-emerald-200';

        return (
          <button
            key={show._id}
            type="button"
            disabled={isSoldOut}
            onClick={() => onSelectShow(show)}
            className={`group px-4 py-2.5 rounded-xl border transition-all text-left min-w-[130px] ${statusRing}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold tracking-wide text-white flex items-center gap-1.5">
                <Clock size={13} className="text-rose-400" />
                {show.startTime}
              </span>
              <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                {show.screen?.screenType || '2D'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 mt-1.5 text-[11px]">
              <span className="text-slate-400">₹{minPrice}+</span>
              <span
                className={`inline-flex items-center gap-1 font-medium ${
                  isSoldOut ? 'text-red-400' : isFillingFast ? 'text-amber-400' : 'text-emerald-400'
                }`}
              >
                <Users size={11} />
                {isSoldOut ? 'Sold Out' : `${show.availableSeats} left`}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
};

export default ShowtimeSelector;
