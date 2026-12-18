import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Edit2, Trash2, Upload, Star } from 'lucide-react';
import AdminLayout from '../layouts/AdminLayout';
import Table from '../components/Table';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Input from '../components/Input';
import Select from '../components/Select';
import Textarea from '../components/Textarea';
import SearchBar from '../components/SearchBar';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';
import { movieService } from '../services/movieService';
import { resolveAssetUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

const INITIAL_FORM = {
  title: '',
  description: '',
  genre: '',
  language: '',
  duration: '130',
  releaseDate: '',
  director: '',
  cast: '',
  rating: '8.0',
  certificate: 'UA',
  posterUrl: '',
  bannerUrl: '',
  trailerUrl: '',
  status: 'now_showing',
  isFeatured: false,
};

const ManageMovies = () => {
  const { notify } = useAuth();
  const [movies, setMovies] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingMovie, setEditingMovie] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [posterFile, setPosterFile] = useState(null);
  const [bannerFile, setBannerFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadMovies = useCallback(async () => {
    setLoading(true);
    try {
      const res = await movieService.getMovies({
        search: search || undefined,
        status: statusFilter,
        limit: 100,
      });
      setMovies(res.data || []);
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to load movies', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, notify]);

  useEffect(() => {
    loadMovies();
  }, [loadMovies]);

  const openCreateModal = () => {
    setEditingMovie(null);
    setForm(INITIAL_FORM);
    setPosterFile(null);
    setBannerFile(null);
    setModalOpen(true);
  };

  const openEditModal = (movie) => {
    setEditingMovie(movie);
    setForm({
      title: movie.title || '',
      description: movie.description || '',
      genre: (movie.genre || []).join(', '),
      language: (movie.language || []).join(', '),
      duration: String(movie.duration || 120),
      releaseDate: movie.releaseDate ? movie.releaseDate.slice(0, 10) : '',
      director: movie.director || '',
      cast: (movie.cast || [])
        .map((c) => (c.role ? `${c.name} as ${c.role}` : c.name))
        .join(', '),
      rating: String(movie.rating ?? 0),
      certificate: movie.certificate || 'UA',
      posterUrl: movie.posterUrl || '',
      bannerUrl: movie.bannerUrl || '',
      trailerUrl: movie.trailerUrl || '',
      status: movie.status || 'now_showing',
      isFeatured: Boolean(movie.isFeatured),
    });
    setPosterFile(null);
    setBannerFile(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.posterUrl && !posterFile) {
      notify('Please upload a poster image or provide a Poster URL', 'error');
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([key, val]) => {
        fd.append(key, String(val));
      });
      if (posterFile) fd.append('poster', posterFile);
      if (bannerFile) fd.append('banner', bannerFile);

      if (editingMovie) {
        await movieService.updateMovie(editingMovie._id, fd);
        notify('Movie updated successfully', 'success');
      } else {
        await movieService.createMovie(fd);
        notify('Movie added successfully', 'success');
      }
      setModalOpen(false);
      await loadMovies();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to save movie', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await movieService.deleteMovie(deleteTarget._id);
      notify('Movie deleted successfully', 'success');
      setDeleteTarget(null);
      await loadMovies();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to delete movie', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">Manage Movies</h1>
            <p className="text-sm text-slate-400 mt-1">
              Add movies, upload posters/banners via Cloudinary, configure genres, trailers, and release status.
            </p>
          </div>
          <Button onClick={openCreateModal} className="gap-2 self-start">
            <Plus size={16} />
            <span>Add Movie</span>
          </Button>
        </div>

        <div className="glass rounded-2xl p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between border border-white/10">
          <SearchBar
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search movies by title or director..."
            className="flex-1 max-w-md"
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-100"
          >
            <option value="all">All Statuses</option>
            <option value="now_showing">Now Showing</option>
            <option value="upcoming">Upcoming</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        {loading ? (
          <div className="py-20 flex justify-center">
            <Loader size="lg" text="Loading movies..." />
          </div>
        ) : (
          <Table
            headers={['Movie', 'Genres & Language', 'Duration', 'Rating', 'Status', 'Actions']}
            data={movies}
            emptyMessage="No movies found."
            renderRow={(movie) => (
              <tr key={movie._id} className="hover:bg-slate-800/30 text-sm">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={resolveAssetUrl(movie.posterUrl)}
                      alt={movie.title}
                      className="w-11 h-16 object-cover rounded-lg border border-white/10 shrink-0"
                    />
                    <div>
                      <p className="font-bold text-white">{movie.title}</p>
                      <p className="text-xs text-slate-400">Dir: {movie.director}</p>
                      {movie.isFeatured && (
                        <span className="inline-block mt-1 text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold">
                          FEATURED
                        </span>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-slate-300">
                  <p>{(movie.genre || []).join(', ')}</p>
                  <p className="text-slate-400 mt-0.5">{(movie.language || []).join(', ')}</p>
                </td>
                <td className="px-4 py-3 text-xs text-slate-300">{movie.duration} mins</td>
                <td className="px-4 py-3 text-xs">
                  <span className="inline-flex items-center gap-1 text-amber-400 font-bold">
                    <Star size={12} className="fill-amber-400" />
                    {Number(movie.rating || 0).toFixed(1)}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <Badge
                    variant={
                      movie.status === 'now_showing'
                        ? 'success'
                        : movie.status === 'upcoming'
                        ? 'warning'
                        : 'secondary'
                    }
                  >
                    {movie.status.replace('_', ' ')}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" onClick={() => openEditModal(movie)}>
                      <Edit2 size={14} />
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => setDeleteTarget(movie)}>
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </td>
              </tr>
            )}
          />
        )}
      </div>

      {/* Add / Edit Movie Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingMovie ? `Edit Movie: ${editingMovie.title}` : 'Add New Movie'}
        size="xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Movie Title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
            <Input
              label="Director"
              value={form.director}
              onChange={(e) => setForm({ ...form, director: e.target.value })}
              required
            />
          </div>

          <Textarea
            label="Synopsis / Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            rows={3}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Genres (comma separated)"
              value={form.genre}
              onChange={(e) => setForm({ ...form, genre: e.target.value })}
              placeholder="Action, Sci-Fi, Thriller"
              required
            />
            <Input
              label="Languages (comma separated)"
              value={form.language}
              onChange={(e) => setForm({ ...form, language: e.target.value })}
              placeholder="English, Hindi, Telugu"
              required
            />
          </div>

          <Input
            label="Cast (comma separated, optionally 'Actor as Role')"
            value={form.cast}
            onChange={(e) => setForm({ ...form, cast: e.target.value })}
            placeholder="Vikramaditya Rao as Kabir, Elena Vance as Dr. Maya"
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Input
              label="Duration (mins)"
              type="number"
              min="1"
              value={form.duration}
              onChange={(e) => setForm({ ...form, duration: e.target.value })}
              required
            />
            <Input
              label="Release Date"
              type="date"
              value={form.releaseDate}
              onChange={(e) => setForm({ ...form, releaseDate: e.target.value })}
              required
            />
            <Input
              label="Rating (0-10)"
              type="number"
              step="0.1"
              min="0"
              max="10"
              value={form.rating}
              onChange={(e) => setForm({ ...form, rating: e.target.value })}
            />
            <Select
              label="Certificate"
              value={form.certificate}
              onChange={(e) => setForm({ ...form, certificate: e.target.value })}
              options={[
                { value: 'U', label: 'U' },
                { value: 'UA', label: 'UA' },
                { value: 'A', label: 'A' },
                { value: 'PG-13', label: 'PG-13' },
                { value: 'R', label: 'R' },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              options={[
                { value: 'now_showing', label: 'Now Showing' },
                { value: 'upcoming', label: 'Upcoming' },
                { value: 'archived', label: 'Archived' },
              ]}
            />
            <Input
              label="Trailer URL (YouTube)"
              value={form.trailerUrl}
              onChange={(e) => setForm({ ...form, trailerUrl: e.target.value })}
              placeholder="https://www.youtube.com/watch?v=..."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-white/10 pt-4">
            <div className="space-y-2">
              <Input
                label="Poster URL (or upload file below)"
                value={form.posterUrl}
                onChange={(e) => setForm({ ...form, posterUrl: e.target.value })}
                placeholder="https://..."
              />
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer bg-slate-800/80 border border-dashed border-slate-600 rounded-xl p-2.5 hover:border-rose-500">
                <Upload size={15} className="text-rose-400" />
                <span>{posterFile ? posterFile.name : 'Upload Poster Image (Cloudinary)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setPosterFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <div className="space-y-2">
              <Input
                label="Banner URL (or upload file below)"
                value={form.bannerUrl}
                onChange={(e) => setForm({ ...form, bannerUrl: e.target.value })}
                placeholder="https://..."
              />
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer bg-slate-800/80 border border-dashed border-slate-600 rounded-xl p-2.5 hover:border-rose-500">
                <Upload size={15} className="text-rose-400" />
                <span>{bannerFile ? bannerFile.name : 'Upload Backdrop Banner (Cloudinary)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setBannerFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-slate-200 pt-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
              className="rounded border-slate-600 bg-slate-800 text-rose-600 focus:ring-rose-500"
            />
            <span>Feature this movie on the Homepage Hero Banner Carousel</span>
          </label>

          <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingMovie ? 'Update Movie' : 'Create Movie'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Movie?"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? Associated shows without confirmed bookings will also be removed.`}
        confirmText={deleting ? 'Deleting...' : 'Delete Movie'}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
};

export default ManageMovies;
