import React, { useState, useEffect, useCallback } from 'react';
import { Eye, XCircle, Download } from 'lucide-react';
import AdminLayout from '../layouts/AdminLayout';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';
import SearchBar from '../components/SearchBar';
import Select from '../components/Select';
import Pagination from '../components/Pagination';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';
import { bookingService } from '../services/bookingService';
import { useAuth } from '../context/AuthContext';

const ManageBookings = () => {
  const { notify } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [search, setSearch] = useState('');
  const [bookingStatus, setBookingStatus] = useState('all');
  const [paymentStatus, setPaymentStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [selectedBooking, setSelectedBooking] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await bookingService.getAllBookings({
        search: search || undefined,
        bookingStatus,
        paymentStatus,
        page,
        limit: 15,
      });
      setBookings(res.data || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to load bookings', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, bookingStatus, paymentStatus, page, notify]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await bookingService.cancelBooking(cancelTarget._id, 'Cancelled by administrator');
      notify(res.message || 'Booking cancelled', 'success');
      setCancelTarget(null);
      await loadBookings();
    } catch (err) {
      notify(err.response?.data?.message || 'Could not cancel booking', 'error');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Booking Management
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Inspect customer bookings, check Razorpay payment statuses, and manage cancellations.
          </p>
        </div>

        <div className="glass rounded-2xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3 items-end border border-white/10">
          <div className="md:col-span-2">
            <SearchBar
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search booking ID, customer name/email, movie..."
            />
          </div>

          <Select
            label="Booking Status"
            value={bookingStatus}
            onChange={(e) => {
              setBookingStatus(e.target.value);
              setPage(1);
            }}
            placeholder="All"
            options={[
              { value: 'all', label: 'All Statuses' },
              { value: 'confirmed', label: 'Confirmed' },
              { value: 'pending', label: 'Pending' },
              { value: 'cancelled', label: 'Cancelled' },
              { value: 'expired', label: 'Expired' },
            ]}
          />

          <Select
            label="Payment Status"
            value={paymentStatus}
            onChange={(e) => {
              setPaymentStatus(e.target.value);
              setPage(1);
            }}
            placeholder="All"
            options={[
              { value: 'all', label: 'All Payments' },
              { value: 'paid', label: 'Paid' },
              { value: 'pending', label: 'Pending' },
              { value: 'failed', label: 'Failed' },
              { value: 'refunded', label: 'Refunded' },
            ]}
          />
        </div>

        {loading ? (
          <div className="py-20 flex justify-center">
            <Loader size="lg" text="Loading bookings..." />
          </div>
        ) : (
          <>
            <Table
              headers={['Booking ID', 'Customer', 'Movie & Theatre', 'Schedule', 'Seats', 'Total', 'Status', 'Actions']}
              data={bookings}
              emptyMessage="No bookings match your search or filters."
              renderRow={(b) => (
                <tr key={b._id} className="hover:bg-slate-800/30 text-xs">
                  <td className="px-4 py-3 font-mono font-bold text-rose-300 whitespace-nowrap">
                    {b.bookingCode}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-white">{b.user?.name}</p>
                    <p className="text-slate-400">{b.user?.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-100">{b.movie?.title}</p>
                    <p className="text-slate-400">
                      {b.theatre?.name} • {b.screen?.name}
                    </p>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-300">
                    <p>{b.dateStr}</p>
                    <p className="text-slate-400">{b.showTime}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-200 font-semibold">
                    {(b.seatNumbers || []).join(', ')}
                  </td>
                  <td className="px-4 py-3 font-bold text-emerald-400 whitespace-nowrap">
                    ₹{Number(b.totalAmount || 0).toFixed(2)}
                  </td>
                  <td className="px-4 py-3 space-y-1">
                    <Badge
                      variant={
                        b.bookingStatus === 'confirmed'
                          ? 'success'
                          : b.bookingStatus === 'cancelled'
                          ? 'danger'
                          : 'warning'
                      }
                    >
                      {b.bookingStatus}
                    </Badge>
                    <div>
                      <Badge variant={b.paymentStatus === 'paid' ? 'info' : 'secondary'}>
                        {b.paymentStatus}
                      </Badge>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedBooking(b)}
                        title="View Details"
                      >
                        <Eye size={13} />
                      </Button>
                      {b.paymentStatus === 'paid' && b.bookingStatus === 'confirmed' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => bookingService.downloadTicket(b._id, b.bookingCode)}
                          title="Download PDF"
                        >
                          <Download size={13} />
                        </Button>
                      )}
                      {b.bookingStatus !== 'cancelled' && !b.ticketVerified && (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => setCancelTarget(b)}
                          title="Cancel Booking"
                        >
                          <XCircle size={13} />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            />

            <Pagination
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={(p) => setPage(p)}
            />
          </>
        )}
      </div>

      {/* Booking Details Modal */}
      <Modal
        isOpen={Boolean(selectedBooking)}
        onClose={() => setSelectedBooking(null)}
        title={`Booking Details — ${selectedBooking?.bookingCode}`}
        size="md"
      >
        {selectedBooking && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 bg-slate-900/70 p-4 rounded-xl border border-white/5">
              <div>
                <span className="text-xs text-slate-400 block">Customer</span>
                <span className="font-bold text-white">{selectedBooking.user?.name}</span>
                <span className="text-xs text-slate-400 block">{selectedBooking.user?.email}</span>
              </div>
              <div>
                <span className="text-xs text-slate-400 block">Movie & Show</span>
                <span className="font-bold text-white">{selectedBooking.movie?.title}</span>
                <span className="text-xs text-slate-400 block">
                  {selectedBooking.dateStr} at {selectedBooking.showTime}
                </span>
              </div>
            </div>

            <div className="space-y-1 text-xs">
              <p className="text-slate-400">
                Theatre: <span className="text-slate-100">{selectedBooking.theatre?.name}</span>
              </p>
              <p className="text-slate-400">
                Seats:{' '}
                <span className="text-rose-300 font-bold">
                  {(selectedBooking.seatNumbers || []).join(', ')}
                </span>
              </p>
              <p className="text-slate-400">
                Total Amount:{' '}
                <span className="text-emerald-400 font-bold">
                  ₹{Number(selectedBooking.totalAmount || 0).toFixed(2)}
                </span>
              </p>
              <p className="text-slate-400">
                Ticket Entry Used:{' '}
                <span className="text-slate-100 font-semibold">
                  {selectedBooking.ticketVerified
                    ? `Yes (${new Date(selectedBooking.verifiedAt).toLocaleString()})`
                    : 'Not yet scanned'}
                </span>
              </p>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        title="Cancel Customer Booking?"
        message={`Cancel booking ${cancelTarget?.bookingCode} for ${cancelTarget?.user?.name}? Reserved seats will be released immediately.`}
        confirmText={cancelling ? 'Cancelling...' : 'Confirm Cancel'}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </AdminLayout>
  );
};

export default ManageBookings;
