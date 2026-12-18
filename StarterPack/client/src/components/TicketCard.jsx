import React, { useState } from 'react';
import { Download, Calendar, Clock, MapPin, CheckCircle2, QrCode } from 'lucide-react';
import { resolveAssetUrl } from '../services/api';
import { bookingService } from '../services/bookingService';
import { useAuth } from '../context/AuthContext';
import Badge from './Badge';
import Button from './Button';

const TicketCard = ({ booking }) => {
  const { notify } = useAuth();
  const [downloading, setDownloading] = useState(false);

  if (!booking) return null;

  const isConfirmed = booking.bookingStatus === 'confirmed' && booking.paymentStatus === 'paid';
  const formattedDate = booking.dateStr
    ? new Date(`${booking.dateStr}T00:00:00`).toLocaleDateString('en-IN', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '';

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await bookingService.downloadTicket(booking._id, booking.bookingCode);
      notify('PDF E-Ticket downloaded!', 'success');
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to download PDF ticket', 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="cinema-card rounded-3xl overflow-hidden border border-white/15 shadow-2xl">
      {/* Ticket Top Strip */}
      <div className="bg-gradient-to-r from-rose-600/20 via-violet-600/20 to-slate-900 px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[11px] uppercase tracking-widest text-rose-300 font-bold">
            IMOVIES DIGITAL E-TICKET
          </span>
          <p className="text-lg font-extrabold text-white font-mono tracking-wide">
            {booking.bookingCode}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={isConfirmed ? 'success' : booking.bookingStatus === 'cancelled' ? 'danger' : 'warning'}>
            {booking.bookingStatus?.toUpperCase()}
          </Badge>
          <Badge variant={booking.paymentStatus === 'paid' ? 'info' : 'secondary'}>
            {booking.paymentStatus?.toUpperCase()}
          </Badge>
          {booking.ticketVerified && (
            <Badge variant="primary" className="gap-1">
              <CheckCircle2 size={12} />
              SCANNED / USED
            </Badge>
          )}
        </div>
      </div>

      {/* Ticket Content */}
      <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        <div className="md:col-span-2 space-y-5">
          <div className="flex items-start gap-4">
            {booking.movie?.posterUrl && (
              <img
                src={resolveAssetUrl(booking.movie.posterUrl)}
                alt={booking.movie.title}
                className="w-20 h-28 object-cover rounded-xl border border-white/10 shrink-0"
              />
            )}
            <div>
              <h2 className="text-2xl font-extrabold text-white">{booking.movie?.title}</h2>
              <p className="text-xs text-slate-400 mt-1">
                {booking.movie?.certificate || 'UA'} • {booking.movie?.duration || '--'} mins •{' '}
                {(booking.movie?.language || []).join(', ')}
              </p>
              <p className="text-sm text-rose-300 font-semibold mt-2 flex items-center gap-1.5">
                <MapPin size={14} />
                {booking.theatre?.name} ({booking.screen?.name})
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                {booking.theatre?.address}, {booking.theatre?.city}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-dashed border-white/15">
            <div>
              <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
                Date & Time
              </span>
              <span className="text-sm font-bold text-white flex items-center gap-1.5 mt-1">
                <Calendar size={14} className="text-rose-400" />
                {formattedDate}
              </span>
              <span className="text-xs text-slate-300 flex items-center gap-1.5 mt-0.5">
                <Clock size={13} className="text-rose-400" />
                {booking.showTime}
              </span>
            </div>

            <div>
              <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
                Seats ({booking.totalSeats})
              </span>
              <div className="flex flex-wrap gap-1 mt-1">
                {(booking.seatNumbers || []).map((seat) => (
                  <span
                    key={seat}
                    className="px-2 py-0.5 text-xs font-bold rounded bg-slate-800 text-rose-300 border border-rose-500/30"
                  >
                    {seat}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
                Amount Paid
              </span>
              <span className="text-lg font-extrabold text-emerald-400 mt-1 block">
                ₹{Number(booking.totalAmount || 0).toFixed(2)}
              </span>
              <span className="text-[11px] text-slate-400">
                Incl. ₹{Number(booking.convenienceFee || 0).toFixed(2)} fee
              </span>
            </div>
          </div>
        </div>

        {/* Right: QR Code & Download */}
        <div className="flex flex-col items-center justify-center bg-slate-900/70 rounded-2xl p-5 border border-white/10 space-y-3">
          {isConfirmed && booking.qrCodeImage ? (
            <>
              <div className="bg-white p-2.5 rounded-xl shadow-lg">
                <img
                  src={booking.qrCodeImage}
                  alt={`QR Ticket ${booking.bookingCode}`}
                  className="w-36 h-36 object-contain"
                />
              </div>
              <p className="text-[11px] text-slate-400 text-center">
                Scan this QR code at the theatre entrance
              </p>
              <Button
                onClick={handleDownload}
                disabled={downloading}
                variant="primary"
                size="sm"
                className="w-full gap-1.5"
              >
                <Download size={14} />
                <span>{downloading ? 'Generating PDF...' : 'Download Ticket'}</span>
              </Button>
            </>
          ) : (
            <div className="text-center py-6 space-y-2">
              <QrCode size={42} className="mx-auto text-slate-600" />
              <p className="text-xs text-slate-400">
                QR E-Ticket is generated after payment confirmation.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TicketCard;
