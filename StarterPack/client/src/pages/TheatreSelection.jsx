import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { MapPin, Calendar, Clapperboard, ArrowLeft } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import TheatreCard from '../components/TheatreCard';
import SearchBar from '../components/SearchBar';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';
import { movieService } from '../services/movieService';
import { theatreService } from '../services/theatreService';
import { showService } from '../services/showService';
import { resolveAssetUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

const TheatreSelection = () => {
  const { id: movieId } = useParams();
  const navigate = useNavigate();
  const { selectedCity, setSelectedCity, cities } = useAuth();

  const [movie, setMovie] = useState(null);
  const [shows, setShows] = useState([]);
  const [theatres, setTheatres] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [availableDates, setAvailableDates] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const cityFilter = selectedCity !== 'All Cities' ? selectedCity : undefined;

        if (movieId) {
          const [movieRes, showsRes] = await Promise.all([
            movieService.getMovieById(movieId),
            showService.getShows({
              movieId,
              city: cityFilter,
              upcomingOnly: 'true',
              limit: 150,
            }),
          ]);
          setMovie(movieRes.data);
          const list = showsRes.data || [];
          setShows(list);
          const dates = [...new Set(list.map((s) => s.dateStr))].sort();
          setAvailableDates(dates);
          setSelectedDate((prev) => (dates.includes(prev) ? prev : dates[0] || ''));
        } else {
          const [theatresRes, showsRes] = await Promise.all([
            theatreService.getTheatres({ city: cityFilter, activeOnly: 'true', limit: 50 }),
            showService.getShows({ city: cityFilter, upcomingOnly: 'true', limit: 200 }),
          ]);
          setMovie(null);
          setTheatres(theatresRes.data || []);
          const list = showsRes.data || [];
          setShows(list);
          const dates = [...new Set(list.map((s) => s.dateStr))].sort();
          setAvailableDates(dates);
          setSelectedDate((prev) => (dates.includes(prev) ? prev : dates[0] || ''));
        }
      } catch (err) {
        console.error('Error loading theatre selection:', err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [movieId, selectedCity]);

  const filteredShows = shows.filter((s) => {
    if (selectedDate && s.dateStr !== selectedDate) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTheatre = s.theatre?.name?.toLowerCase().includes(q);
      const matchAddress = s.theatre?.address?.toLowerCase().includes(q);
      const matchMovie = s.movie?.title?.toLowerCase().includes(q);
      return matchTheatre || matchAddress || matchMovie;
    }
    return true;
  });

  // Group shows by theatre
  const groupedTheatres = movieId
    ? Object.values(
        filteredShows.reduce((acc, s) => {
          const tId = s.theatre?._id;
          if (!tId) return acc;
          if (!acc[tId]) acc[tId] = { theatre: s.theatre, shows: [] };
          acc[tId].shows.push(s);
          return acc;
        }, {})
      )
    : theatres
        .filter((t) => {
          if (!searchQuery.trim()) return true;
          const q = searchQuery.toLowerCase();
          return (
            t.name.toLowerCase().includes(q) ||
            t.address.toLowerCase().includes(q) ||
            t.city.toLowerCase().includes(q)
          );
        })
        .map((t) => ({
          theatre: t,
          shows: filteredShows.filter((s) => s.theatre?._id === t._id),
        }));

  return (
    <div className="min-h-screen flex flex-col bg-[#070a13] text-slate-100">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header */}
        {movie ? (
          <div className="cinema-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src={resolveAssetUrl(movie.posterUrl)}
                alt={movie.title}
                className="w-16 h-24 object-cover rounded-xl border border-white/10"
              />
              <div>
                <Link
                  to={`/movies/${movie._id}`}
                  className="text-xs text-rose-400 hover:underline inline-flex items-center gap-1 mb-1"
                >
                  <ArrowLeft size={12} /> Movie Details
                </Link>
                <h1 className="text-2xl font-extrabold text-white">{movie.title}</h1>
                <p className="text-xs text-slate-400 mt-1">
                  {movie.certificate} • {movie.duration} mins • {(movie.genre || []).join(', ')}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              Theatres & Showtimes
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Browse cinema halls, screens, amenities, and live show schedules by city.
            </p>
          </div>
        )}

        {/* Controls: City, Search, Date Pills */}
        <div className="glass rounded-2xl p-4 sm:p-5 space-y-4 border border-white/10">
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="flex items-center gap-2 bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 md:w-64">
              <MapPin size={16} className="text-rose-400 shrink-0" />
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="bg-transparent text-sm text-slate-100 w-full focus:outline-none"
              >
                <option value="All Cities" className="bg-slate-900">
                  All Cities
                </option>
                {cities.map((c) => (
                  <option key={c} value={c} className="bg-slate-900">
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <SearchBar
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search theatre name or location..."
              className="flex-1 md:max-w-md"
            />
          </div>

          {availableDates.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <Calendar size={16} className="text-rose-400 shrink-0 mr-1" />
              {availableDates.map((d) => {
                const dt = new Date(`${d}T00:00:00`);
                return (
                  <button
                    key={d}
                    onClick={() => setSelectedDate(d)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 border transition-all ${
                      selectedDate === d
                        ? 'bg-gradient-to-r from-rose-600 to-violet-600 border-rose-500 text-white shadow-md'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {dt.toLocaleDateString('en-IN', {
                      weekday: 'short',
                      day: '2-digit',
                      month: 'short',
                    })}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Theatre List */}
        {loading ? (
          <div className="py-20 flex justify-center">
            <Loader size="lg" text="Loading theatres and showtimes..." />
          </div>
        ) : groupedTheatres.length === 0 ? (
          <EmptyState
            icon={Clapperboard}
            title="No theatres or shows found"
            description={
              selectedCity !== 'All Cities'
                ? `No matching schedules in ${selectedCity}. Try selecting All Cities.`
                : 'No active theatres or upcoming showtimes match your current filters.'
            }
            actionText={selectedCity !== 'All Cities' ? 'Show All Cities' : undefined}
            onAction={selectedCity !== 'All Cities' ? () => setSelectedCity('All Cities') : undefined}
          />
        ) : (
          <div className="space-y-4">
            {groupedTheatres.map((group) => (
              <TheatreCard
                key={group.theatre._id}
                theatre={group.theatre}
                shows={group.shows}
                showMovieTitles={!movieId}
                onSelectShow={(show) => navigate(`/shows/${show._id}/seats`)}
              />
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default TheatreSelection;
