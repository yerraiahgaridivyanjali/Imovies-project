import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Film,
  Building2,
  CalendarClock,
  Ticket,
  IndianRupee,
  TrendingUp,
  Star,
  QrCode,
  ArrowRight,
} from 'lucide-react';
import AdminLayout from '../layouts/AdminLayout';
import StatsCard from '../components/StatsCard';
import Card from '../components/Card';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Loader from '../components/Loader';
import { adminService } from '../services/adminService';
import { resolveAssetUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

const AdminDashboard = () => {
  const { notify } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hoveredDay, setHoveredDay] = useState(null);

  useEffect(() => {
    const fetchDashboard = async () => {
      setLoading(true);
      try {
        const res = await adminService.getDashboard();
        setData(res.data);
      } catch (err) {
        notify(err.response?.data?.message || 'Failed to load admin analytics', 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, [notify]);

  const stats = data?.stats || {};
  const revenueTrend = data?.revenueTrend || [];
  const topMovies = data?.topRevenueMovies || [];
  const recentBookings = data?.recentBookings || [];
  const popularMovies = data?.popularMovies || [];

  const maxDailyRevenue = Math.max(100, ...revenueTrend.map((d) => d.revenue || 0));
  const maxMovieRevenue = Math.max(100, ...topMovies.map((m) => m.revenue || 0));

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              Administrator Dashboard
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Real-time overview of IMOVIES sales, occupancy, theatres, and bookings.
            </p>
          </div>
          <Link
            to="/admin/verify-tickets"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-violet-600 text-white text-sm font-semibold shadow-lg shadow-rose-600/25 hover:opacity-95 transition-opacity self-start"
          >
            <QrCode size={17} />
            <span>Open QR Scanner</span>
          </Link>
        </div>

        {loading ? (
          <div className="py-24 flex justify-center">
            <Loader size="lg" text="Loading analytics..." />
          </div>
        ) : (
          <>
            {/* KPI Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              <StatsCard
                title="Total Revenue"
                value={`₹${Number(stats.totalRevenue || 0).toLocaleString('en-IN')}`}
                subtitle={`${stats.totalTicketsSold || 0} tickets sold`}
                icon={IndianRupee}
                accent="emerald"
              />
              <StatsCard
                title="Total Bookings"
                value={stats.totalBookings || 0}
                subtitle={`${stats.confirmedBookings || 0} confirmed • ${stats.cancelledBookings || 0} cancelled`}
                icon={Ticket}
                accent="rose"
              />
              <StatsCard
                title="Registered Customers"
                value={stats.totalUsers || 0}
                subtitle="Active customer accounts"
                icon={Users}
                accent="sky"
              />
              <StatsCard
                title="Movies Catalog"
                value={stats.totalMovies || 0}
                subtitle="Now showing & upcoming"
                icon={Film}
                accent="violet"
              />
              <StatsCard
                title="Partner Theatres"
                value={stats.totalTheatres || 0}
                subtitle="Across active cities"
                icon={Building2}
                accent="amber"
              />
              <StatsCard
                title="Total Shows"
                value={stats.totalShows || 0}
                subtitle="Scheduled & completed"
                icon={CalendarClock}
                accent="rose"
              />
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* 7-Day Revenue Trend Interactive Chart */}
              <Card
                className="lg:col-span-7"
                title="7-Day Revenue & Ticket Sales"
                subtitle="Daily confirmed payment revenue across all theatres"
              >
                <div className="space-y-4">
                  <div className="h-56 flex items-end justify-between gap-2 sm:gap-4 pt-6 pb-2 px-2 bg-slate-950/50 rounded-xl border border-white/5">
                    {revenueTrend.map((day) => {
                      const heightPct = Math.max(8, Math.round((day.revenue / maxDailyRevenue) * 100));
                      const isHovered = hoveredDay?.date === day.date;
                      return (
                        <div
                          key={day.date}
                          onMouseEnter={() => setHoveredDay(day)}
                          onMouseLeave={() => setHoveredDay(null)}
                          className="flex-1 flex flex-col items-center justify-end h-full group cursor-pointer"
                        >
                          <span className="text-[10px] font-bold text-slate-400 mb-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            ₹{day.revenue}
                          </span>
                          <div className="w-full max-w-[44px] h-40 flex items-end justify-center">
                            <div
                              style={{ height: `${heightPct}%` }}
                              className={`w-full rounded-t-lg transition-all duration-300 ${
                                isHovered
                                  ? 'bg-gradient-to-t from-rose-600 to-amber-400 shadow-lg shadow-rose-600/30'
                                  : 'bg-gradient-to-t from-rose-600/80 to-violet-500/80'
                              }`}
                            />
                          </div>
                          <span className="text-[11px] text-slate-400 font-medium mt-2">
                            {day.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-400 px-1">
                    {hoveredDay ? (
                      <span className="text-slate-200 font-semibold">
                        {hoveredDay.label}: ₹{hoveredDay.revenue.toLocaleString('en-IN')} ({hoveredDay.bookings} bookings, {hoveredDay.tickets} tickets)
                      </span>
                    ) : (
                      <span>Hover any bar to inspect daily revenue and ticket volume</span>
                    )}
                    <TrendingUp size={15} className="text-emerald-400" />
                  </div>
                </div>
              </Card>

              {/* Top Revenue Movies Bar Chart */}
              <Card
                className="lg:col-span-5"
                title="Top Revenue Movies"
                subtitle="Box office performance on IMOVIES"
              >
                {topMovies.length === 0 ? (
                  <p className="text-sm text-slate-400 py-10 text-center">
                    Confirmed ticket revenue data will appear here once bookings are paid.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {topMovies.map((item) => {
                      const pct = Math.max(6, Math.round((item.revenue / maxMovieRevenue) * 100));
                      return (
                        <div key={item._id} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-slate-200 truncate pr-2">
                              {item.title}
                            </span>
                            <span className="text-emerald-400 font-bold shrink-0">
                              ₹{Number(item.revenue).toLocaleString('en-IN')} ({item.ticketsSold} tix)
                            </span>
                          </div>
                          <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                            <div
                              style={{ width: `${pct}%` }}
                              className="h-full rounded-full bg-gradient-to-r from-rose-500 to-violet-500"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>

            {/* Bottom Section: Recent Bookings & Popular Movies */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8">
                <Card
                  title="Recent Bookings"
                  subtitle="Latest transactions across all theatres"
                  footer={
                    <Link
                      to="/admin/bookings"
                      className="text-xs font-semibold text-rose-400 hover:underline inline-flex items-center gap-1"
                    >
                      View All Bookings <ArrowRight size={13} />
                    </Link>
                  }
                >
                  <Table
                    headers={['Booking ID', 'Customer', 'Movie', 'Seats', 'Amount', 'Status']}
                    data={recentBookings}
                    emptyMessage="No bookings recorded yet."
                    renderRow={(b) => (
                      <tr key={b._id} className="hover:bg-slate-800/30 text-xs">
                        <td className="px-4 py-3 font-mono font-bold text-rose-300 whitespace-nowrap">
                          {b.bookingCode}
                        </td>
                        <td className="px-4 py-3 text-slate-200">{b.user?.name || 'Guest'}</td>
                        <td className="px-4 py-3 text-slate-200 font-semibold">
                          {b.movie?.title}
                        </td>
                        <td className="px-4 py-3 text-slate-300">
                          {(b.seatNumbers || []).join(', ')}
                        </td>
                        <td className="px-4 py-3 font-bold text-emerald-400">
                          ₹{Number(b.totalAmount || 0).toFixed(0)}
                        </td>
                        <td className="px-4 py-3">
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
                        </td>
                      </tr>
                    )}
                  />
                </Card>
              </div>

              <div className="lg:col-span-4">
                <Card title="Popular Movies" subtitle="Highest audience demand & ratings">
                  <div className="space-y-3">
                    {popularMovies.map((m) => (
                      <div
                        key={m._id}
                        className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-900/70 border border-white/5"
                      >
                        <img
                          src={resolveAssetUrl(m.posterUrl)}
                          alt={m.title}
                          className="w-11 h-16 object-cover rounded-lg border border-white/10 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-white truncate">{m.title}</p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {(m.genre || []).join(', ')}
                          </p>
                          <div className="flex items-center gap-2 mt-1 text-[11px]">
                            <span className="text-amber-400 inline-flex items-center gap-0.5 font-bold">
                              <Star size={11} className="fill-amber-400" />
                              {Number(m.rating || 0).toFixed(1)}
                            </span>
                            <span className="text-slate-500">•</span>
                            <span className="text-rose-300 font-medium">
                              Score: {m.popularityScore || 0}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;
