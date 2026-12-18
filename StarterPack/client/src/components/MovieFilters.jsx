import React from 'react';
import { RotateCcw } from 'lucide-react';
import SearchBar from './SearchBar';
import Select from './Select';
import Button from './Button';

const MovieFilters = ({
  search,
  onSearchChange,
  genre,
  onGenreChange,
  language,
  onLanguageChange,
  minRating,
  onMinRatingChange,
  status,
  onStatusChange,
  sort,
  onSortChange,
  genres = [],
  languages = [],
  onReset,
}) => {
  const statusTabs = [
    { value: 'all', label: 'All Movies' },
    { value: 'now_showing', label: 'Now Showing' },
    { value: 'upcoming', label: 'Upcoming' },
  ];

  return (
    <div className="glass rounded-2xl p-5 space-y-4 border border-white/10">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Status Tabs */}
        <div className="inline-flex p-1 rounded-xl bg-slate-900/90 border border-slate-800 self-start">
          {statusTabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => onStatusChange(tab.value)}
              className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                status === tab.value
                  ? 'bg-gradient-to-r from-rose-600 to-violet-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <SearchBar
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search movies by title, director, or genre..."
          className="w-full lg:max-w-sm"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <Select
          label="Genre"
          name="genre"
          value={genre}
          onChange={(e) => onGenreChange(e.target.value)}
          placeholder="All Genres"
          options={genres.map((g) => ({ value: g, label: g }))}
        />

        <Select
          label="Language"
          name="language"
          value={language}
          onChange={(e) => onLanguageChange(e.target.value)}
          placeholder="All Languages"
          options={languages.map((l) => ({ value: l, label: l }))}
        />

        <Select
          label="Minimum Rating"
          name="minRating"
          value={minRating}
          onChange={(e) => onMinRatingChange(e.target.value)}
          placeholder="Any Rating"
          options={[
            { value: '7', label: '7.0+ Stars' },
            { value: '8', label: '8.0+ Stars' },
            { value: '8.5', label: '8.5+ Stars' },
            { value: '9', label: '9.0+ Stars' },
          ]}
        />

        <Select
          label="Sort By"
          name="sort"
          value={sort}
          onChange={(e) => onSortChange(e.target.value)}
          placeholder="Default"
          options={[
            { value: 'popular', label: 'Most Popular' },
            { value: 'rating', label: 'Highest Rated' },
            { value: 'releaseDate', label: 'Latest Release' },
            { value: 'title', label: 'Title (A-Z)' },
          ]}
        />

        <Button
          variant="outline"
          size="md"
          onClick={onReset}
          className="w-full gap-2 h-[38px]"
        >
          <RotateCcw size={14} />
          <span>Reset Filters</span>
        </Button>
      </div>
    </div>
  );
};

export default MovieFilters;
