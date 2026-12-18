import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Film,
  Building2,
  CalendarClock,
  Ticket,
  QrCode,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';

const AdminSidebar = ({ isOpen, onClose }) => {
  const navItems = [
    { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
    { label: 'Manage Movies', to: '/admin/movies', icon: Film },
    { label: 'Theatres & Screens', to: '/admin/theatres', icon: Building2 },
    { label: 'Showtimes', to: '/admin/shows', icon: CalendarClock },
    { label: 'Bookings', to: '/admin/bookings', icon: Ticket },
    { label: 'QR Ticket Scanner', to: '/admin/verify-tickets', icon: QrCode },
  ];

  return (
    <aside
      className={`fixed md:sticky top-[65px] left-0 h-[calc(100vh-65px)] w-64 glass border-r border-white/10 transition-transform duration-300 z-30 md:translate-x-0 ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="p-5 flex flex-col h-full justify-between">
        <div className="space-y-6">
          <div className="px-3 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center gap-2.5">
            <ShieldCheck size={18} className="text-amber-400 shrink-0" />
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                Admin Console
              </p>
              <p className="text-[11px] text-slate-400">IMOVIES Management</p>
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-gradient-to-r from-rose-600/20 to-violet-600/20 text-white border border-rose-500/35 shadow-sm'
                        : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                    }`
                  }
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-white/10 pt-4">
          <Link
            to="/"
            className="flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors"
          >
            <span>Customer Storefront</span>
            <ExternalLink size={14} />
          </Link>
        </div>
      </div>
    </aside>
  );
};

export default AdminSidebar;
