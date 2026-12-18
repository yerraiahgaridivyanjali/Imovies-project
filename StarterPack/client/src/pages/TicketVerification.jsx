import React, { useState, useEffect, useRef, useCallback } from 'react';
import jsQR from 'jsqr';
import {
  QrCode,
  Camera,
  CameraOff,
  Upload,
  CheckCircle2,
  XCircle,
  Search,
  RefreshCw,
} from 'lucide-react';
import AdminLayout from '../layouts/AdminLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';
import Badge from '../components/Badge';
import Table from '../components/Table';
import { bookingService } from '../services/bookingService';
import { useAuth } from '../context/AuthContext';

const TicketVerification = () => {
  const { notify } = useAuth();
  const [manualInput, setManualInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState(null);
  const [logs, setLogs] = useState([]);

  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);

  const loadLogs = useCallback(async () => {
    try {
      const res = await bookingService.getVerificationLogs();
      setLogs(res.data || []);
    } catch {
      // Handled gracefully
    }
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const stopCamera = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const verifyPayload = useCallback(
    async (payloadStr) => {
      const trimmed = String(payloadStr || '').trim();
      if (!trimmed) {
        notify('Enter a Booking ID or scan a QR code', 'error');
        return;
      }

      setVerifying(true);
      try {
        const res = await bookingService.verifyTicket({ qrData: trimmed });
        setResult({
          accepted: true,
          message: res.message,
          booking: res.data,
        });
        notify('Ticket verified! Entry approved.', 'success');
      } catch (err) {
        const msg = err.response?.data?.message || 'Ticket verification failed';
        setResult({
          accepted: false,
          message: msg,
          booking: null,
        });
        notify(msg, 'error');
      } finally {
        setVerifying(false);
        loadLogs();
      }
    },
    [notify, loadLogs]
  );

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      notify('Camera access is not supported in this browser. Use image upload or manual code.', 'error');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.setAttribute('playsinline', 'true');
          videoRef.current.play();

          const scanFrame = () => {
            if (!videoRef.current || !canvasRef.current || !streamRef.current) return;
            const video = videoRef.current;
            if (video.readyState === video.HAVE_ENOUGH_DATA) {
              const canvas = canvasRef.current;
              canvas.width = video.videoWidth;
              canvas.height = video.videoHeight;
              const ctx = canvas.getContext('2d');
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const code = jsQR(imageData.data, imageData.width, imageData.height, {
                inversionAttempts: 'dontInvert',
              });
              if (code?.data) {
                stopCamera();
                setManualInput(code.data);
                verifyPayload(code.data);
                return;
              }
            }
            rafRef.current = requestAnimationFrame(scanFrame);
          };

          rafRef.current = requestAnimationFrame(scanFrame);
        }
      }, 150);
    } catch {
      notify('Unable to access camera. Please allow camera permission or upload a QR image.', 'error');
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);
        if (code?.data) {
          setManualInput(code.data);
          verifyPayload(code.data);
        } else {
          notify('No valid QR code found in the uploaded image.', 'error');
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    verifyPayload(manualInput);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              QR Ticket Verification
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Scan customer e-tickets via camera, upload QR screenshots, or validate by Booking ID. Duplicate scans are automatically blocked.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={loadLogs} className="gap-1.5 self-start">
            <RefreshCw size={14} />
            <span>Refresh Logs</span>
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Scanner & Input Controls */}
          <Card
            className="lg:col-span-6"
            title="Scan or Enter Ticket"
            subtitle="Only paid, confirmed, and unused tickets are accepted."
          >
            <div className="space-y-5">
              {/* Camera Viewport */}
              <div className="rounded-2xl bg-slate-950 border border-white/10 overflow-hidden">
                {cameraActive ? (
                  <div className="relative">
                    <video ref={videoRef} className="w-full max-h-64 object-cover" />
                    <canvas ref={canvasRef} className="hidden" />
                    <div className="p-3 bg-slate-900/90 flex items-center justify-between">
                      <span className="text-xs text-emerald-400 font-semibold animate-pulse">
                        Camera active — point at ticket QR code
                      </span>
                      <Button size="sm" variant="danger" onClick={stopCamera} className="gap-1.5">
                        <CameraOff size={14} />
                        <span>Stop Camera</span>
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="p-6 text-center space-y-3">
                    <QrCode size={42} className="mx-auto text-rose-400/80" />
                    <p className="text-xs text-slate-400">
                      Use your webcam to scan a live QR code or upload a QR ticket image.
                    </p>
                    <div className="flex flex-wrap justify-center gap-3">
                      <Button size="sm" onClick={startCamera} className="gap-1.5">
                        <Camera size={14} />
                        <span>Start Camera Scan</span>
                      </Button>

                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-700 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer">
                        <Upload size={14} className="text-violet-400" />
                        <span>Upload QR Image</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleImageUpload}
                        />
                      </label>
                    </div>
                  </div>
                )}
              </div>

              {/* Manual Booking Code / QR Payload */}
              <form onSubmit={handleManualSubmit} className="space-y-3">
                <Input
                  label="Booking ID or Scanned QR Token"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder="e.g. IMV-20261216-8F4A2B or IMV1...."
                  required
                />
                <Button type="submit" disabled={verifying} className="w-full gap-2">
                  <Search size={16} />
                  <span>{verifying ? 'Verifying Authenticity...' : 'Verify & Mark Ticket Used'}</span>
                </Button>
              </form>
            </div>
          </Card>

          {/* Verification Result Card */}
          <Card
            className="lg:col-span-6"
            title="Verification Status"
            subtitle="Real-time authenticity & duplicate check outcome"
          >
            {!result ? (
              <div className="py-16 text-center space-y-2 text-slate-400">
                <QrCode size={40} className="mx-auto text-slate-600" />
                <p className="text-sm font-medium">Awaiting ticket scan...</p>
                <p className="text-xs text-slate-500">
                  Scan a QR code or enter a Booking ID on the left to verify entry.
                </p>
              </div>
            ) : result.accepted ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center gap-3 text-emerald-300">
                  <CheckCircle2 size={28} className="shrink-0" />
                  <div>
                    <p className="font-extrabold text-base text-white">ENTRY APPROVED</p>
                    <p className="text-xs">{result.message}</p>
                  </div>
                </div>

                {result.booking && (
                  <div className="bg-slate-900/80 rounded-xl p-4 border border-white/10 space-y-2.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Booking ID</span>
                      <span className="font-mono font-bold text-rose-300">
                        {result.booking.bookingCode}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Customer</span>
                      <span className="font-semibold text-white">{result.booking.user?.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Movie</span>
                      <span className="font-semibold text-white">{result.booking.movie?.title}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Theatre & Screen</span>
                      <span className="text-slate-200">
                        {result.booking.theatre?.name} ({result.booking.screen?.name})
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Showtime</span>
                      <span className="text-slate-200">
                        {result.booking.dateStr} at {result.booking.showTime}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Seats ({result.booking.totalSeats})</span>
                      <span className="font-bold text-emerald-400">
                        {(result.booking.seatNumbers || []).join(', ')}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-5 rounded-xl bg-red-500/15 border border-red-500/40 flex items-start gap-3 text-red-300">
                <XCircle size={28} className="shrink-0 mt-0.5" />
                <div>
                  <p className="font-extrabold text-base text-white">ENTRY REJECTED</p>
                  <p className="text-sm mt-1">{result.message}</p>
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Verification Audit Log */}
        <Card title="Recent Verification Audit Logs" subtitle="Every accepted and blocked ticket scan">
          <Table
            headers={['Time', 'Booking ID', 'Movie', 'Outcome', 'Reason', 'Verified By']}
            data={logs}
            emptyMessage="No ticket scans recorded yet."
            renderRow={(log) => (
              <tr key={log._id} className="hover:bg-slate-800/30 text-xs">
                <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                  {new Date(log.verifiedAt).toLocaleString()}
                </td>
                <td className="px-4 py-3 font-mono font-bold text-slate-200">
                  {log.bookingCode}
                </td>
                <td className="px-4 py-3 text-slate-300">
                  {log.booking?.movie?.title || '-'}
                </td>
                <td className="px-4 py-3">
                  <Badge variant={log.status === 'accepted' ? 'success' : 'danger'}>
                    {log.status.toUpperCase()}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-slate-300">{log.reason}</td>
                <td className="px-4 py-3 text-slate-400">{log.verifiedBy?.name || 'Admin'}</td>
              </tr>
            )}
          />
        </Card>
      </div>
    </AdminLayout>
  );
};

export default TicketVerification;
