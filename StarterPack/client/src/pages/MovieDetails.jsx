import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Star,
  Clock,
  Calendar,
  Play,
  Ticket,
  User,
  Languages,
  ArrowLeft,
  Film,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import TheatreCard from '../components/TheatreCard';
import Loader from '../components/Loader';
import Modal from '../components/Modal';
import Button from '../components/Button';
import Badge from '../components/Badge';
import { movieService } from '../services/movieService';
import { showService } from '../services/showService';
import { resolveAssetUrl, getYoutubeEmbedUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

const MovieDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { selectedCity } = useAuth();

  const [movie, setMovie] = useState(null);
  const [shows, setShows] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [availableDates, setAvailableDates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [trailerOpen, setTrailerOpen] = useState(false);

  useEffect(() => {
    const fetchDetails = async () => {
      setLoading(true);
      try {
        const [movieRes, showsRes] = await Promise.all([
          movieService.getMovieById(id),
          showService.getShows({
            movieId: id,
            city: selectedCity !== 'All Cities' ? selectedCity : undefined,
            upcomingOnly: 'true',
            limit: 100,
          }),
        ]);

        setMovie(movieRes.data);
        const showList = showsRes.data || [];
        setShows(showList);

        const uniqueDates = [...new Set(showList.map((s) => s.dateStr))].sort();
        setAvailableDates(uniqueDates);
        setSelectedDate((prev) => (uniqueDates.includes(prev) ? prev : uniqueDates[0] || ''));
      } catch (err) {
        console.error('Failed to load movie details:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [id, selectedCity]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#070a13]">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <Loader size="lg" text="Loading movie details..." />
        </div>
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="min-h-screen flex flex-col bg-[#070a13]">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4">
          <Film size={48} className="text-rose-500" />
          <h1 className="text-2xl font-bold text-white">Movie Not Found</h1>
          <Link to="/movies">
            <Button>Browse All Movies</Button>
          </Link>
        </div>
      </div>
    );
  }

  const bannerSrc = resolveAssetUrl(movie.bannerUrl || movie.posterUrl);
  const posterSrc = resolveAssetUrl(movie.posterUrl);
  const embedUrl = getYoutubeEmbedUrl(movie.trailerUrl);

  const dateShows = selectedDate ? shows.filter((s) => s.dateStr === selectedDate) : shows;
  const showsByTheatre = Object.values(
    dateShows.reduce((acc, s) => {
      const tId = s.theatre?._id;
      if (!tId) return acc;
      if (!acc[tId]) acc[tId] = { theatre: s.theatre, shows: [] };
      acc[tId].shows.push(s);
      return acc;
    }, {})
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#070a13] text-slate-100">
      <Navbar />

      {/* Cinematic Backdrop Banner */}
      <section className="relative border-b border-white/10">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-35"
          style={{
            backgroundImage: bannerSrc ? `url("${bannerSrc}")` : undefined,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070a13] via-[#070a13]/85 to-[#070a13]/60" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <Link
            to="/movies"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-rose-400 mb-6 transition-colors"
          >
            <ArrowLeft size={14} />
            <span>Back to Movies</span>
          </Link>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            {/* Poster */}
            <div className="md:col-span-4 lg:col-span-3">
              <div className="aspect-[2/3] rounded-2xl overflow-hidden border border-white/15 shadow-2xl bg-slate-900">
                <img
                  src={posterSrc}
                  alt={movie.title}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Info */}
            <div className="md:col-span-8 lg:col-span-9 space-y-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge variant={movie.status === 'upcoming' ? 'warning' : 'success'}>
                  {movie.status === 'upcoming' ? 'UPCOMING' : 'NOW SHOWING'}
                </Badge>
                <Badge variant="primary">{movie.certificate || 'UA'}</Badge>
                {Number(movie.rating) > 0 && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/15 border border-amber-500/30 text-amber-300">
                    <Star size={13} className="fill-amber-400" />
                    {Number(movie.rating).toFixed(1)} / 10
                  </span>
                )}
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
                {movie.title}
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-sm text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={15} className="text-rose-400" />
                  {movie.duration} mins
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar size={15} className="text-rose-400" />
                  {new Date(movie.releaseDate).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Languages size={15} className="text-rose-400" />
                  {(movie.language || []).join(', ')}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {(movie.genre || []).map((g) => (
                  <span
                    key={g}
                    className="px-3 py-1 rounded-xl bg-white/10 text-xs font-semibold text-slate-200 border border-white/10"
                  >
                    {g}
                  </span>
                ))}
              </div>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-3xl">
                {movie.description}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 max-w-2xl">
                <div className="glass rounded-xl p-3.5 border border-white/10">
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 font-bold block">
                    Director
                  </span>
                  <span className="text-sm font-semibold text-white mt-1 block">
                    {movie.director}
                  </span>
                </div>

                {Array.isArray(movie.cast) && movie.cast.length > 0 && (
                  <div className="glass rounded-xl p-3.5 border border-white/10">
                    <span className="text-[11px] uppercase tracking-wider text-slate-400 font-bold block">
                      Cast
                    </span>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {movie.cast.map((c, idx) => (
                        <span
                          key={`${c.name}-${idx}`}
                          className="inline-flex items-center gap-1 text-xs bg-slate-800/80 px-2 py-0.5 rounded-md text-slate-200"
                        >
                          <User size={11} className="text-rose-400" />
                          {c.name}
                          {c.role ? ` (${c.role})` : ''}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link to={`/movies/${movie._id}/theatres`}>
                  <Button size="lg" className="gap-2">
                    <Ticket size={18} />
                    <span>Book Tickets</span>
                  </Button>
                </Link>

                {movie.trailerUrl && (
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={() => setTrailerOpen(true)}
                    className="gap-2"
                  >
                    <Play size={16} className="fill-white" />
                    <span>Watch Trailer</span>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Available Theatres & Showtimes Section */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-white">Available Theatres & Showtimes</h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Showing schedules for{' '}
              <span className="text-rose-400 font-semibold">{selectedCity}</span>. Select a showtime to pick seats.
            </p>
          </div>

          {availableDates.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {availableDates.map((d) => {
                const label = new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', {
                  weekday: 'short',
                  day: '2-digit',
                  month: 'short',
                });
                return (
                  <button
                    key={d}
                    onClick={() => setSelectedDate(d)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                      selectedDate === d
                        ? 'bg-rose-600 border-rose-500 text-white shadow-lg shadow-rose-600/25'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {showsByTheatre.length > 0 ? (
          <div className="space-y-4">
            {showsByTheatre.map((group) => (
              <TheatreCard
                key={group.theatre._id}
                theatre={group.theatre}
                shows={group.shows}
                onSelectShow={(show) => navigate(`/shows/${show._id}/seats`)}
              />
            ))}
          </div>
        ) : (
          <div className="glass rounded-2xl p-8 text-center space-y-3 border border-white/10">
            <p className="text-slate-300 font-semibold">
              No scheduled showtimes found for {selectedCity === 'All Cities' ? 'this movie' : `this movie in ${selectedCity}`}.
            </p>
            <Link to={`/movies/${movie._id}/theatres`}>
              <Button variant="outline" size="sm">
                Explore All Cities & Dates
              </Button>
            </Link>
          </div>
        )}
      </main>

      <Modal
        isOpen={trailerOpen}
        onClose={() => setTrailerOpen(false)}
        title={`${movie.title} — Trailer`}
        size="xl"
      >
        {embedUrl ? (
          <div className="aspect-video w-full rounded-xl overflow-hidden bg-black">
            <iframe
              src={embedUrl}
              title={`${movie.title} Trailer`}
              className="w-full h-full"
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="py-8 text-center">
            <a
              href={movie.trailerUrl}
              target="_blank"
              rel="noreferrer"
              className="text-rose-400 underline font-semibold"
            >
              Open Trailer Link
            </a>
          </div>
        )}
      </Modal>

      <Footer />
    </div>
  );
};

export default MovieDetails;
