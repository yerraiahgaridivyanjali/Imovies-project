import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Clock, Calendar, Ticket, Film } from 'lucide-react';
import { resolveAssetUrl } from '../services/api';
import Badge from './Badge';
import Button from './Button';

const MovieCard = ({ movie }) => {
  const [imgError, setImgError] = useState(false);

  const posterSrc = resolveAssetUrl(movie.posterUrl);
  const genres = Array.isArray(movie.genre) ? movie.genre.slice(0, 2) : [];
  const languages = Array.isArray(movie.language) ? movie.language.join(', ') : '';

  return (
    <div className="group cinema-card rounded-2xl overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1.5 hover:border-rose-500/40 hover:shadow-2xl hover:shadow-rose-950/30">
      <Link to={`/movies/${movie._id}`} className="relative aspect-[2/3] w-full overflow-hidden bg-slate-900">
        {!imgError && posterSrc ? (
          <img
            src={posterSrc}
            alt={movie.title}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-[#141b33] to-rose-950/50 p-4 text-center">
            <Film size={40} className="text-rose-400/70 mb-2" />
            <span className="text-sm font-bold text-slate-200 line-clamp-2">{movie.title}</span>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#070a13] via-transparent to-black/30 opacity-85" />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <Badge variant={movie.status === 'upcoming' ? 'warning' : 'primary'} className="backdrop-blur-md">
            {movie.status === 'upcoming' ? 'Upcoming' : movie.certificate || 'UA'}
          </Badge>
          {Number(movie.rating) > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-black/75 backdrop-blur-md text-amber-400 border border-amber-500/30">
              <Star size={12} className="fill-amber-400" />
              {Number(movie.rating).toFixed(1)}
            </span>
          )}
        </div>

        {/* Bottom Info Overlay */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-slate-300">
          <span className="inline-flex items-center gap-1 bg-black/60 backdrop-blur-sm px-2 py-0.5 rounded-md">
            <Clock size={12} className="text-rose-400" />
            {movie.duration}m
          </span>
          {movie.status === 'upcoming' && movie.releaseDate && (
            <span className="inline-flex items-center gap-1 bg-black/60 backdrop-blur-sm px-2 py-0.5 rounded-md text-amber-300">
              <Calendar size={12} />
              {new Date(movie.releaseDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </span>
          )}
        </div>
      </Link>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <Link to={`/movies/${movie._id}`}>
            <h3 className="text-base font-bold text-white group-hover:text-rose-400 transition-colors line-clamp-1">
              {movie.title}
            </h3>
          </Link>
          <p className="text-xs text-slate-400 mt-1 line-clamp-1">{languages}</p>
          <div className="flex flex-wrap gap-1.5 mt-2.5">
            {genres.map((g) => (
              <span
                key={g}
                className="text-[11px] px-2 py-0.5 rounded-md bg-slate-800/90 text-slate-300 border border-white/5"
              >
                {g}
              </span>
            ))}
          </div>
        </div>

        <Link
          to={movie.status === 'upcoming' ? `/movies/${movie._id}` : `/movies/${movie._id}/theatres`}
          className="block"
        >
          <Button
            variant={movie.status === 'upcoming' ? 'outline' : 'primary'}
            size="sm"
            className="w-full gap-1.5"
          >
            <Ticket size={14} />
            <span>{movie.status === 'upcoming' ? 'View Details' : 'Book Tickets'}</span>
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default MovieCard;
