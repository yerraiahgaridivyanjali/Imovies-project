import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateQRCodeBuffer, createSignedQRPayload } from './generateQRCode.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const tryLoadPosterBuffer = async (posterUrl) => {
  if (!posterUrl) return null;

  try {
    if (posterUrl.startsWith('/uploads/')) {
      const localPath = path.join(__dirname, '..', posterUrl);
      if (fs.existsSync(localPath)) {
        return fs.readFileSync(localPath);
      }
      return null;
    }

    if (posterUrl.startsWith('http://') || posterUrl.startsWith('https://')) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      try {
        const res = await fetch(posterUrl, { signal: controller.signal });
        if (!res.ok) return null;
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('jpeg') && !contentType.includes('jpg') && !contentType.includes('png')) {
          return null;
        }
        const arrBuf = await res.arrayBuffer();
        return Buffer.from(arrBuf);
      } finally {
        clearTimeout(timeout);
      }
    }
  } catch {
    return null;
  }

  return null;
};

export const generateTicketPDF = async (booking) => {
  const qrPayload = booking.qrCodeData || createSignedQRPayload(booking);
  const qrBuffer = await generateQRCodeBuffer(qrPayload);
  const posterBuffer = await tryLoadPosterBuffer(booking.movie?.posterUrl);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 40,
      info: {
        Title: `IMOVIES E-Ticket - ${booking.bookingCode}`,
        Author: 'IMOVIES Ticketing System'
      }
    });

    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const pageWidth = doc.page.width - 80;
    const startX = 40;

    // Header Banner
    doc.roundedRect(startX, 40, pageWidth, 88, 10).fill('#0b0f19');
    doc.rect(startX, 40, 8, 88).fill('#e11d48');

    doc
      .fillColor('#ffffff')
      .fontSize(26)
      .font('Helvetica-Bold')
      .text('IMOVIES', startX + 24, 58);

    doc
      .fillColor('#fda4af')
      .fontSize(10)
      .font('Helvetica')
      .text('CINEMA BOOKING & DIGITAL E-TICKET', startX + 24, 90);

    // Booking Code Badge on Header
    doc.roundedRect(startX + pageWidth - 205, 56, 185, 54, 6).fill('#1e293b');
    doc
      .fillColor('#94a3b8')
      .fontSize(8)
      .font('Helvetica-Bold')
      .text('BOOKING ID', startX + pageWidth - 193, 65);
    doc
      .fillColor('#ffffff')
      .fontSize(12)
      .font('Helvetica-Bold')
      .text(booking.bookingCode, startX + pageWidth - 193, 80);

    // Main Ticket Body Card
    const cardTop = 144;
    doc.roundedRect(startX, cardTop, pageWidth, 450, 10).lineWidth(1).strokeColor('#cbd5e1').fillAndStroke('#ffffff', '#cbd5e1');

    let contentX = startX + 24;
    const contentTop = cardTop + 24;

    if (posterBuffer) {
      try {
        doc.image(posterBuffer, contentX, contentTop, { width: 105, height: 150, fit: [105, 150] });
        contentX += 124;
      } catch {
        // Skip unsupported poster image bytes cleanly
      }
    }

    const textWidth = startX + pageWidth - 24 - contentX;

    doc
      .fillColor('#0f172a')
      .fontSize(20)
      .font('Helvetica-Bold')
      .text(booking.movie?.title || 'Movie Title', contentX, contentTop, { width: textWidth });

    const metaY = doc.y + 6;
    const languages = Array.isArray(booking.movie?.language) ? booking.movie.language.join(', ') : '';
    const genres = Array.isArray(booking.movie?.genre) ? booking.movie.genre.join(' • ') : '';
    doc
      .fillColor('#475569')
      .fontSize(10)
      .font('Helvetica')
      .text(
        `${booking.movie?.certificate || 'UA'}  |  ${booking.movie?.duration || '--'} mins  |  ${languages}`,
        contentX,
        metaY,
        { width: textWidth }
      );

    if (genres) {
      doc
        .fillColor('#e11d48')
        .fontSize(9.5)
        .font('Helvetica-Bold')
        .text(genres, contentX, doc.y + 4, { width: textWidth });
    }

    // Status Pills
    const pillY = Math.max(doc.y + 12, contentTop + 80);
    doc.roundedRect(contentX, pillY, 92, 22, 4).fill('#dcfce7');
    doc
      .fillColor('#166534')
      .fontSize(9)
      .font('Helvetica-Bold')
      .text('CONFIRMED', contentX + 14, pillY + 6);

    doc.roundedRect(contentX + 102, pillY, 118, 22, 4).fill('#e0e7ff');
    doc
      .fillColor('#3730a3')
      .fontSize(9)
      .font('Helvetica-Bold')
      .text(`PAYMENT: ${String(booking.paymentStatus || 'PAID').toUpperCase()}`, contentX + 112, pillY + 6);

    // Divider line
    const sectionTop = cardTop + 195;
    doc.moveTo(startX + 20, sectionTop).lineTo(startX + pageWidth - 20, sectionTop).dash(4, { space: 4 }).strokeColor('#cbd5e1').stroke().undash();

    // Theatre & Show Details Grid
    const col1X = startX + 24;
    const col2X = startX + pageWidth / 2 + 10;
    const detailsTop = sectionTop + 18;

    const drawField = (label, value, x, y, width = 220) => {
      doc.fillColor('#64748b').fontSize(8.5).font('Helvetica-Bold').text(label.toUpperCase(), x, y);
      doc.fillColor('#0f172a').fontSize(11).font('Helvetica-Bold').text(value || '-', x, y + 13, { width });
    };

    const formattedDate = booking.dateStr
      ? new Date(`${booking.dateStr}T00:00:00`).toLocaleDateString('en-IN', {
          weekday: 'short',
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        })
      : new Date(booking.showDate).toDateString();

    drawField('Theatre & Screen', `${booking.theatre?.name || ''} (${booking.screen?.name || 'Screen'})`, col1X, detailsTop, 230);
    drawField('Show Date & Time', `${formattedDate}  •  ${booking.showTime}`, col2X, detailsTop, 220);

    drawField('Theatre Address', `${booking.theatre?.address || ''}, ${booking.theatre?.city || ''}`, col1X, detailsTop + 48, 230);
    drawField('Customer', `${booking.user?.name || 'Guest'} (${booking.user?.email || ''})`, col2X, detailsTop + 48, 220);

    drawField('Selected Seats', booking.seatNumbers.join(', '), col1X, detailsTop + 98, 230);
    drawField('Tickets', `${booking.totalSeats} Seat(s)`, col2X, detailsTop + 98, 220);

    // Bottom Payment Summary & QR Code Section
    const bottomTop = detailsTop + 150;
    doc.moveTo(startX + 20, bottomTop).lineTo(startX + pageWidth - 20, bottomTop).strokeColor('#e2e8f0').stroke();

    // Summary Box Left
    doc.fillColor('#64748b').fontSize(9).font('Helvetica-Bold').text('PAYMENT SUMMARY', col1X, bottomTop + 16);
    doc.fillColor('#334155').fontSize(10).font('Helvetica').text(`Ticket Subtotal: INR ${booking.ticketSubtotal.toFixed(2)}`, col1X, bottomTop + 34);
    doc.fillColor('#334155').fontSize(10).font('Helvetica').text(`Convenience Fee: INR ${(booking.convenienceFee || 0).toFixed(2)}`, col1X, bottomTop + 50);
    doc
      .fillColor('#0f172a')
      .fontSize(14)
      .font('Helvetica-Bold')
      .text(`Total Paid: INR ${booking.totalAmount.toFixed(2)}`, col1X, bottomTop + 70);

    doc
      .fillColor('#64748b')
      .fontSize(8.5)
      .font('Helvetica')
      .text('Present this QR code at the theatre entrance for scanning.', col1X, bottomTop + 100, { width: 280 });

    // QR Code Right
    const qrX = startX + pageWidth - 145;
    const qrY = bottomTop + 12;
    doc.image(qrBuffer, qrX, qrY, { width: 112, height: 112 });
    doc
      .fillColor('#475569')
      .fontSize(7.5)
      .font('Helvetica-Bold')
      .text(booking.bookingCode, qrX - 5, qrY + 115, { width: 122, align: 'center' });

    // Footer Note
    doc
      .fillColor('#64748b')
      .fontSize(8.5)
      .font('Helvetica')
      .text(
        'IMOVIES Digital Ticketing • Valid for single entry only. Outside food/beverages may be restricted per theatre policy.',
        startX,
        cardTop + 470,
        { width: pageWidth, align: 'center' }
      );

    doc.end();
  });
};
