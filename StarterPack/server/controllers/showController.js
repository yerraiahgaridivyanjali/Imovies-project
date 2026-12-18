import Show from '../models/Show.js';
import Movie from '../models/Movie.js';
import Theatre from '../models/Theatre.js';
import Screen from '../models/Screen.js';
import Seat from '../models/Seat.js';
import Booking from '../models/Booking.js';

const CLEANING_BUFFER_MINUTES = 15;

const parseTimeToMinutes = (timeStr) => {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(timeStr || '').trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
};

const formatMinutesToTime = (totalMins) => {
  const normalized = ((totalMins % 1440) + 1440) % 1440;
  const hh = String(Math.floor(normalized / 60)).padStart(2, '0');
  const mm = String(normalized % 60).padStart(2, '0');
  return `${hh}:${mm}`;
};

const normalizeDateStr = (input) => {
  if (!input) return null;
  const str = String(input).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().split('T')[0];
};

const releaseExpiredLocks = async (showId) => {
  const now = new Date();
  const expiredSeats = await Seat.find({
    show: showId,
    status: 'locked',
    lockedUntil: { $lt: now }
  }).select('_id');

  if (expiredSeats.length > 0) {
    await Seat.updateMany(
      { show: showId, status: 'locked', lockedUntil: { $lt: now } },
      { $set: { status: 'available', lockedBy: null, lockedUntil: null, lockToken: null } }
    );
    const availableCount = await Seat.countDocuments({ show: showId, status: 'available' });
    await Show.findByIdAndUpdate(showId, { $set: { availableSeats: availableCount } });
  }
};

const checkShowConflict = async ({ screenId, dateStr, startMinutes, endMinutes, excludeShowId = null }) => {
  const filter = {
    screen: screenId,
    dateStr,
    status: 'scheduled'
  };
  if (excludeShowId) {
    filter._id = { $ne: excludeShowId };
  }

  const sameDayShows = await Show.find(filter).populate('movie', 'title');
  for (const existing of sameDayShows) {
    if (startMinutes < existing.endMinutes && endMinutes > existing.startMinutes) {
      return existing;
    }
  }

  // Also check if previous day's late show spilled past midnight into this dateStr
  const prevDate = new Date(`${dateStr}T00:00:00.000Z`);
  prevDate.setUTCDate(prevDate.getUTCDate() - 1);
  const prevDateStr = prevDate.toISOString().split('T')[0];

  const prevFilter = {
    screen: screenId,
    dateStr: prevDateStr,
    status: 'scheduled',
    endMinutes: { $gt: 1440 }
  };
  if (excludeShowId) {
    prevFilter._id = { $ne: excludeShowId };
  }

  const spilledShows = await Show.find(prevFilter).populate('movie', 'title');
  for (const existing of spilledShows) {
    const spilledEnd = existing.endMinutes - 1440;
    if (startMinutes < spilledEnd) {
      return existing;
    }
  }

  return null;
};

