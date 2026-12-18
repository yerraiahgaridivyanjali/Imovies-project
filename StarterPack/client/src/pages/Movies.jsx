import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Film } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import MovieFilters from '../components/MovieFilters';
import MovieCard from '../components/MovieCard';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';
import { movieService } from '../services/movieService';

const Movies = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [genre, setGenre] = useState(searchParams.get('genre') || '');
  const [language, setLanguage] = useState(searchParams.get('language') || '');
  const [minRating, setMinRating] = useState(searchParams.get('minRating') || '');
  const [status, setStatus] = useState(searchParams.get('status') || 'all');
  const [sort, setSort] = useState(searchParams.get('sort') || 'releaseDate');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  const [movies, setMovies] = useState([]);
  const [facets, setFacets] = useState({ genres: [], languages: [] });
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const loadMovies = useCallback(async () => {
    setLoading(true);
    try {
      const res = await movieService.getMovies({
        search: search || undefined,
        genre: genre || undefined,
        language: language || undefined,
        minRating: minRating || undefined,
        status: status || 'all',
        sort,
        page,
        limit: 12,
      });

      setMovies(res.data || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
      if (res.facets) setFacets(res.facets);
    } catch (err) {
      console.error('Error loading movies:', err);
    } finally {
      setLoading(false);
    }
  }, [search, genre, language, minRating, status, sort, page]);

  useEffect(() => {
    const params = {};
    if (search) params.search = search;
    if (genre) params.genre = genre;
    if (language) params.language = language;
    if (minRating) params.minRating = minRating;
    if (status && status !== 'all') params.status = status;
    if (sort && sort !== 'releaseDate') params.sort = sort;
    if (page > 1) params.page = String(page);
    setSearchParams(params, { replace: true });

    loadMovies();
  }, [search, genre, language, minRating, status, sort, page, loadMovies, setSearchParams]);

  const handleReset = () => {
    setSearch('');
    setGenre('');
    setLanguage('');
    setMinRating('');
    setStatus('all');
    setSort('releaseDate');
    setPage(1);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#070a13] text-slate-100">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">Explore Movies</h1>
            <p className="text-sm text-slate-400 mt-1">
              Discover currently playing hits and upcoming releases across genres and languages.
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-400">
            Showing {movies.length} of {pagination.total} movies
          </span>
        </div>

        <MovieFilters
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          genre={genre}
          onGenreChange={(val) => {
            setGenre(val);
            setPage(1);
          }}
          language={language}
          onLanguageChange={(val) => {
            setLanguage(val);
            setPage(1);
          }}
          minRating={minRating}
          onMinRatingChange={(val) => {
            setMinRating(val);
            setPage(1);
          }}
          status={status}
          onStatusChange={(val) => {
            setStatus(val);
            setPage(1);
          }}
          sort={sort}
          onSortChange={(val) => {
            setSort(val);
            setPage(1);
          }}
          genres={facets.genres}
          languages={facets.languages}
          onReset={handleReset}
        />

        {loading ? (
          <div className="py-20 flex justify-center">
            <Loader size="lg" text="Fetching movies..." />
          </div>
        ) : movies.length === 0 ? (
          <EmptyState
            icon={Film}
            title="No matching movies found"
            description="Try clearing some filters or searching with a different keyword."
            actionText="Reset Filters"
            onAction={handleReset}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {movies.map((movie) => (
                <MovieCard key={movie._id} movie={movie} />
              ))}
            </div>

            <Pagination
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={(p) => setPage(p)}
            />
          </>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default Movies;
