import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Flame,
  Calendar,
  TrendingUp,
  Search,
  MapPin,
  ArrowRight,
  ShieldCheck,
  QrCode,
  Sparkles,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import MovieCarousel from '../components/MovieCarousel';
import MovieCard from '../components/MovieCard';
import Loader from '../components/Loader';
import Modal from '../components/Modal';
import Button from '../components/Button';
import { movieService } from '../services/movieService';
import { getYoutubeEmbedUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

const Home = () => {
  const { selectedCity, setSelectedCity, cities } = useAuth();
  const navigate = useNavigate();

  const [featuredMovies, setFeaturedMovies] = useState([]);
  const [nowShowing, setNowShowing] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [popular, setPopular] = useState([]);
  const [facets, setFacets] = useState({ genres: [], languages: [] });
  const [loading, setLoading] = useState(true);

  const [quickSearch, setQuickSearch] = useState('');
  const [quickGenre, setQuickGenre] = useState('');
  const [quickLanguage, setQuickLanguage] = useState('');
  const [trailerMovie, setTrailerMovie] = useState(null);

  useEffect(() => {
    const fetchHomeData = async () => {
      setLoading(true);
      try {
        const [nowRes, upcomingRes, popularRes] = await Promise.all([
          movieService.getMovies({ status: 'now_showing', sort: 'releaseDate', limit: 8 }),
          movieService.getMovies({ status: 'upcoming', sort: 'releaseDate', limit: 8 }),
          movieService.getMovies({ status: 'now_showing', sort: 'popular', limit: 8 }),
        ]);

        const nowList = nowRes.data || [];
        const featured = nowList.filter((m) => m.isFeatured);
        setFeaturedMovies(featured.length > 0 ? featured : nowList.slice(0, 4));
        setNowShowing(nowList);
        setUpcoming(upcomingRes.data || []);
        setPopular(popularRes.data || []);
        setFacets(nowRes.facets || { genres: [], languages: [] });
      } catch (err) {
        console.error('Failed to load homepage movies:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchHomeData();
  }, []);

  const handleQuickFilterSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (quickSearch.trim()) params.set('search', quickSearch.trim());
    if (quickGenre) params.set('genre', quickGenre);
    if (quickLanguage) params.set('language', quickLanguage);
    navigate(`/movies?${params.toString()}`);
  };

  const embedUrl = trailerMovie ? getYoutubeEmbedUrl(trailerMovie.trailerUrl) : '';

  return (
    <div className="min-h-screen flex flex-col bg-[#070a13] text-slate-100">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-12">
        {loading ? (
          <div className="py-24 flex justify-center">
            <Loader size="lg" text="Loading cinematic experience..." />
          </div>
        ) : (
          <>
            {/* Hero Featured Carousel */}
            {featuredMovies.length > 0 && (
              <MovieCarousel
                movies={featuredMovies}
                onWatchTrailer={(movie) => setTrailerMovie(movie)}
              />
            )}

            {/* Quick Movie Discovery & City Search Strip */}
            <section className="glass rounded-2xl p-4 sm:p-5 border border-white/10 shadow-xl">
              <form
                onSubmit={handleQuickFilterSubmit}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-center"
              >
                <div className="relative lg:col-span-2">
                  <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={quickSearch}
                    onChange={(e) => setQuickSearch(e.target.value)}
                    placeholder="Search movies, directors, genres..."
                    className="w-full bg-slate-900/90 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>

                <select
                  value={quickGenre}
                  onChange={(e) => setQuickGenre(e.target.value)}
                  className="bg-slate-900/90 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500"
                >
                  <option value="">All Genres</option>
                  {(facets.genres || []).map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>

                <select
                  value={quickLanguage}
                  onChange={(e) => setQuickLanguage(e.target.value)}
                  className="bg-slate-900/90 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500"
                >
                  <option value="">All Languages</option>
                  {(facets.languages || []).map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>

                <div className="flex gap-2">
                  <div className="relative flex-1 sm:hidden">
                    <MapPin size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-rose-400" />
                    <select
                      value={selectedCity}
                      onChange={(e) => setSelectedCity(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-8 pr-2 py-2.5 text-sm text-slate-200"
                    >
                      <option value="All Cities">All Cities</option>
                      {cities.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Button type="submit" className="w-full gap-1.5">
                    <span>Find Movies</span>
                    <ArrowRight size={15} />
                  </Button>
                </div>
              </form>
            </section>

            {/* Currently Playing Movies */}
            <section className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-rose-600/15 border border-rose-500/30 text-rose-400">
                    <Flame size={20} />
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-white">Currently Playing</h2>
                    <p className="text-xs sm:text-sm text-slate-400">
                      Book tickets in {selectedCity === 'All Cities' ? 'theatres near you' : selectedCity}
                    </p>
                  </div>
                </div>
                <Link
                  to="/movies?status=now_showing"
                  className="text-xs sm:text-sm font-semibold text-rose-400 hover:text-rose-300 flex items-center gap-1"
                >
                  <span>View All</span>
                  <ArrowRight size={15} />
                </Link>
              </div>

              {nowShowing.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                  {nowShowing.map((movie) => (
                    <MovieCard key={movie._id} movie={movie} />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400 glass p-6 rounded-2xl text-center">
                  No currently playing movies found yet. Check back soon or ask an administrator to add movies.
                </p>
              )}
            </section>

            {/* Popular Movies */}
            {popular.length > 0 && (
              <section className="space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-violet-600/15 border border-violet-500/30 text-violet-400">
                      <TrendingUp size={20} />
                    </div>
                    <div>
                      <h2 className="text-xl sm:text-2xl font-extrabold text-white">Popular Movies</h2>
                      <p className="text-xs sm:text-sm text-slate-400">
                        Top-rated & audience favorites trending on IMOVIES
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/movies?sort=popular"
                    className="text-xs sm:text-sm font-semibold text-violet-400 hover:text-violet-300 flex items-center gap-1"
                  >
                    <span>Explore Popular</span>
                    <ArrowRight size={15} />
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                  {popular.slice(0, 4).map((movie) => (
                    <MovieCard key={movie._id} movie={movie} />
                  ))}
                </div>
              </section>
            )}

            {/* Upcoming Movies */}
            {upcoming.length > 0 && (
              <section className="space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
                      <Calendar size={20} />
                    </div>
                    <div>
                      <h2 className="text-xl sm:text-2xl font-extrabold text-white">Upcoming Releases</h2>
                      <p className="text-xs sm:text-sm text-slate-400">
                        Coming soon to theatres across your city
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/movies?status=upcoming"
                    className="text-xs sm:text-sm font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1"
                  >
                    <span>See All Upcoming</span>
                    <ArrowRight size={15} />
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                  {upcoming.map((movie) => (
                    <MovieCard key={movie._id} movie={movie} />
                  ))}
                </div>
              </section>
            )}

            {/* IMOVIES Value Strip */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4">
              <div className="cinema-card rounded-2xl p-6 space-y-2">
                <Sparkles className="text-rose-400" size={24} />
                <h3 className="text-base font-bold text-white">Interactive Seat Maps</h3>
                <p className="text-xs sm:text-sm text-slate-400">
                  Choose Regular, Premium, or VIP recliner seats with real-time double-booking protection.
                </p>
              </div>
              <div className="cinema-card rounded-2xl p-6 space-y-2">
                <ShieldCheck className="text-emerald-400" size={24} />
                <h3 className="text-base font-bold text-white">Razorpay Verified Checkout</h3>
                <p className="text-xs sm:text-sm text-slate-400">
                  Every booking is confirmed only after cryptographic server-side signature verification.
                </p>
              </div>
              <div className="cinema-card rounded-2xl p-6 space-y-2">
                <QrCode className="text-violet-400" size={24} />
                <h3 className="text-base font-bold text-white">Instant QR & PDF E-Tickets</h3>
                <p className="text-xs sm:text-sm text-slate-400">
                  Download branded PDF tickets with tamper-proof QR codes for seamless theatre entry.
                </p>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Trailer Modal */}
      <Modal
        isOpen={Boolean(trailerMovie)}
        onClose={() => setTrailerMovie(null)}
        title={trailerMovie ? `${trailerMovie.title} — Official Trailer` : 'Trailer'}
        size="xl"
      >
        {embedUrl ? (
          <div className="aspect-video w-full rounded-xl overflow-hidden bg-black">
            <iframe
              src={embedUrl}
              title={`${trailerMovie?.title} Trailer`}
              className="w-full h-full"
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="py-10 text-center space-y-3">
            <p className="text-sm text-slate-300">
              Preview link opens externally:
            </p>
            {trailerMovie?.trailerUrl && (
              <a
                href={trailerMovie.trailerUrl}
                target="_blank"
                rel="noreferrer"
                className="text-rose-400 underline text-sm font-semibold"
              >
                {trailerMovie.trailerUrl}
              </a>
            )}
          </div>
        )}
      </Modal>

      <Footer />
    </div>
  );
};

export default Home;
