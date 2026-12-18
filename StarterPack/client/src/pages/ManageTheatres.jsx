import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Edit2, Trash2, Monitor, MapPin } from 'lucide-react';
import AdminLayout from '../layouts/AdminLayout';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Input from '../components/Input';
import Select from '../components/Select';
import SearchBar from '../components/SearchBar';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';
import { theatreService } from '../services/theatreService';
import { useAuth } from '../context/AuthContext';

const INITIAL_THEATRE = {
  name: '',
  city: '',
  address: '',
  pincode: '',
  phone: '',
  amenities: 'Dolby Atmos, Recliner Seats, Parking',
  isActive: true,
};

const INITIAL_SCREEN = {
  name: '',
  screenType: '2D',
  rows: '8',
  columns: '12',
  regularPrice: '180',
  premiumPrice: '280',
  vipPrice: '420',
  vipRows: '',
  premiumRows: '',
  unavailableSeats: '',
};

const ManageTheatres = () => {
  const { notify, refreshCities } = useAuth();
  const [theatres, setTheatres] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [theatreModal, setTheatreModal] = useState(false);
  const [editingTheatre, setEditingTheatre] = useState(null);
  const [theatreForm, setTheatreForm] = useState(INITIAL_THEATRE);
  const [savingTheatre, setSavingTheatre] = useState(false);

  const [screenModalTheatre, setScreenModalTheatre] = useState(null);
  const [editingScreen, setEditingScreen] = useState(null);
  const [screenForm, setScreenForm] = useState(INITIAL_SCREEN);
  const [savingScreen, setSavingScreen] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadTheatres = useCallback(async () => {
    setLoading(true);
    try {
      const res = await theatreService.getTheatres({ search: search || undefined, limit: 100 });
      setTheatres(res.data || []);
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to load theatres', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, notify]);

  useEffect(() => {
    loadTheatres();
  }, [loadTheatres]);

  const openNewTheatre = () => {
    setEditingTheatre(null);
    setTheatreForm(INITIAL_THEATRE);
    setTheatreModal(true);
  };

  const openEditTheatre = (t) => {
    setEditingTheatre(t);
    setTheatreForm({
      name: t.name || '',
      city: t.city || '',
      address: t.address || '',
      pincode: t.pincode || '',
      phone: t.phone || '',
      amenities: (t.amenities || []).join(', '),
      isActive: t.isActive !== false,
    });
    setTheatreModal(true);
  };

  const handleSaveTheatre = async (e) => {
    e.preventDefault();
    setSavingTheatre(true);
    try {
      if (editingTheatre) {
        await theatreService.updateTheatre(editingTheatre._id, theatreForm);
        notify('Theatre updated successfully', 'success');
      } else {
        await theatreService.createTheatre(theatreForm);
        notify('Theatre created successfully', 'success');
      }
      setTheatreModal(false);
      await loadTheatres();
      await refreshCities();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to save theatre', 'error');
    } finally {
      setSavingTheatre(false);
    }
  };

  const openScreenManager = (theatre, screen = null) => {
    setScreenModalTheatre(theatre);
    setEditingScreen(screen);
    if (screen) {
      setScreenForm({
        name: screen.name || '',
        screenType: screen.screenType || '2D',
        rows: String(screen.rows || 8),
        columns: String(screen.columns || 12),
        regularPrice: String(screen.categoryPricing?.regular ?? 180),
        premiumPrice: String(screen.categoryPricing?.premium ?? 280),
        vipPrice: String(screen.categoryPricing?.vip ?? 420),
        vipRows: '',
        premiumRows: '',
        unavailableSeats: '',
      });
    } else {
      setScreenForm(INITIAL_SCREEN);
    }
  };

  const handleSaveScreen = async (e) => {
    e.preventDefault();
    if (!screenModalTheatre) return;
    setSavingScreen(true);

    const payload = {
      name: screenForm.name,
      screenType: screenForm.screenType,
      rows: Number(screenForm.rows),
      columns: Number(screenForm.columns),
      categoryPricing: {
        regular: Number(screenForm.regularPrice),
        premium: Number(screenForm.premiumPrice),
        vip: Number(screenForm.vipPrice),
      },
      vipRows: screenForm.vipRows
        ? screenForm.vipRows.split(',').map((s) => s.trim()).filter(Boolean)
        : [],
      premiumRows: screenForm.premiumRows
        ? screenForm.premiumRows.split(',').map((s) => s.trim()).filter(Boolean)
        : [],
      unavailableSeats: screenForm.unavailableSeats
        ? screenForm.unavailableSeats.split(',').map((s) => s.trim()).filter(Boolean)
        : [],
    };

    try {
      if (editingScreen) {
        await theatreService.updateScreen(screenModalTheatre._id, editingScreen._id, payload);
        notify('Screen updated successfully', 'success');
      } else {
        await theatreService.createScreen(screenModalTheatre._id, payload);
        notify('Screen added successfully', 'success');
      }
      setScreenModalTheatre(null);
      await loadTheatres();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to save screen', 'error');
    } finally {
      setSavingScreen(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.type === 'theatre') {
        await theatreService.deleteTheatre(deleteTarget.id);
        notify('Theatre deleted successfully', 'success');
      } else {
        await theatreService.deleteScreen(deleteTarget.theatreId, deleteTarget.id);
        notify('Screen deleted successfully', 'success');
      }
      setDeleteTarget(null);
      await loadTheatres();
    } catch (err) {
      notify(err.response?.data?.message || 'Delete operation failed', 'error');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              Theatres & Screens
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Manage cinema locations, auditoriums, seat capacities, and category pricing.
            </p>
          </div>
          <Button onClick={openNewTheatre} className="gap-2 self-start">
            <Plus size={16} />
            <span>Add Theatre</span>
          </Button>
        </div>

        <div className="glass rounded-2xl p-4 border border-white/10">
          <SearchBar
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search theatres by name, city, or address..."
            className="max-w-md"
          />
        </div>

        {loading ? (
          <div className="py-20 flex justify-center">
            <Loader size="lg" text="Loading theatres..." />
          </div>
        ) : (
          <div className="space-y-4">
            {theatres.map((theatre) => (
              <div key={theatre._id} className="cinema-card rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-white/10 pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-xl font-bold text-white">{theatre.name}</h3>
                      <Badge variant="primary">{theatre.city}</Badge>
                      <Badge variant={theatre.isActive ? 'success' : 'danger'}>
                        {theatre.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-400 flex items-center gap-1.5">
                      <MapPin size={14} className="text-rose-400" />
                      {theatre.address} {theatre.pincode ? `- ${theatre.pincode}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => openScreenManager(theatre)}
                      className="gap-1.5"
                    >
                      <Monitor size={14} />
                      <span>Add Screen</span>
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => openEditTheatre(theatre)}>
                      <Edit2 size={14} />
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() =>
                        setDeleteTarget({ type: 'theatre', id: theatre._id, label: theatre.name })
                      }
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>

                {/* Screens Grid */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                    Configured Screens ({(theatre.screens || []).length})
                  </h4>
                  {(theatre.screens || []).length === 0 ? (
                    <p className="text-xs text-slate-500 italic">
                      No screens configured yet. Click "Add Screen" to set up seating layout and pricing.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {theatre.screens.map((scr) => (
                        <div
                          key={scr._id}
                          className="p-4 rounded-xl bg-slate-900/80 border border-white/10 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-sm text-white">{scr.name}</span>
                            <Badge variant="info">{scr.screenType}</Badge>
                          </div>
                          <p className="text-xs text-slate-400">
                            {scr.rows} Rows × {scr.columns} Cols •{' '}
                            <span className="text-slate-200 font-semibold">
                              {scr.totalSeats} Seats
                            </span>
                          </p>
                          <div className="flex flex-wrap gap-2 text-[11px] text-slate-300">
                            <span>Reg: ₹{scr.categoryPricing?.regular}</span>
                            <span>• Prem: ₹{scr.categoryPricing?.premium}</span>
                            <span>• VIP: ₹{scr.categoryPricing?.vip}</span>
                          </div>
                          <div className="flex justify-end gap-2 pt-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openScreenManager(theatre, scr)}
                            >
                              <Edit2 size={12} />
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() =>
                                setDeleteTarget({
                                  type: 'screen',
                                  id: scr._id,
                                  theatreId: theatre._id,
                                  label: scr.name,
                                })
                              }
                            >
                              <Trash2 size={12} />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Theatre Modal */}
      <Modal
        isOpen={theatreModal}
        onClose={() => setTheatreModal(false)}
        title={editingTheatre ? `Edit Theatre: ${editingTheatre.name}` : 'Add New Theatre'}
        size="lg"
      >
        <form onSubmit={handleSaveTheatre} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Theatre Name"
              value={theatreForm.name}
              onChange={(e) => setTheatreForm({ ...theatreForm, name: e.target.value })}
              required
            />
            <Input
              label="City"
              value={theatreForm.city}
              onChange={(e) => setTheatreForm({ ...theatreForm, city: e.target.value })}
              placeholder="Mumbai"
              required
            />
          </div>

          <Input
            label="Full Address"
            value={theatreForm.address}
            onChange={(e) => setTheatreForm({ ...theatreForm, address: e.target.value })}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Pincode"
              value={theatreForm.pincode}
              onChange={(e) => setTheatreForm({ ...theatreForm, pincode: e.target.value })}
            />
            <Input
              label="Contact Phone"
              value={theatreForm.phone}
              onChange={(e) => setTheatreForm({ ...theatreForm, phone: e.target.value })}
            />
          </div>

          <Input
            label="Amenities (comma separated)"
            value={theatreForm.amenities}
            onChange={(e) => setTheatreForm({ ...theatreForm, amenities: e.target.value })}
          />

          <label className="flex items-center gap-2 text-sm text-slate-200">
            <input
              type="checkbox"
              checked={theatreForm.isActive}
              onChange={(e) => setTheatreForm({ ...theatreForm, isActive: e.target.checked })}
              className="rounded border-slate-600 bg-slate-800 text-rose-600"
            />
            <span>Theatre is active for show scheduling</span>
          </label>

          <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
            <Button variant="outline" onClick={() => setTheatreModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingTheatre}>
              {savingTheatre ? 'Saving...' : editingTheatre ? 'Update Theatre' : 'Create Theatre'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Screen Modal */}
      <Modal
        isOpen={Boolean(screenModalTheatre)}
        onClose={() => setScreenModalTheatre(null)}
        title={
          editingScreen
            ? `Edit Screen: ${editingScreen.name}`
            : `Add Screen to ${screenModalTheatre?.name}`
        }
        size="lg"
      >
        <form onSubmit={handleSaveScreen} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Screen Name"
              value={screenForm.name}
              onChange={(e) => setScreenForm({ ...screenForm, name: e.target.value })}
              placeholder="Screen 1 - IMAX"
              required
            />
            <Select
              label="Screen Format"
              value={screenForm.screenType}
              onChange={(e) => setScreenForm({ ...screenForm, screenType: e.target.value })}
              options={[
                { value: '2D', label: '2D' },
                { value: '3D', label: '3D' },
                { value: 'IMAX', label: 'IMAX' },
                { value: '4DX', label: '4DX' },
                { value: 'Dolby', label: 'Dolby Atmos' },
              ]}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Rows (1 - 26)"
              type="number"
              min="1"
              max="26"
              value={screenForm.rows}
              onChange={(e) => setScreenForm({ ...screenForm, rows: e.target.value })}
              required
            />
            <Input
              label="Columns (1 - 30)"
              type="number"
              min="1"
              max="30"
              value={screenForm.columns}
              onChange={(e) => setScreenForm({ ...screenForm, columns: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Input
              label="Regular Price (₹)"
              type="number"
              min="0"
              value={screenForm.regularPrice}
              onChange={(e) => setScreenForm({ ...screenForm, regularPrice: e.target.value })}
              required
            />
            <Input
              label="Premium Price (₹)"
              type="number"
              min="0"
              value={screenForm.premiumPrice}
              onChange={(e) => setScreenForm({ ...screenForm, premiumPrice: e.target.value })}
              required
            />
            <Input
              label="VIP Price (₹)"
              type="number"
              min="0"
              value={screenForm.vipPrice}
              onChange={(e) => setScreenForm({ ...screenForm, vipPrice: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Custom Premium Rows (optional)"
              value={screenForm.premiumRows}
              onChange={(e) => setScreenForm({ ...screenForm, premiumRows: e.target.value })}
              placeholder="e.g. D, E, F"
            />
            <Input
              label="Custom VIP Rows (optional)"
              value={screenForm.vipRows}
              onChange={(e) => setScreenForm({ ...screenForm, vipRows: e.target.value })}
              placeholder="e.g. G, H"
            />
          </div>

          <Input
            label="Blocked / Unavailable Seats (optional)"
            value={screenForm.unavailableSeats}
            onChange={(e) => setScreenForm({ ...screenForm, unavailableSeats: e.target.value })}
            placeholder="e.g. A1, A12"
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
            <Button variant="outline" onClick={() => setScreenModalTheatre(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingScreen}>
              {savingScreen ? 'Saving...' : editingScreen ? 'Update Screen' : 'Create Screen'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.type === 'theatre' ? 'Theatre' : 'Screen'}?`}
        message={`Are you sure you want to delete "${deleteTarget?.label}"?`}
        confirmText="Confirm Delete"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
};

export default ManageTheatres;
