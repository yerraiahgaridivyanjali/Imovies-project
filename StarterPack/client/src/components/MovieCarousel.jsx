import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Play, Ticket, Star, Clock, Sparkles } from 'lucide-react';
import { resolveAssetUrl } from '../services/api';
import Button from './Button';

const MovieCarousel = ({ movies = [], onWatchTrailer }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (movies.length <= 1 || paused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % movies.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [movies.length, paused]);

  useEffect(() => {
    if (activeIndex >= movies.length) {
      setActiveIndex(0);
    }
  }, [movies.length, activeIndex]);

  if (!movies || movies.length === 0) return null;

  const current = movies[activeIndex] || movies[0];
  const bannerSrc = resolveAssetUrl(current.bannerUrl || current.posterUrl);

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + movies.length) % movies.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % movies.length);
  };

  return (
    <section
      className="relative w-full h-[460px] sm:h-[520px] lg:h-[560px] overflow-hidden rounded-3xl border border-white/10 shadow-2xl"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Background Banner Image */}
      <div
        className="absolute inset-0 bg-cover bg-center transition-all duration-700 scale-105"
        style={{
          backgroundImage: bannerSrc
            ? `url("${bannerSrc}")`
            : 'linear-gradient(135deg, #0f172a 0%, #3b0764 50%, #881337 100%)',
        }}
      />

      {/* Cinematic Gradient Overlays */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#070a13] via-[#070a13]/85 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#070a13] via-transparent to-[#070a13]/40" />

      {/* Hero Content */}
      <div className="relative h-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-14 flex flex-col justify-end pb-14 sm:justify-center sm:pb-0">
        <div className="max-w-2xl space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-600/20 border border-rose-500/40 text-rose-300 text-xs font-bold uppercase tracking-widest backdrop-blur-md">
            <Sparkles size={13} />
            <span>Featured Blockbuster</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-[1.08]">
            {current.title}
          </h1>

          <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-200">
            {Number(current.rating) > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold">
                <Star size={14} className="fill-amber-400" />
                {Number(current.rating).toFixed(1)} / 10
              </span>
            )}
            <span className="px-2.5 py-1 rounded-lg bg-white/10 font-semibold">
              {current.certificate || 'UA'}
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <Clock size={14} className="text-rose-400" />
              {current.duration} mins
            </span>
            <span className="text-slate-300">
              {(current.genre || []).slice(0, 3).join(' • ')}
            </span>
          </div>

          <p className="text-sm sm:text-base text-slate-300 line-clamp-2 sm:line-clamp-3 leading-relaxed">
            {current.description}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link to={`/movies/${current._id}/theatres`}>
              <Button size="lg" className="gap-2">
                <Ticket size={18} />
                <span>Book Tickets</span>
              </Button>
            </Link>

            <Link to={`/movies/${current._id}`}>
              <Button variant="outline" size="lg" className="bg-black/40 backdrop-blur-md">
                View Movie Details
              </Button>
            </Link>

            {current.trailerUrl && onWatchTrailer && (
              <Button
                variant="secondary"
                size="lg"
                onClick={() => onWatchTrailer(current)}
                className="gap-2 bg-white/10 hover:bg-white/20 border-white/20"
              >
                <Play size={16} className="fill-white" />
                <span>Trailer</span>
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Carousel Controls */}
      {movies.length > 1 && (
        <>
          <button
            onClick={handlePrev}
            aria-label="Previous featured movie"
            className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-black/50 hover:bg-rose-600 border border-white/15 items-center justify-center text-white transition-colors"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            onClick={handleNext}
            aria-label="Next featured movie"
            className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-black/50 hover:bg-rose-600 border border-white/15 items-center justify-center text-white transition-colors"
          >
            <ChevronRight size={20} />
          </button>

          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-2">
            {movies.map((m, idx) => (
              <button
                key={m._id}
                onClick={() => setActiveIndex(idx)}
                aria-label={`Slide ${idx + 1}`}
                className={`h-2 rounded-full transition-all ${
                  idx === activeIndex ? 'w-8 bg-rose-500' : 'w-2 bg-white/40 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
};

export default MovieCarousel;
