import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import TicketVerification from '../models/TicketVerification.js';
import { verifyQRPayload } from '../utils/generateQRCode.js';
import { generateTicketPDF } from '../utils/generateTicket.js';

const logVerification = async ({ booking, bookingCode, showId, verifiedBy, status, reason, scannedPayload }) => {
  try {
    await TicketVerification.create({
      booking: booking?._id || null,
      bookingCode: bookingCode || 'UNKNOWN',
      show: showId || booking?.show?._id || booking?.show || null,
      verifiedBy,
      status,
      reason,
      scannedPayload: String(scannedPayload || '').slice(0, 500)
    });
  } catch (err) {
    console.error('Failed to record TicketVerification audit log:', err.message);
  }
};

// @desc    Download PDF e-ticket for confirmed paid booking
// @route   GET /api/tickets/:bookingId/download
// @access  Private
export const downloadTicket = async (req, res, next) => {
  try {
    const param = req.params.bookingId;
    const query = mongoose.Types.ObjectId.isValid(param)
      ? { _id: param }
      : { bookingCode: String(param).toUpperCase() };

    const booking = await Booking.findOne(query)
      .populate('movie', 'title posterUrl duration language genre certificate')
      .populate('theatre', 'name city address')
      .populate('screen', 'name screenType')
      .populate('user', 'name email phone');

    if (!booking) {
      res.status(404);
      throw new Error('Booking not found');
    }

    if (req.user.role !== 'admin' && String(booking.user._id) !== String(req.user._id)) {
      res.status(403);
      throw new Error('Not authorized to download this ticket');
    }

    if (booking.paymentStatus !== 'paid' || booking.bookingStatus !== 'confirmed') {
      res.status(400);
      throw new Error('Tickets can only be downloaded for confirmed and paid bookings');
    }

    const pdfBuffer = await generateTicketPDF(booking);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="IMOVIES-Ticket-${booking.bookingCode}.pdf"`
    );
    res.setHeader('Content-Length', pdfBuffer.length);
    res.send(pdfBuffer);
  } catch (error) {
    next(error);
  }
};

// @desc    Verify ticket QR code or booking ID at theatre entrance (Admin)
// @route   POST /api/tickets/verify
// @access  Private/Admin
export const verifyTicket = async (req, res, next) => {
  try {
    const rawInput = req.body.qrData || req.body.bookingCode || '';
    const parsed = verifyQRPayload(rawInput);

    if (!parsed.validFormat || !parsed.bookingCode) {
      await logVerification({
        bookingCode: 'INVALID_FORMAT',
        verifiedBy: req.user._id,
        status: 'rejected',
        reason: 'Invalid QR code or booking code format',
        scannedPayload: rawInput
      });
      res.status(400);
      throw new Error('Invalid QR code or booking ID format');
    }

    if (parsed.isSignedToken && !parsed.validSignature) {
      await logVerification({
        bookingCode: 'TAMPERED_QR',
        verifiedBy: req.user._id,
        status: 'rejected',
        reason: 'QR code cryptographic signature check failed',
        scannedPayload: rawInput
      });
      res.status(400);
      throw new Error('Ticket authenticity check failed: invalid QR signature');
    }

    const booking = await Booking.findOne({ bookingCode: parsed.bookingCode })
      .populate('movie', 'title posterUrl duration language certificate')
      .populate('theatre', 'name city address')
      .populate('screen', 'name screenType')
      .populate('show', 'dateStr startTime endTime status')
      .populate('user', 'name email phone');

    if (!booking) {
      await logVerification({
        bookingCode: parsed.bookingCode,
        verifiedBy: req.user._id,
        status: 'rejected',
        reason: 'Booking ID not found in database',
        scannedPayload: rawInput
      });
      res.status(404);
      throw new Error(`Ticket not found for Booking ID ${parsed.bookingCode}`);
    }

    if (parsed.isSignedToken && parsed.showId && String(booking.show?._id || booking.show) !== parsed.showId) {
      await logVerification({
        booking,
        bookingCode: booking.bookingCode,
        verifiedBy: req.user._id,
        status: 'rejected',
        reason: 'QR payload show ID does not match booking show',
        scannedPayload: rawInput
      });
      res.status(400);
      throw new Error('Ticket show mismatch detected');
    }

    if (booking.paymentStatus !== 'paid' || booking.bookingStatus !== 'confirmed') {
      const reason = `Ticket is not valid for entry (Booking: ${booking.bookingStatus}, Payment: ${booking.paymentStatus})`;
      await logVerification({
        booking,
        bookingCode: booking.bookingCode,
        verifiedBy: req.user._id,
        status: 'rejected',
        reason,
        scannedPayload: rawInput
      });
      res.status(400);
      throw new Error(reason);
    }

    if (booking.show?.status === 'cancelled') {
      const reason = 'Associated show has been cancelled';
      await logVerification({
        booking,
        bookingCode: booking.bookingCode,
        verifiedBy: req.user._id,
        status: 'rejected',
        reason,
        scannedPayload: rawInput
      });
      res.status(400);
      throw new Error(reason);
    }

    // Atomic check-and-mark to prevent duplicate ticket entry even under concurrent scans
    const verifiedBooking = await Booking.findOneAndUpdate(
      {
        _id: booking._id,
        ticketVerified: false,
        bookingStatus: 'confirmed',
        paymentStatus: 'paid'
      },
      {
        $set: {
          ticketVerified: true,
          verifiedAt: new Date(),
          verifiedBy: req.user._id
        }
      },
      { new: true }
    )
      .populate('movie', 'title posterUrl duration language certificate')
      .populate('theatre', 'name city address')
      .populate('screen', 'name screenType')
      .populate('show', 'dateStr startTime endTime status')
      .populate('user', 'name email phone');

    if (!verifiedBooking) {
      const reason = `Duplicate entry blocked: Ticket ${booking.bookingCode} was already used on ${
        booking.verifiedAt ? new Date(booking.verifiedAt).toLocaleString() : 'an earlier scan'
      }`;
      await logVerification({
        booking,
        bookingCode: booking.bookingCode,
        verifiedBy: req.user._id,
        status: 'rejected',
        reason,
        scannedPayload: rawInput
      });
      res.status(409);
      throw new Error(reason);
    }

    await logVerification({
      booking: verifiedBooking,
      bookingCode: verifiedBooking.bookingCode,
      verifiedBy: req.user._id,
      status: 'accepted',
      reason: 'Valid paid ticket verified and marked as used',
      scannedPayload: rawInput
    });

    res.json({
      success: true,
      message: 'Ticket verified successfully! Entry approved.',
      data: verifiedBooking
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get ticket verification scan history (Admin)
// @route   GET /api/tickets/verifications
// @access  Private/Admin
export const getVerificationLogs = async (req, res, next) => {
  try {
    const logs = await TicketVerification.find()
      .populate('verifiedBy', 'name email')
      .populate({
        path: 'booking',
        select: 'bookingCode seatNumbers totalSeats dateStr showTime movie theatre',
        populate: [
          { path: 'movie', select: 'title' },
          { path: 'theatre', select: 'name city' }
        ]
      })
      .sort({ verifiedAt: -1 })
      .limit(50);

    res.json({
      success: true,
      data: logs
    });
  } catch (error) {
    next(error);
  }
};
