import { createTransporter, isEmailConfigured } from '../config/email.js';

export const sendBookingConfirmationEmail = async (booking, pdfBuffer) => {
  if (!isEmailConfigured()) {
    return { sent: false, reason: 'Email SMTP credentials not configured' };
  }

  const transporter = createTransporter();
  if (!transporter || !booking.user?.email) {
    return { sent: false, reason: 'Missing transporter or recipient email' };
  }

  const formattedDate = booking.dateStr || new Date(booking.showDate).toISOString().split('T')[0];

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0f172a; color: #f8fafc; border-radius: 12px; overflow: hidden; border: 1px solid #1e293b;">
      <div style="background: linear-gradient(90deg, #e11d48, #7c3aed); padding: 24px;">
        <h1 style="margin: 0; font-size: 24px; letter-spacing: 1px; color: #ffffff;">IMOVIES</h1>
        <p style="margin: 6px 0 0; font-size: 13px; color: #ffe4e6;">Booking Confirmed • Digital E-Ticket Attached</p>
      </div>
      <div style="padding: 24px;">
        <p style="margin-top: 0; color: #cbd5e1;">Hi <strong>${booking.user.name}</strong>,</p>
        <p style="color: #cbd5e1;">Your movie tickets are confirmed! Show the attached PDF ticket or QR code at the theatre entrance.</p>
        <div style="background: #1e293b; border-radius: 8px; padding: 16px; margin: 20px 0;">
          <p style="margin: 6px 0;"><strong>Booking ID:</strong> ${booking.bookingCode}</p>
          <p style="margin: 6px 0;"><strong>Movie:</strong> ${booking.movie?.title}</p>
          <p style="margin: 6px 0;"><strong>Theatre:</strong> ${booking.theatre?.name} (${booking.screen?.name || 'Screen'})</p>
          <p style="margin: 6px 0;"><strong>Date & Time:</strong> ${formattedDate} at ${booking.showTime}</p>
          <p style="margin: 6px 0;"><strong>Seats:</strong> ${booking.seatNumbers.join(', ')} (${booking.totalSeats} tickets)</p>
          <p style="margin: 6px 0;"><strong>Total Paid:</strong> INR ${booking.totalAmount.toFixed(2)}</p>
        </div>
        <p style="font-size: 12px; color: #94a3b8; margin-bottom: 0;">Thank you for booking with IMOVIES. Enjoy the show!</p>
      </div>
    </div>
  `;

  try {
    const attachments = pdfBuffer
      ? [
          {
            filename: `IMOVIES-Ticket-${booking.bookingCode}.pdf`,
            content: pdfBuffer,
            contentType: 'application/pdf'
          }
        ]
      : [];

    await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: booking.user.email,
      subject: `Booking Confirmed: ${booking.movie?.title} (${booking.bookingCode})`,
      html,
      attachments
    });

    return { sent: true };
  } catch (error) {
    console.error('Failed to send booking confirmation email:', error.message);
    return { sent: false, reason: error.message };
  }
};

export const sendCancellationEmail = async (booking) => {
  if (!isEmailConfigured() || !booking.user?.email) {
    return { sent: false };
  }

  const transporter = createTransporter();
  if (!transporter) return { sent: false };

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: booking.user.email,
      subject: `Booking Cancelled: ${booking.bookingCode}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0f172a; color: #f8fafc; padding: 24px; border-radius: 12px;">
          <h2 style="color: #fb7185; margin-top: 0;">IMOVIES Booking Cancelled</h2>
          <p>Hi ${booking.user.name},</p>
          <p>Your booking <strong>${booking.bookingCode}</strong> for <strong>${booking.movie?.title || 'your show'}</strong> on ${booking.dateStr} at ${booking.showTime} has been cancelled.</p>
          <p>Seats released: ${booking.seatNumbers.join(', ')}.</p>
          <p style="color: #94a3b8; font-size: 12px;">If payment was completed, any eligible refund will be processed to your original payment method.</p>
        </div>
      `
    });
    return { sent: true };
  } catch (error) {
    console.error('Failed to send cancellation email:', error.message);
    return { sent: false };
  }
};
