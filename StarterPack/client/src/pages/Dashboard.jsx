import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Film, Ticket, Clapperboard, ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import { bookingService } from '../services/bookingService';

const Dashboard = () => {
  const { user } = useAuth();
  const [recentBookings, setRecentBookings] = useState([]);

  useEffect(() => {
    bookingService
      .getMyBookings({ filter: 'all' })
      .then((res) => setRecentBookings((res.data || []).slice(0, 3)))
      .catch(() => {});
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              Hello, {user?.name}!
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Welcome to your IMOVIES account workspace.
            </p>
          </div>
          {user?.role === 'admin' && (
            <Link to="/admin">
              <Button className="gap-2">
                <ShieldCheck size={16} />
                <span>Open Admin Console</span>
              </Button>
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Link to="/movies" className="cinema-card rounded-2xl p-6 hover:border-rose-500/40 transition-all">
            <Film className="text-rose-400 mb-3" size={26} />
            <h3 className="text-lg font-bold text-white">Browse Movies</h3>
            <p className="text-xs text-slate-400 mt-1">Explore now showing and upcoming films.</p>
          </Link>
          <Link to="/theatres" className="cinema-card rounded-2xl p-6 hover:border-violet-500/40 transition-all">
            <Clapperboard className="text-violet-400 mb-3" size={26} />
            <h3 className="text-lg font-bold text-white">Theatres & Showtimes</h3>
            <p className="text-xs text-slate-400 mt-1">Find screens and showtimes in your city.</p>
          </Link>
          <Link to="/my-bookings" className="cinema-card rounded-2xl p-6 hover:border-emerald-500/40 transition-all">
            <Ticket className="text-emerald-400 mb-3" size={26} />
            <h3 className="text-lg font-bold text-white">My Tickets</h3>
            <p className="text-xs text-slate-400 mt-1">View QR codes and download PDF passes.</p>
          </Link>
        </div>

        <Card title="Recent Bookings" subtitle="Your latest cinema ticket reservations">
          {recentBookings.length === 0 ? (
            <div className="py-6 text-center space-y-3">
              <p className="text-sm text-slate-400">You have no recent bookings yet.</p>
              <Link to="/movies">
                <Button size="sm">Book Your First Movie</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {recentBookings.map((b) => (
                <div
                  key={b._id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-900/70 border border-white/5"
                >
                  <div>
                    <p className="font-bold text-white">{b.movie?.title}</p>
                    <p className="text-xs text-slate-400">
                      {b.theatre?.name} • {b.dateStr} at {b.showTime} • Seats: {(b.seatNumbers || []).join(', ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={b.bookingStatus === 'confirmed' ? 'success' : 'warning'}>
                      {b.bookingStatus}
                    </Badge>
                    <Link
                      to={`/bookings/${b._id}`}
                      className="text-xs font-semibold text-rose-400 hover:underline inline-flex items-center gap-1"
                    >
                      Details <ArrowRight size={13} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
