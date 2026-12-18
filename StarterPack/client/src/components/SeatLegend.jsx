import React from 'react';

const SeatLegend = ({ pricing }) => {
  const legendItems = [
    {
      label: 'Available',
      boxClass: 'bg-slate-800/80 border-emerald-500/60 text-emerald-300',
    },
    {
      label: 'Selected',
      boxClass: 'bg-rose-600 border-rose-400 text-white shadow-sm shadow-rose-500/50',
    },
    {
      label: 'Booked / Reserved',
      boxClass: 'bg-slate-700/60 border-slate-600 text-slate-500 opacity-60',
    },
    {
      label: 'Unavailable',
      boxClass: 'bg-slate-950 border-slate-800 text-slate-700 opacity-40',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 py-3 px-4 rounded-xl bg-slate-900/60 border border-white/5">
        {legendItems.map((item) => (
          <div key={item.label} className="flex items-center gap-2 text-xs text-slate-300">
            <span className={`w-5 h-5 rounded-md border inline-block ${item.boxClass}`} />
            <span>{item.label}</span>
          </div>
        ))}
      </div>

      {pricing && (
        <div className="flex flex-wrap items-center justify-center gap-3 text-xs">
          <span className="px-3 py-1 rounded-full bg-sky-500/10 border border-sky-500/30 text-sky-300 font-semibold">
            Regular: ₹{pricing.regular}
          </span>
          <span className="px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/30 text-violet-300 font-semibold">
            Premium: ₹{pricing.premium}
          </span>
          <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 font-semibold">
            VIP Recliner: ₹{pricing.vip}
          </span>
        </div>
      )}
    </div>
  );
};

export default SeatLegend;
