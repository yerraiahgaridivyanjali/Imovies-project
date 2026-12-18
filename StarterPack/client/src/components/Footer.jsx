import React from 'react';
import { Link } from 'react-router-dom';
import { Film, Mail, Phone, MapPin, ShieldCheck } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="border-t border-white/10 bg-[#05070e] text-slate-400 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-rose-600 to-violet-600 flex items-center justify-center">
                <Film size={20} className="text-white" />
              </div>
              <span className="text-xl font-extrabold text-white tracking-tight">IMOVIES</span>
            </div>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              Your premier destination for cinematic experiences. Browse currently playing blockbusters,
              reserve your favorite seats with live layouts, pay securely with Razorpay, and scan instant
              QR e-tickets at the theatre.
            </p>
            <div className="flex items-center gap-2 text-xs text-emerald-400">
              <ShieldCheck size={15} />
              <span>256-bit Secured Payments & Tamper-Proof QR Ticketing</span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-slate-200 mb-4">
              Quick Links
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/" className="hover:text-rose-400 transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/movies" className="hover:text-rose-400 transition-colors">
                  All Movies
                </Link>
              </li>
              <li>
                <Link to="/theatres" className="hover:text-rose-400 transition-colors">
                  Theatres & Showtimes
                </Link>
              </li>
              <li>
                <Link to="/my-bookings" className="hover:text-rose-400 transition-colors">
                  My Bookings
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-slate-200 mb-4">
              Contact Support
            </h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-center gap-2.5">
                <Mail size={15} className="text-rose-400 shrink-0" />
                <span>support@imovies.com</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone size={15} className="text-rose-400 shrink-0" />
                <span>+91 1800-419-2026</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin size={15} className="text-rose-400 shrink-0 mt-0.5" />
                <span>IMOVIES Entertainment HQ, Lower Parel, Mumbai 400013</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/5 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} IMOVIES Movie Ticket Booking System. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link to="/movies?status=now_showing" className="hover:text-slate-300">
              Now Showing
            </Link>
            <Link to="/movies?status=upcoming" className="hover:text-slate-300">
              Upcoming
            </Link>
            <Link to="/login" className="hover:text-slate-300">
              Account Access
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
