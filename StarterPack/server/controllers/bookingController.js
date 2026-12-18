import crypto from 'crypto';
import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import Show from '../models/Show.js';
import Seat from '../models/Seat.js';
import Payment from '../models/Payment.js';
import { sendCancellationEmail } from '../utils/sendEmail.js';

const SEAT_LOCK_MINUTES = 10;
const MAX_SEATS_PER_BOOKING = 10;
const CANCELLATION_CUTOFF_HOURS = 2;
const CONVENIENCE_FEE_RATE = 0.05;

const generateBookingCode = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `IMV-${datePart}-${randomPart}`;
};

const expireStalePendingBookingsForUser = async (userId) => {
  const now = new Date();
  const staleBookings = await Booking.find({
    user: userId,
    bookingStatus: 'pending',
    paymentStatus: 'pending',
    lockExpiresAt: { $lt: now }
  });

  for (const booking of staleBookings) {
    booking.bookingStatus = 'expired';
    booking.paymentStatus = 'failed';
    await booking.save();

    if (booking.lockToken) {
      await Seat.updateMany(
        { show: booking.show, lockToken: booking.lockToken, status: 'locked' },
        { $set: { status: 'available', lockedBy: null, lockedUntil: null, lockToken: null } }
      );
      const availableCount = await Seat.countDocuments({ show: booking.show, status: 'available' });
      await Show.findByIdAndUpdate(booking.show, { $set: { availableSeats: availableCount } });
    }
  }
};