// @desc    Get shows filtered by movie, theatre, city, date
// @route   GET /api/shows
// @access  Public
export const getShows = async (req, res, next) => {
  try {
    const {
      movieId,
      theatreId,
      city,
      date,
      status = 'scheduled',
      upcomingOnly = 'false',
      page = 1,
      limit = 50
    } = req.query;

    const query = {};
    if (status && status !== 'all') query.status = status;
    if (movieId) query.movie = movieId;
    if (theatreId) query.theatre = theatreId;
    if (city && city !== 'all') {
      query.city = new RegExp(`^${String(city).trim()}$`, 'i');
    }

    if (date) {
      const normalized = normalizeDateStr(date);
      if (normalized) query.dateStr = normalized;
    } else if (upcomingOnly === 'true') {
      const todayStr = new Date().toISOString().split('T')[0];
      query.dateStr = { $gte: todayStr };
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [shows, total] = await Promise.all([
      Show.find(query)
        .populate('movie', 'title posterUrl duration language genre certificate rating')
        .populate('theatre', 'name city address amenities')
        .populate('screen', 'name screenType totalSeats')
        .sort({ dateStr: 1, startMinutes: 1 })
        .skip(skip)
        .limit(limitNum),
      Show.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: shows,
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

// @desc    Get single show with live seat layout
// @route   GET /api/shows/:id
// @access  Public
export const getShowById = async (req, res, next) => {
  try {
    const show = await Show.findById(req.params.id)
      .populate('movie', 'title posterUrl bannerUrl duration language genre certificate rating')
      .populate('theatre', 'name city address amenities')
      .populate('screen', 'name screenType rows columns totalSeats categoryPricing');

    if (!show) {
      res.status(404);
      throw new Error('Show not found');
    }

    await releaseExpiredLocks(show._id);

    const seats = await Seat.find({ show: show._id }).sort({ row: 1, column: 1 });
    const availableCount = seats.filter((s) => s.status === 'available').length;

    if (show.availableSeats !== availableCount) {
      show.availableSeats = availableCount;
      await show.save();
    }

    res.json({
      success: true,
      data: {
        show,
        seats
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new showtime (Admin)
// @route   POST /api/shows
// @access  Private/Admin
export const createShow = async (req, res, next) => {
  try {
    const { movieId, theatreId, screenId, showDate, startTime, pricing } = req.body;

    const [movie, theatre, screen] = await Promise.all([
      Movie.findById(movieId),
      Theatre.findById(theatreId),
      Screen.findById(screenId)
    ]);

    if (!movie) {
      res.status(404);
      throw new Error('Selected movie not found');
    }
    if (!theatre) {
      res.status(404);
      throw new Error('Selected theatre not found');
    }
    if (!screen || String(screen.theatre) !== String(theatre._id)) {
      res.status(400);
      throw new Error('Selected screen does not belong to the chosen theatre');
    }

    const dateStr = normalizeDateStr(showDate);
    if (!dateStr) {
      res.status(400);
      throw new Error('Valid show date (YYYY-MM-DD) is required');
    }

    const startMinutes = parseTimeToMinutes(startTime);
    if (startMinutes === null) {
      res.status(400);
      throw new Error('Valid start time (HH:mm in 24-hour format) is required');
    }

    // Prevent scheduling shows in the past
    const scheduledDateTime = new Date(`${dateStr}T${startTime}:00`);
    if (scheduledDateTime.getTime() < Date.now() - 5 * 60 * 1000) {
      res.status(400);
      throw new Error('Cannot schedule a show in the past');
    }

    const endMinutes = startMinutes + movie.duration + CLEANING_BUFFER_MINUTES;
    const endTime = formatMinutesToTime(endMinutes);

    const conflict = await checkShowConflict({
      screenId: screen._id,
      dateStr,
      startMinutes,
      endMinutes
    });

    if (conflict) {
      res.status(409);
      throw new Error(
        `Screen schedule conflict: "${conflict.movie?.title || 'Another show'}" is already scheduled from ${conflict.startTime} to ${conflict.endTime} on ${dateStr}`
      );
    }

    const finalPricing = {
      regular: Number(pricing?.regular ?? screen.categoryPricing.regular),
      premium: Number(pricing?.premium ?? screen.categoryPricing.premium),
      vip: Number(pricing?.vip ?? screen.categoryPricing.vip)
    };

    if (finalPricing.regular < 0 || finalPricing.premium < 0 || finalPricing.vip < 0) {
      res.status(400);
      throw new Error('Ticket prices cannot be negative');
    }

    const availableSeatsCount = screen.seatMap.filter((s) => s.isAvailable !== false).length;

    const show = await Show.create({
      movie: movie._id,
      theatre: theatre._id,
      screen: screen._id,
      city: theatre.city,
      showDate: new Date(`${dateStr}T00:00:00.000Z`),
      dateStr,
      startTime,
      endTime,
      startMinutes,
      endMinutes,
      pricing: finalPricing,
      totalSeats: availableSeatsCount,
      availableSeats: availableSeatsCount,
      bookedSeats: [],
      status: 'scheduled'
    });

    // Generate per-show Seat inventory documents from screen layout
    const seatDocs = screen.seatMap.map((seat) => ({
      show: show._id,
      screen: screen._id,
      seatNumber: seat.seatNumber,
      row: seat.row,
      column: seat.column,
      category: seat.category,
      price: finalPricing[seat.category] ?? finalPricing.regular,
      status: seat.isAvailable === false ? 'unavailable' : 'available'
    }));

    await Seat.insertMany(seatDocs);

    const populated = await Show.findById(show._id)
      .populate('movie', 'title posterUrl duration language genre')
      .populate('theatre', 'name city address')
      .populate('screen', 'name screenType totalSeats');

    res.status(201).json({
      success: true,
      message: 'Show scheduled successfully',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update showtime (Admin)
// @route   PUT /api/shows/:id
// @access  Private/Admin
export const updateShow = async (req, res, next) => {
  try {
    const show = await Show.findById(req.params.id).populate('movie');
    if (!show) {
      res.status(404);
      throw new Error('Show not found');
    }

    const { showDate, startTime, pricing, status } = req.body;
    const hasConfirmedBookings = await Booking.exists({
      show: show._id,
      bookingStatus: 'confirmed'
    });

    const nextDateStr = showDate ? normalizeDateStr(showDate) : show.dateStr;
    const nextStartTime = startTime || show.startTime;
    const nextStartMinutes = parseTimeToMinutes(nextStartTime);

    if (!nextDateStr || nextStartMinutes === null) {
      res.status(400);
      throw new Error('Invalid date or start time');
    }

    if (showDate || startTime) {
      if (hasConfirmedBookings) {
        res.status(400);
        throw new Error('Cannot reschedule a show that already has confirmed bookings');
      }

      const scheduledDateTime = new Date(`${nextDateStr}T${nextStartTime}:00`);
      if (scheduledDateTime.getTime() < Date.now() - 5 * 60 * 1000) {
        res.status(400);
        throw new Error('Cannot reschedule a show to the past');
      }

      const duration = show.movie?.duration || 120;
      const nextEndMinutes = nextStartMinutes + duration + CLEANING_BUFFER_MINUTES;
      const nextEndTime = formatMinutesToTime(nextEndMinutes);

      const conflict = await checkShowConflict({
        screenId: show.screen,
        dateStr: nextDateStr,
        startMinutes: nextStartMinutes,
        endMinutes: nextEndMinutes,
        excludeShowId: show._id
      });

      if (conflict) {
        res.status(409);
        throw new Error(
          `Screen schedule conflict with "${conflict.movie?.title || 'Another show'}" (${conflict.startTime}-${conflict.endTime})`
        );
      }

      show.dateStr = nextDateStr;
      show.showDate = new Date(`${nextDateStr}T00:00:00.000Z`);
      show.startTime = nextStartTime;
      show.endTime = nextEndTime;
      show.startMinutes = nextStartMinutes;
      show.endMinutes = nextEndMinutes;
    }

    if (pricing) {
      show.pricing = {
        regular: Number(pricing.regular ?? show.pricing.regular),
        premium: Number(pricing.premium ?? show.pricing.premium),
        vip: Number(pricing.vip ?? show.pricing.vip)
      };

      // Update pricing on available seats only (do not mutate booked seat prices)
      await Promise.all([
        Seat.updateMany(
          { show: show._id, status: 'available', category: 'regular' },
          { $set: { price: show.pricing.regular } }
        ),
        Seat.updateMany(
          { show: show._id, status: 'available', category: 'premium' },
          { $set: { price: show.pricing.premium } }
        ),
        Seat.updateMany(
          { show: show._id, status: 'available', category: 'vip' },
          { $set: { price: show.pricing.vip } }
        )
      ]);
    }

    if (status && ['scheduled', 'cancelled', 'completed'].includes(status)) {
      show.status = status;
    }

    const updated = await show.save();
    const populated = await Show.findById(updated._id)
      .populate('movie', 'title posterUrl duration language genre')
      .populate('theatre', 'name city address')
      .populate('screen', 'name screenType totalSeats');

    res.json({
      success: true,
      message: 'Show updated successfully',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete showtime (Admin)
// @route   DELETE /api/shows/:id
// @access  Private/Admin
export const deleteShow = async (req, res, next) => {
  try {
    const show = await Show.findById(req.params.id);
    if (!show) {
      res.status(404);
      throw new Error('Show not found');
    }

    const confirmedBookings = await Booking.exists({
      show: show._id,
      bookingStatus: 'confirmed'
    });

    if (confirmedBookings) {
      res.status(400);
      throw new Error('Cannot delete a show with confirmed bookings. Mark it as cancelled instead.');
    }

    await Seat.deleteMany({ show: show._id });
    await Booking.deleteMany({ show: show._id, bookingStatus: { $in: ['pending', 'expired'] } });
    await show.deleteOne();

    res.json({
      success: true,
      message: 'Show deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};
