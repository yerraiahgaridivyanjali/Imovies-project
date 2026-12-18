import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Film,
  MapPin,
  Ticket,
  User as UserIcon,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Clapperboard,
  Home,
} from 'lucide-react';
import Button from './Button';

const Navbar = ({ onToggleSidebar }) => {
  const { user, logout, selectedCity, setSelectedCity, cities, notify } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    notify('Signed out successfully', 'info');
    setMobileMenuOpen(false);
    navigate('/');
  };

  const navItems = [
    { label: 'Home', to: '/', icon: Home, end: true },
    { label: 'Movies', to: '/movies', icon: Film },
    { label: 'Theatres', to: '/theatres', icon: Clapperboard },
    { label: 'My Bookings', to: '/my-bookings', icon: Ticket },
  ];

  const linkClass = ({ isActive }) =>
    `flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
      isActive
        ? 'text-white bg-rose-600/15 border border-rose-500/30 text-rose-300'
        : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
    }`;

  return (
    <header className="glass border-b border-white/10 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between gap-4">
          {/* Left: Brand & Optional Sidebar Toggle */}
          <div className="flex items-center gap-3">
            {onToggleSidebar && (
              <button
                onClick={onToggleSidebar}
                className="md:hidden text-slate-300 hover:text-white p-1.5 rounded-lg hover:bg-slate-800"
                aria-label="Toggle sidebar"
              >
                <Menu size={20} />
              </button>
            )}

            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-rose-600 to-violet-600 flex items-center justify-center shadow-lg shadow-rose-600/30 group-hover:scale-105 transition-transform">
                <Film size={20} className="text-white" />
              </div>
              <div className="flex flex-col leading-none">
                <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-white via-rose-200 to-violet-300 bg-clip-text text-transparent">
                  IMOVIES
                </span>
                <span className="text-[10px] tracking-[0.22em] text-rose-400 font-semibold uppercase">
                  Cinema Tickets
                </span>
              </div>
            </Link>
          </div>

          {/* Center: Desktop Nav Links */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
                  <Icon size={16} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
            {user?.role === 'admin' && (
              <NavLink to="/admin" className={linkClass}>
                <ShieldCheck size={16} className="text-amber-400" />
                <span>Admin Panel</span>
              </NavLink>
            )}
          </nav>

          {/* Right: City Picker & Auth */}
          <div className="hidden md:flex items-center gap-3">
            <div className="relative flex items-center bg-slate-900/90 border border-slate-700/80 rounded-xl px-3 py-1.5">
              <MapPin size={15} className="text-rose-400 mr-1.5 shrink-0" />
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                aria-label="Select City"
                className="bg-transparent text-xs font-medium text-slate-200 focus:outline-none cursor-pointer pr-2"
              >
                <option value="All Cities" className="bg-slate-900 text-slate-100">
                  All Cities
                </option>
                {cities.map((c) => (
                  <option key={c} value={c} className="bg-slate-900 text-slate-100">
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {user ? (
              <div className="flex items-center gap-2.5">
                <Link
                  to="/profile"
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800/70 border border-slate-700/70 hover:border-rose-500/40 transition-colors"
                >
                  <div className="h-6 w-6 rounded-full bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-300 text-xs font-bold">
                    {user.name ? user.name[0].toUpperCase() : <UserIcon size={12} />}
                  </div>
                  <span className="text-xs font-semibold text-slate-200 max-w-[110px] truncate">
                    {user.name}
                  </span>
                </Link>
                <Button variant="outline" size="sm" onClick={handleLogout} className="gap-1.5">
                  <LogOut size={14} />
                  <span>Logout</span>
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Login
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary" size="sm">
                    Sign Up
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800"
            aria-label="Toggle mobile menu"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#0b1020] px-4 py-4 space-y-3">
          <div className="flex items-center gap-2 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2">
            <MapPin size={16} className="text-rose-400 shrink-0" />
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="bg-transparent text-sm text-slate-200 w-full focus:outline-none"
            >
              <option value="All Cities" className="bg-slate-900">
                All Cities
              </option>
              {cities.map((c) => (
                <option key={c} value={c} className="bg-slate-900">
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={linkClass}
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
            {user?.role === 'admin' && (
              <NavLink
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className={linkClass}
              >
                <ShieldCheck size={16} className="text-amber-400" />
                <span>Admin Panel</span>
              </NavLink>
            )}
          </div>

          <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
            {user ? (
              <>
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-sm font-medium text-slate-200 flex items-center gap-2"
                >
                  <UserIcon size={16} className="text-rose-400" />
                  <span>{user.name}</span>
                </Link>
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  Logout
                </Button>
              </>
            ) : (
              <div className="flex gap-2 w-full">
                <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="flex-1">
                  <Button variant="outline" size="sm" className="w-full">
                    Login
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setMobileMenuOpen(false)} className="flex-1">
                  <Button variant="primary" size="sm" className="w-full">
                    Sign Up
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
