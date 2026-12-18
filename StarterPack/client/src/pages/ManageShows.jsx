import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Edit2, Trash2, Calendar, Clock } from 'lucide-react';
import AdminLayout from '../layouts/AdminLayout';
import Table from '../components/Table';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Input from '../components/Input';
import Select from '../components/Select';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';
import { showService } from '../services/showService';
import { movieService } from '../services/movieService';
import { theatreService } from '../services/theatreService';
import { useAuth } from '../context/AuthContext';

const INITIAL_SHOW = {
  movieId: '',
  theatreId: '',
  screenId: '',
  showDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
  startTime: '19:00',
  regularPrice: '200',
  premiumPrice: '300',
  vipPrice: '450',
  status: 'scheduled',
};

const ManageShows = () => {
  const { notify } = useAuth();
  const [shows, setShows] = useState([]);
  const [movies, setMovies] = useState([]);
  const [theatres, setTheatres] = useState([]);
  const [filterMovie, setFilterMovie] = useState('');
  const [filterTheatre, setFilterTheatre] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingShow, setEditingShow] = useState(null);
  const [form, setForm] = useState(INITIAL_SHOW);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadReferenceData = useCallback(async () => {
    try {
      const [mRes, tRes] = await Promise.all([
        movieService.getMovies({ status: 'all', limit: 100 }),
        theatreService.getTheatres({ limit: 100 }),
      ]);
      setMovies(mRes.data || []);
      setTheatres(tRes.data || []);
    } catch {
      // Handled gracefully
    }
  }, []);

  const loadShows = useCallback(async () => {
    setLoading(true);
    try {
      const res = await showService.getShows({
        movieId: filterMovie || undefined,
        theatreId: filterTheatre || undefined,
        date: filterDate || undefined,
        status: 'all',
        limit: 100,
      });
      setShows(res.data || []);
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to load shows', 'error');
    } finally {
      setLoading(false);
    }
  }, [filterMovie, filterTheatre, filterDate, notify]);

  useEffect(() => {
    loadReferenceData();
  }, [loadReferenceData]);

  useEffect(() => {
    loadShows();
  }, [loadShows]);

  const selectedTheatreObj = theatres.find((t) => t._id === form.theatreId);
  const availableScreens = selectedTheatreObj?.screens || [];

  const handleTheatreChange = (theatreId) => {
    const tObj = theatres.find((t) => t._id === theatreId);
    const firstScreen = tObj?.screens?.[0];
    setForm((prev) => ({
      ...prev,
      theatreId,
      screenId: firstScreen?._id || '',
      regularPrice: String(firstScreen?.categoryPricing?.regular ?? prev.regularPrice),
      premiumPrice: String(firstScreen?.categoryPricing?.premium ?? prev.premiumPrice),
      vipPrice: String(firstScreen?.categoryPricing?.vip ?? prev.vipPrice),
    }));
  };

  const handleScreenChange = (screenId) => {
    const scr = availableScreens.find((s) => s._id === screenId);
    setForm((prev) => ({
      ...prev,
      screenId,
      regularPrice: String(scr?.categoryPricing?.regular ?? prev.regularPrice),
      premiumPrice: String(scr?.categoryPricing?.premium ?? prev.premiumPrice),
      vipPrice: String(scr?.categoryPricing?.vip ?? prev.vipPrice),
    }));
  };

  const openCreateModal = () => {
    setEditingShow(null);
    setForm(INITIAL_SHOW);
    setModalOpen(true);
  };

  const openEditModal = (show) => {
    setEditingShow(show);
    setForm({
      movieId: show.movie?._id || '',
      theatreId: show.theatre?._id || '',
      screenId: show.screen?._id || '',
      showDate: show.dateStr || '',
      startTime: show.startTime || '19:00',
      regularPrice: String(show.pricing?.regular ?? 200),
      premiumPrice: String(show.pricing?.premium ?? 300),
      vipPrice: String(show.pricing?.vip ?? 450),
      status: show.status || 'scheduled',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    const payload = {
      movieId: form.movieId,
      theatreId: form.theatreId,
      screenId: form.screenId,
      showDate: form.showDate,
      startTime: form.startTime,
      pricing: {
        regular: Number(form.regularPrice),
        premium: Number(form.premiumPrice),
        vip: Number(form.vipPrice),
      },
      status: form.status,
    };

    try {
      if (editingShow) {
        await showService.updateShow(editingShow._id, payload);
        notify('Show updated successfully', 'success');
      } else {
        await showService.createShow(payload);
        notify('Showtime scheduled successfully', 'success');
      }
      setModalOpen(false);
      await loadShows();
    } catch (err) {
      notify(err.response?.data?.message || 'Could not save showtime', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await showService.deleteShow(deleteTarget._id);
      notify('Show deleted successfully', 'success');
      setDeleteTarget(null);
      await loadShows();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to delete show', 'error');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              Showtime Management
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Schedule movie showtimes across screens with automatic overlap conflict detection.
            </p>
          </div>
          <Button onClick={openCreateModal} className="gap-2 self-start">
            <Plus size={16} />
            <span>Schedule Show</span>
          </Button>
        </div>

        {/* Filters */}
        <div className="glass rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 border border-white/10">
          <Select
            label="Filter by Movie"
            value={filterMovie}
            onChange={(e) => setFilterMovie(e.target.value)}
            placeholder="All Movies"
            options={movies.map((m) => ({ value: m._id, label: m.title }))}
          />
          <Select
            label="Filter by Theatre"
            value={filterTheatre}
            onChange={(e) => setFilterTheatre(e.target.value)}
            placeholder="All Theatres"
            options={theatres.map((t) => ({ value: t._id, label: `${t.name} (${t.city})` }))}
          />
          <Input
            label="Filter by Date"
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="py-20 flex justify-center">
            <Loader size="lg" text="Loading showtimes..." />
          </div>
        ) : (
          <Table
            headers={['Movie', 'Theatre & Screen', 'Date & Time', 'Pricing (R/P/V)', 'Seats', 'Status', 'Actions']}
            data={shows}
            emptyMessage="No shows found matching filters."
            renderRow={(s) => (
              <tr key={s._id} className="hover:bg-slate-800/30 text-xs">
                <td className="px-4 py-3 font-bold text-white">{s.movie?.title || 'Movie'}</td>
                <td className="px-4 py-3 text-slate-300">
                  <p className="font-semibold text-slate-100">{s.theatre?.name}</p>
                  <p className="text-slate-400">
                    {s.screen?.name} ({s.screen?.screenType}) • {s.city}
                  </p>
                </td>
                <td className="px-4 py-3 text-slate-200 whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <Calendar size={12} className="text-rose-400" />
                    <span>{s.dateStr}</span>
                  </div>
                  <div className="flex items-center gap-1 text-slate-400 mt-0.5">
                    <Clock size={12} />
                    <span>
                      {s.startTime} – {s.endTime}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-300 whitespace-nowrap">
                  ₹{s.pricing?.regular} / ₹{s.pricing?.premium} / ₹{s.pricing?.vip}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <span className="font-bold text-emerald-400">{s.availableSeats}</span>
                  <span className="text-slate-500"> / {s.totalSeats}</span>
                </td>
                <td className="px-4 py-3">
                  <Badge
                    variant={
                      s.status === 'scheduled'
                        ? 'success'
                        : s.status === 'cancelled'
                        ? 'danger'
                        : 'secondary'
                    }
                  >
                    {s.status}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" onClick={() => openEditModal(s)}>
                      <Edit2 size={13} />
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => setDeleteTarget(s)}>
                      <Trash2 size={13} />
                    </Button>
                  </div>
                </td>
              </tr>
            )}
          />
        )}
      </div>

      {/* Add / Edit Show Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingShow ? 'Update Showtime' : 'Schedule New Show'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Select
            label="Movie"
            value={form.movieId}
            onChange={(e) => setForm({ ...form, movieId: e.target.value })}
            placeholder="Select Movie"
            disabled={Boolean(editingShow)}
            required
            options={movies.map((m) => ({
              value: m._id,
              label: `${m.title} (${m.duration} mins)`,
            }))}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Theatre"
              value={form.theatreId}
              onChange={(e) => handleTheatreChange(e.target.value)}
              placeholder="Select Theatre"
              disabled={Boolean(editingShow)}
              required
              options={theatres.map((t) => ({
                value: t._id,
                label: `${t.name} (${t.city})`,
              }))}
            />

            <Select
              label="Screen"
              value={form.screenId}
              onChange={(e) => handleScreenChange(e.target.value)}
              placeholder="Select Screen"
              disabled={Boolean(editingShow) || !form.theatreId}
              required
              options={availableScreens.map((scr) => ({
                value: scr._id,
                label: `${scr.name} (${scr.screenType} - ${scr.totalSeats} seats)`,
              }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Show Date"
              type="date"
              value={form.showDate}
              onChange={(e) => setForm({ ...form, showDate: e.target.value })}
              required
            />
            <Input
              label="Start Time (24h HH:mm)"
              type="time"
              value={form.startTime}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Input
              label="Regular (₹)"
              type="number"
              min="0"
              value={form.regularPrice}
              onChange={(e) => setForm({ ...form, regularPrice: e.target.value })}
              required
            />
            <Input
              label="Premium (₹)"
              type="number"
              min="0"
              value={form.premiumPrice}
              onChange={(e) => setForm({ ...form, premiumPrice: e.target.value })}
              required
            />
            <Input
              label="VIP (₹)"
              type="number"
              min="0"
              value={form.vipPrice}
              onChange={(e) => setForm({ ...form, vipPrice: e.target.value })}
              required
            />
          </div>

          {editingShow && (
            <Select
              label="Show Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              options={[
                { value: 'scheduled', label: 'Scheduled' },
                { value: 'cancelled', label: 'Cancelled' },
                { value: 'completed', label: 'Completed' },
              ]}
            />
          )}

          <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingShow ? 'Update Show' : 'Create Show'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Show?"
        message="This will remove the scheduled showtime and its unbooked seat layout."
        confirmText="Delete Show"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
};

export default ManageShows;
