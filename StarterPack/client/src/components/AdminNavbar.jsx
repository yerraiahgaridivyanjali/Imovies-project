import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Film, Menu, LogOut, ExternalLink } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Button from './Button';

const AdminNavbar = ({ onToggleSidebar }) => {
  const { user, logout, notify } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    notify('Signed out from Admin Console', 'info');
    navigate('/login');
  };

  return (
    <header className="glass border-b border-white/10 sticky top-0 z-40 h-[65px] px-4 sm:px-6 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="md:hidden text-slate-300 hover:text-white p-1.5 rounded-lg hover:bg-slate-800"
          aria-label="Toggle admin sidebar"
        >
          <Menu size={20} />
        </button>

        <Link to="/admin" className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-rose-600 to-violet-600 flex items-center justify-center shadow-lg shadow-rose-600/25">
            <Film size={18} className="text-white" />
          </div>
          <div>
            <span className="text-lg font-extrabold text-white tracking-tight">IMOVIES</span>
            <span className="ml-2 text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
              Admin
            </span>
          </div>
        </Link>
      </div>

      <div className="flex items-center gap-3">
        <Link
          to="/"
          className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-rose-400 px-3 py-1.5 rounded-lg hover:bg-slate-800/70 transition-colors"
        >
          <ExternalLink size={14} />
          <span>View Site</span>
        </Link>

        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/70 border border-white/10">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span className="text-xs font-semibold text-slate-200">{user?.name}</span>
        </div>

        <Button variant="outline" size="sm" onClick={handleLogout} className="gap-1.5">
          <LogOut size={14} />
          <span className="hidden sm:inline">Logout</span>
        </Button>
      </div>
    </header>
  );
};

export default AdminNavbar;
