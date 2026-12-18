import React from 'react';
import { MapPin, Sparkles, Monitor } from 'lucide-react';
import ShowtimeSelector from './ShowtimeSelector';

const TheatreCard = ({ theatre, shows = [], onSelectShow, showMovieTitles = false }) => {
  return (
    <div className="cinema-card rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-white/10 pb-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="text-lg font-bold text-white">{theatre.name}</h3>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30">
              {theatre.city}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 flex items-center gap-1.5">
            <MapPin size={14} className="text-rose-400 shrink-0" />
            <span>{theatre.address}</span>
          </p>
        </div>

        {Array.isArray(theatre.amenities) && theatre.amenities.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {theatre.amenities.slice(0, 4).map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg bg-slate-800/90 text-slate-300 border border-white/5"
              >
                <Sparkles size={11} className="text-violet-400" />
                {item}
              </span>
            ))}
          </div>
        )}
      </div>

      {showMovieTitles ? (
        <div className="space-y-4">
          {Object.values(
            shows.reduce((acc, s) => {
              const mId = s.movie?._id || 'unknown';
              if (!acc[mId]) {
                acc[mId] = { movie: s.movie, shows: [] };
              }
              acc[mId].shows.push(s);
              return acc;
            }, {})
          ).map((group) => (
            <div key={group.movie?._id} className="space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-200">
                <Monitor size={15} className="text-rose-400" />
                <span>{group.movie?.title || 'Movie'}</span>
                <span className="text-xs font-normal text-slate-400">
                  ({(group.movie?.language || []).join(', ')})
                </span>
              </div>
              <ShowtimeSelector shows={group.shows} onSelectShow={onSelectShow} />
            </div>
          ))}
        </div>
      ) : (
        <ShowtimeSelector shows={shows} onSelectShow={onSelectShow} />
      )}
    </div>
  );
};

export default TheatreCard;