// @desc    Create a pending booking and atomically lock selected seats
// @route   POST /api/bookings
// @access  Private
export const createBooking = async (req, res, next) => {
  try {
    const { showId, seatNumbers: rawSeats } = req.body;

    if (!showId || !mongoose.Types.ObjectId.isValid(showId)) {
      res.status(400);
      throw new Error('Valid showId is required');
    }

    if (!Array.isArray(rawSeats) || rawSeats.length === 0) {
      res.status(400);
      throw new Error('Please select at least one seat');
    }

    const seatNumbers = [
      ...new Set(rawSeats.map((s) => String(s).trim().toUpperCase()).filter(Boolean))
    ];

    if (seatNumbers.length === 0) {
      res.status(400);
      throw new Error('Please select at least one valid seat');
    }

    if (seatNumbers.length > MAX_SEATS_PER_BOOKING) {
      res.status(400);
      throw new Error(`You can book at most ${MAX_SEATS_PER_BOOKING} seats per transaction`);
    }

    const show = await Show.findById(showId)
      .populate('movie', 'title posterUrl duration language certificate')
      .populate('theatre', 'name city address')
      .populate('screen', 'name screenType');

    if (!show) {
      res.status(404);
      throw new Error('Show not found');
    }

    if (show.status !== 'scheduled') {
      res.status(400);
      throw new Error('This show is not available for booking');
    }

    const showDateTime = new Date(`${show.dateStr}T${show.startTime}:00`);
    if (showDateTime.getTime() < Date.now()) {
      res.status(400);
      throw new Error('Cannot book tickets for a show that has already started');
    }

    const now = new Date();

    // Release any expired locks on this show first
    await Seat.updateMany(
      { show: show._id, status: 'locked', lockedUntil: { $lt: now } },
      { $set: { status: 'available', lockedBy: null, lockedUntil: null, lockToken: null } }
    );

    // Ensure all requested seats actually exist on this show
    const existingSeats = await Seat.find({
      show: show._id,
      seatNumber: { $in: seatNumbers }
    });

    if (existingSeats.length !== seatNumbers.length) {
      res.status(400);
      throw new Error('One or more selected seats do not exist in this screen layout');
    }

    const unavailableSeat = existingSeats.find((s) => s.status === 'unavailable');
    if (unavailableSeat) {
      res.status(400);
      throw new Error(`Seat ${unavailableSeat.seatNumber} is unavailable`);
    }

    // Atomic multi-seat lock with rollback token to strictly prevent double-booking
    const lockToken = new mongoose.Types.ObjectId().toString();
    const lockExpiresAt = new Date(Date.now() + SEAT_LOCK_MINUTES * 60 * 1000);

    const lockResult = await Seat.updateMany(
      {
        show: show._id,
        seatNumber: { $in: seatNumbers },
        $or: [
          { status: 'available' },
          { status: 'locked', lockedUntil: { $lt: now } }
        ]
      },
      {
        $set: {
          status: 'locked',
          lockedBy: req.user._id,
          lockedUntil: lockExpiresAt,
          lockToken
        }
      }
    );

    if (lockResult.modifiedCount !== seatNumbers.length) {
      await Seat.updateMany(
        { show: show._id, lockToken },
        { $set: { status: 'available', lockedBy: null, lockedUntil: null, lockToken: null } }
      );
      res.status(409);
      throw new Error('One or more selected seats have already been booked or reserved by another customer');
    }

    const lockedSeats = await Seat.find({ show: show._id, lockToken }).sort({ row: 1, column: 1 });

    // Authoritative server-side fare computation
    const seatItems = lockedSeats.map((s) => ({
      seatNumber: s.seatNumber,
      category: s.category,
      price: s.price
    }));
    const ticketSubtotal = seatItems.reduce((sum, s) => sum + s.price, 0);
    const convenienceFee = Math.round(ticketSubtotal * CONVENIENCE_FEE_RATE);
    const totalAmount = ticketSubtotal + convenienceFee;

    const availableCount = await Seat.countDocuments({ show: show._id, status: 'available' });
    show.availableSeats = availableCount;
    await show.save();

    const booking = await Booking.create({
      bookingCode: generateBookingCode(),
      user: req.user._id,
      show: show._id,
      movie: show.movie._id,
      theatre: show.theatre._id,
      screen: show.screen._id,
      seats: seatItems,
      seatNumbers: seatItems.map((s) => s.seatNumber),
      totalSeats: seatItems.length,
      ticketSubtotal,
      convenienceFee,
      totalAmount,
      showDate: show.showDate,
      dateStr: show.dateStr,
      showTime: show.startTime,
      paymentStatus: 'pending',
      bookingStatus: 'pending',
      lockToken,
      lockExpiresAt
    });

    const populated = await Booking.findById(booking._id)
      .populate('movie', 'title posterUrl duration language certificate')
      .populate('theatre', 'name city address')
      .populate('screen', 'name screenType')
      .populate('user', 'name email phone');

    res.status(201).json({
      success: true,
      message: 'Seats reserved for 10 minutes. Complete payment to confirm booking.',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get logged-in customer's bookings
// @route   GET /api/bookings/my
// @access  Private
export const getMyBookings = async (req, res, next) => {
  try {
    await expireStalePendingBookingsForUser(req.user._id);

    const { filter = 'all' } = req.query;
    const bookings = await Booking.find({ user: req.user._id })
      .populate('movie', 'title posterUrl duration language certificate')
      .populate('theatre', 'name city address')
      .populate('screen', 'name screenType')
      .populate('show', 'dateStr startTime endTime status')
      .sort({ createdAt: -1 });

    const now = Date.now();
    const filtered = bookings.filter((b) => {
      if (filter === 'cancelled') {
        return b.bookingStatus === 'cancelled' || b.bookingStatus === 'expired';
      }
      const showDt = new Date(`${b.dateStr}T${b.showTime}:00`).getTime();
      if (filter === 'upcoming') {
        return (
          (b.bookingStatus === 'confirmed' || b.bookingStatus === 'pending') &&
          showDt >= now
        );
      }
      if (filter === 'previous' || filter === 'past') {
        return b.bookingStatus === 'confirmed' && showDt < now;
      }
      return true;
    });

    res.json({
      success: true,
      data: filtered
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single booking by ID or bookingCode
// @route   GET /api/bookings/:id
// @access  Private
export const getBookingById = async (req, res, next) => {
  try {
    const param = req.params.id;
    const query = mongoose.Types.ObjectId.isValid(param)
      ? { _id: param }
      : { bookingCode: String(param).toUpperCase() };

    const booking = await Booking.findOne(query)
      .populate('movie', 'title posterUrl bannerUrl duration language genre certificate')
      .populate('theatre', 'name city address phone')
      .populate('screen', 'name screenType')
      .populate('show', 'dateStr startTime endTime status')
      .populate('user', 'name email phone');

    if (!booking) {
      res.status(404);
      throw new Error('Booking not found');
    }

    if (req.user.role !== 'admin' && String(booking.user._id) !== String(req.user._id)) {
      res.status(403);
      throw new Error('Not authorized to view this booking');
    }

    const payment = await Payment.findOne({ booking: booking._id }).sort({ createdAt: -1 });

    res.json({
      success: true,
      data: {
        ...booking.toObject(),
        payment
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all bookings (Admin)
// @route   GET /api/bookings
// @access  Private/Admin
export const getAllBookings = async (req, res, next) => {
  try {
    const {
      search,
      bookingStatus,
      paymentStatus,
      movieId,
      theatreId,
      date,
      page = 1,
      limit = 20
    } = req.query;

    const query = {};
    if (bookingStatus && bookingStatus !== 'all') query.bookingStatus = bookingStatus;
    if (paymentStatus && paymentStatus !== 'all') query.paymentStatus = paymentStatus;
    if (movieId) query.movie = movieId;
    if (theatreId) query.theatre = theatreId;
    if (date) query.dateStr = date;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

    let bookings = await Booking.find(query)
      .populate('movie', 'title posterUrl')
      .populate('theatre', 'name city')
      .populate('screen', 'name screenType')
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 });

    if (search && String(search).trim()) {
      const q = String(search).trim().toLowerCase();
      bookings = bookings.filter(
        (b) =>
          b.bookingCode.toLowerCase().includes(q) ||
          b.user?.name?.toLowerCase().includes(q) ||
          b.user?.email?.toLowerCase().includes(q) ||
          b.movie?.title?.toLowerCase().includes(q) ||
          b.theatre?.name?.toLowerCase().includes(q)
      );
    }

    const total = bookings.length;
    const startIdx = (pageNum - 1) * limitNum;
    const paginated = bookings.slice(startIdx, startIdx + limitNum);

    res.json({
      success: true,
      data: paginated,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel a booking & release seats
// @route   PATCH /api/bookings/:id/cancel
// @access  Private
export const cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('movie', 'title')
      .populate('theatre', 'name city')
      .populate('user', 'name email');

    if (!booking) {
      res.status(404);
      throw new Error('Booking not found');
    }

    const isAdmin = req.user.role === 'admin';
    if (!isAdmin && String(booking.user._id) !== String(req.user._id)) {
      res.status(403);
      throw new Error('Not authorized to cancel this booking');
    }

    if (booking.bookingStatus === 'cancelled') {
      res.status(400);
      throw new Error('Booking is already cancelled');
    }

    if (booking.ticketVerified) {
      res.status(400);
      throw new Error('Cannot cancel a ticket that has already been scanned/used at the theatre');
    }

    if (!isAdmin && booking.bookingStatus === 'confirmed') {
      const showDateTime = new Date(`${booking.dateStr}T${booking.showTime}:00`);
      const hoursUntilShow = (showDateTime.getTime() - Date.now()) / (1000 * 60 * 60);
      if (hoursUntilShow < CANCELLATION_CUTOFF_HOURS) {
        res.status(400);
        throw new Error(
          `Confirmed bookings can only be cancelled at least ${CANCELLATION_CUTOFF_HOURS} hours before showtime`
        );
      }
    }

    const wasPaid = booking.paymentStatus === 'paid';
    booking.bookingStatus = 'cancelled';
    booking.paymentStatus = wasPaid ? 'refunded' : 'failed';
    booking.cancelledAt = new Date();
    booking.cancellationReason =
      req.body?.reason || (isAdmin ? 'Cancelled by administrator' : 'Cancelled by customer');

    await booking.save();

    // Release locked or booked seats back to available
    await Seat.updateMany(
      {
        show: booking.show,
        seatNumber: { $in: booking.seatNumbers },
        $or: [{ booking: booking._id }, { lockToken: booking.lockToken }]
      },
      {
        $set: {
          status: 'available',
          booking: null,
          lockedBy: null,
          lockedUntil: null,
          lockToken: null
        }
      }
    );

    const availableCount = await Seat.countDocuments({ show: booking.show, status: 'available' });
    await Show.findByIdAndUpdate(booking.show, {
      $pullAll: { bookedSeats: booking.seatNumbers },
      $set: { availableSeats: availableCount }
    });

    if (wasPaid) {
      await Payment.updateMany(
        { booking: booking._id, status: 'captured' },
        { $set: { status: 'refunded' } }
      );
      sendCancellationEmail(booking).catch(() => {});
    }

    res.json({
      success: true,
      message: wasPaid
        ? 'Booking cancelled and refund initiated. Seats have been released.'
        : 'Pending booking cancelled and seats released.',
      data: booking
    });
  } catch (error) {
    next(error);
  }
};
