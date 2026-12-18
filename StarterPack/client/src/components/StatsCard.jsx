import React from 'react';

const StatsCard = ({ title, value, subtitle, icon: Icon, accent = 'rose' }) => {
  const accents = {
    rose: 'from-rose-600/20 to-rose-500/5 border-rose-500/30 text-rose-400',
    violet: 'from-violet-600/20 to-violet-500/5 border-violet-500/30 text-violet-400',
    emerald: 'from-emerald-600/20 to-emerald-500/5 border-emerald-500/30 text-emerald-400',
    amber: 'from-amber-600/20 to-amber-500/5 border-amber-500/30 text-amber-400',
    sky: 'from-sky-600/20 to-sky-500/5 border-sky-500/30 text-sky-400',
  };

  return (
    <div className="cinema-card rounded-2xl p-5 flex items-start justify-between gap-4 hover:border-white/20 transition-all">
      <div className="space-y-1.5">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{title}</p>
        <p className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">{value}</p>
        {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
      </div>
      {Icon && (
        <div
          className={`p-3 rounded-xl bg-gradient-to-br border shrink-0 ${
            accents[accent] || accents.rose
          }`}
        >
          <Icon size={22} />
        </div>
      )}
    </div>
  );
};

export default StatsCard;
