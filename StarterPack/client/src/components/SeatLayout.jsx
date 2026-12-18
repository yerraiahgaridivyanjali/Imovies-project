import React from 'react';

const CATEGORY_ORDER = ['regular', 'premium', 'vip'];

const CATEGORY_META = {
  regular: {
    label: 'Regular Seats',
    badgeClass: 'text-sky-300 border-sky-500/30 bg-sky-500/10',
    availClass: 'bg-slate-800/80 border-sky-500/40 text-slate-200 hover:bg-sky-500/20 hover:border-sky-400',
  },
  premium: {
    label: 'Premium Seats',
    badgeClass: 'text-violet-300 border-violet-500/30 bg-violet-500/10',
    availClass: 'bg-slate-800/80 border-violet-500/40 text-slate-200 hover:bg-violet-500/20 hover:border-violet-400',
  },
  vip: {
    label: 'VIP Recliners',
    badgeClass: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
    availClass: 'bg-slate-800/80 border-amber-500/45 text-amber-200 hover:bg-amber-500/20 hover:border-amber-400',
  },
};

const SeatLayout = ({ seats = [], selectedSeatNumbers = [], onToggleSeat, pricing = {} }) => {
  if (!seats || seats.length === 0) {
    return (
      <div className="text-center py-10 text-slate-400 text-sm">
        No seat map available for this show.
      </div>
    );
  }

  const selectedSet = new Set(selectedSeatNumbers);

  // Group seats by category -> row
  const maxCols = seats.reduce((max, s) => Math.max(max, s.column || 0), 0);
  const aisleAfterCol = Math.floor(maxCols / 2);

  const groupedByCategory = CATEGORY_ORDER.map((cat) => {
    const catSeats = seats.filter((s) => s.category === cat);
    if (catSeats.length === 0) return null;

    const rowsMap = catSeats.reduce((acc, seat) => {
      if (!acc[seat.row]) acc[seat.row] = [];
      acc[seat.row].push(seat);
      return acc;
    }, {});

    const sortedRows = Object.keys(rowsMap)
      .sort()
      .map((rowKey) => ({
        row: rowKey,
        seats: rowsMap[rowKey].sort((a, b) => a.column - b.column),
      }));

    return {
      category: cat,
      price: pricing[cat] ?? catSeats[0]?.price ?? 0,
      rows: sortedRows,
    };
  }).filter(Boolean);

  return (
    <div className="space-y-6">
      {/* Curved Cinema Screen */}
      <div className="flex flex-col items-center pt-2 pb-4">
        <div className="w-full max-w-xl h-3 rounded-t-full bg-gradient-to-r from-transparent via-rose-500 to-transparent shadow-[0_8px_25px_rgba(225,29,72,0.45)]" />
        <span className="text-[11px] uppercase tracking-[0.35em] text-slate-400 font-semibold mt-2">
          All Eyes This Way • Screen
        </span>
      </div>

      {/* Seat Tiers */}
      <div className="overflow-x-auto pb-3">
        <div className="min-w-max mx-auto space-y-6 px-2">
          {groupedByCategory.map((group) => {
            const meta = CATEGORY_META[group.category];
            return (
              <div key={group.category} className="space-y-2.5">
                <div className="flex items-center justify-center gap-3">
                  <div className="h-px flex-1 bg-white/10" />
                  <span
                    className={`text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full border ${meta.badgeClass}`}
                  >
                    {meta.label} — ₹{group.price}
                  </span>
                  <div className="h-px flex-1 bg-white/10" />
                </div>

                <div className="space-y-2 flex flex-col items-center">
                  {group.rows.map((rowObj) => (
                    <div key={rowObj.row} className="flex items-center gap-2">
                      <span className="w-6 text-xs font-bold text-slate-500 text-right pr-1 select-none">
                        {rowObj.row}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {rowObj.seats.map((seat) => {
                          const isSelected = selectedSet.has(seat.seatNumber);
                          const isBookedOrLocked =
                            seat.status === 'booked' || seat.status === 'locked';
                          const isUnavailable = seat.status === 'unavailable';
                          const isDisabled = isBookedOrLocked || isUnavailable;

                          let btnClass = meta.availClass;
                          if (isSelected) {
                            btnClass =
                              'bg-rose-600 border-rose-400 text-white shadow-md shadow-rose-600/40 scale-105';
                          } else if (isBookedOrLocked) {
                            btnClass =
                              'bg-slate-700/50 border-slate-700 text-slate-500 cursor-not-allowed opacity-55';
                          } else if (isUnavailable) {
                            btnClass =
                              'bg-slate-950 border-slate-900 text-slate-700 cursor-not-allowed opacity-35';
                          }

                          return (
                            <React.Fragment key={seat.seatNumber}>
                              <button
                                type="button"
                                disabled={isDisabled}
                                onClick={() => onToggleSeat(seat)}
                                title={`${seat.seatNumber} (${seat.category.toUpperCase()}) - ₹${seat.price} [${seat.status}]`}
                                aria-label={`Seat ${seat.seatNumber}, ${seat.category}, ${seat.status}`}
                                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg border text-[11px] font-bold transition-all duration-150 flex items-center justify-center ${btnClass}`}
                              >
                                {seat.column}
                              </button>
                              {aisleAfterCol > 0 && seat.column === aisleAfterCol && (
                                <div className="w-4 sm:w-6" aria-hidden="true" />
                              )}
                            </React.Fragment>
                          );
                        })}
                      </div>

                      <span className="w-6 text-xs font-bold text-slate-500 text-left pl-1 select-none">
                        {rowObj.row}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SeatLayout;
