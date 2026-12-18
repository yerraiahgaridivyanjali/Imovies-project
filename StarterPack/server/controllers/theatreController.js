import Theatre from '../models/Theatre.js';
import Screen from '../models/Screen.js';
import Show from '../models/Show.js';
import Booking from '../models/Booking.js';

/**
 * Builds a structured theatre seat grid (rows A..Z, columns 1..N)
 * Front rows near screen -> Regular, Middle rows -> Premium, Back rows -> VIP
 */
const buildSeatMap = ({
  rows = 8,
  columns = 12,
  vipRows = [],
  premiumRows = [],
  unavailableSeats = []
}) => {
  const seatMap = [];
  const rowCount = Math.min(26, Math.max(1, Number(rows)));
  const colCount = Math.min(30, Math.max(1, Number(columns)));
  const unavailableSet = new Set(unavailableSeats.map((s) => String(s).toUpperCase().trim()));
  const vipSet = new Set(vipRows.map((r) => String(r).toUpperCase().trim()));
  const premiumSet = new Set(premiumRows.map((r) => String(r).toUpperCase().trim()));

  const hasCustomTiers = vipSet.size > 0 || premiumSet.size > 0;

  for (let r = 0; r < rowCount; r++) {
    const rowLabel = String.fromCharCode(65 + r);
    let category = 'regular';

    if (hasCustomTiers) {
      if (vipSet.has(rowLabel)) category = 'vip';
      else if (premiumSet.has(rowLabel)) category = 'premium';
      else category = 'regular';
    } else {
      const ratio = (r + 1) / rowCount;
      if (ratio > 0.75) category = 'vip';
      else if (ratio > 0.4) category = 'premium';
      else category = 'regular';
    }

    for (let c = 1; c <= colCount; c++) {
      const seatNumber = `${rowLabel}${c}`;
      seatMap.push({
        seatNumber,
        row: rowLabel,
        column: c,
        category,
        isAvailable: !unavailableSet.has(seatNumber)
      });
    }
  }

  return seatMap;
};

// @desc    Get distinct active theatre cities
// @route   GET /api/theatres/cities
// @access  Public
export const getCities = async (req, res, next) => {
  try {
    const cities = await Theatre.distinct('city', { isActive: true });
    res.json({
      success: true,
      data: cities.sort()
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all theatres (with screens)
// @route   GET /api/theatres
// @access  Public
export const getTheatres = async (req, res, next) => {
  try {
    const { city, search, activeOnly, page = 1, limit = 20 } = req.query;

    const query = {};
    if (activeOnly === 'true') {
      query.isActive = true;
    }
    if (city && city !== 'all') {
      query.city = new RegExp(`^${String(city).trim()}$`, 'i');
    }
    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ name: regex }, { address: regex }, { city: regex }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [theatres, total, cities] = await Promise.all([
      Theatre.find(query).sort({ city: 1, name: 1 }).skip(skip).limit(limitNum),
      Theatre.countDocuments(query),
      Theatre.distinct('city')
    ]);

    const theatreIds = theatres.map((t) => t._id);
    const screens = await Screen.find({ theatre: { $in: theatreIds } }).sort({ name: 1 });

    const screensByTheatre = screens.reduce((acc, screen) => {
      const key = String(screen.theatre);
      if (!acc[key]) acc[key] = [];
      acc[key].push(screen);
      return acc;
    }, {});

    const enriched = theatres.map((t) => ({
      ...t.toObject(),
      screens: screensByTheatre[String(t._id)] || []
    }));

    res.json({
      success: true,
      data: enriched,
      cities: cities.sort(),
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

// @desc    Get theatre by ID with screens
// @route   GET /api/theatres/:id
// @access  Public
export const getTheatreById = async (req, res, next) => {
  try {
    const theatre = await Theatre.findById(req.params.id);
    if (!theatre) {
      res.status(404);
      throw new Error('Theatre not found');
    }

    const screens = await Screen.find({ theatre: theatre._id }).sort({ name: 1 });

    res.json({
      success: true,
      data: {
        ...theatre.toObject(),
        screens
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a theatre (and optional screens)
// @route   POST /api/theatres
// @access  Private/Admin
export const createTheatre = async (req, res, next) => {
  try {
    const { name, city, address, pincode, phone, amenities, isActive, screens } = req.body;

    const parsedAmenities = Array.isArray(amenities)
      ? amenities.map((a) => String(a).trim()).filter(Boolean)
      : typeof amenities === 'string'
      ? amenities.split(',').map((a) => a.trim()).filter(Boolean)
      : [];

    const theatre = await Theatre.create({
      name: String(name || '').trim(),
      city: String(city || '').trim(),
      address: String(address || '').trim(),
      pincode: pincode ? String(pincode).trim() : '',
      phone: phone ? String(phone).trim() : '',
      amenities: parsedAmenities,
      isActive: isActive !== undefined ? Boolean(isActive) : true
    });

    const createdScreens = [];
    if (Array.isArray(screens) && screens.length > 0) {
      for (const s of screens) {
        const seatMap = Array.isArray(s.seatMap) && s.seatMap.length > 0
          ? s.seatMap
          : buildSeatMap({
              rows: s.rows || 8,
              columns: s.columns || 12,
              vipRows: s.vipRows || [],
              premiumRows: s.premiumRows || [],
              unavailableSeats: s.unavailableSeats || []
            });

        const totalSeats = seatMap.filter((seat) => seat.isAvailable !== false).length;
        const screenDoc = await Screen.create({
          theatre: theatre._id,
          name: s.name,
          screenType: s.screenType || '2D',
          rows: Number(s.rows) || 8,
          columns: Number(s.columns) || 12,
          totalSeats,
          categoryPricing: {
            regular: Number(s.categoryPricing?.regular ?? 180),
            premium: Number(s.categoryPricing?.premium ?? 260),
            vip: Number(s.categoryPricing?.vip ?? 400)
          },
          seatMap
        });
        createdScreens.push(screenDoc);
      }
    }

    res.status(201).json({
      success: true,
      message: 'Theatre created successfully',
      data: {
        ...theatre.toObject(),
        screens: createdScreens
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a theatre
// @route   PUT /api/theatres/:id
// @access  Private/Admin
export const updateTheatre = async (req, res, next) => {
  try {
    const theatre = await Theatre.findById(req.params.id);
    if (!theatre) {
      res.status(404);
      throw new Error('Theatre not found');
    }

    const { name, city, address, pincode, phone, amenities, isActive } = req.body;
    const oldCity = theatre.city;

    if (name !== undefined) theatre.name = String(name).trim();
    if (city !== undefined) theatre.city = String(city).trim();
    if (address !== undefined) theatre.address = String(address).trim();
    if (pincode !== undefined) theatre.pincode = String(pincode).trim();
    if (phone !== undefined) theatre.phone = String(phone).trim();
    if (amenities !== undefined) {
      theatre.amenities = Array.isArray(amenities)
        ? amenities.map((a) => String(a).trim()).filter(Boolean)
        : String(amenities).split(',').map((a) => a.trim()).filter(Boolean);
    }
    if (isActive !== undefined) theatre.isActive = Boolean(isActive);

    const updated = await theatre.save();

    if (oldCity !== updated.city) {
      await Show.updateMany({ theatre: updated._id }, { $set: { city: updated.city } });
    }

    const screens = await Screen.find({ theatre: updated._id }).sort({ name: 1 });

    res.json({
      success: true,
      message: 'Theatre updated successfully',
      data: {
        ...updated.toObject(),
        screens
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a theatre
// @route   DELETE /api/theatres/:id
// @access  Private/Admin
export const deleteTheatre = async (req, res, next) => {
  try {
    const theatre = await Theatre.findById(req.params.id);
    if (!theatre) {
      res.status(404);
      throw new Error('Theatre not found');
    }

    const confirmedBookings = await Booking.exists({
      theatre: theatre._id,
      bookingStatus: 'confirmed'
    });

    if (confirmedBookings) {
      res.status(400);
      throw new Error('Cannot delete theatre with confirmed bookings. Deactivate it instead.');
    }

    await Show.deleteMany({ theatre: theatre._id });
    await Screen.deleteMany({ theatre: theatre._id });
    await theatre.deleteOne();

    res.json({
      success: true,
      message: 'Theatre and its screens deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get screens for a theatre
// @route   GET /api/theatres/:id/screens
// @access  Public
export const getScreensByTheatre = async (req, res, next) => {
  try {
    const screens = await Screen.find({ theatre: req.params.id }).sort({ name: 1 });
    res.json({
      success: true,
      data: screens
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a screen to a theatre
// @route   POST /api/theatres/:id/screens
// @access  Private/Admin
export const createScreen = async (req, res, next) => {
  try {
    const theatre = await Theatre.findById(req.params.id);
    if (!theatre) {
      res.status(404);
      throw new Error('Theatre not found');
    }

    const {
      name,
      screenType = '2D',
      rows = 8,
      columns = 12,
      categoryPricing,
      vipRows = [],
      premiumRows = [],
      unavailableSeats = [],
      seatMap: providedSeatMap
    } = req.body;

    const seatMap =
      Array.isArray(providedSeatMap) && providedSeatMap.length > 0
        ? providedSeatMap
        : buildSeatMap({ rows, columns, vipRows, premiumRows, unavailableSeats });

    const totalSeats = seatMap.filter((s) => s.isAvailable !== false).length;

    const screen = await Screen.create({
      theatre: theatre._id,
      name: String(name || '').trim(),
      screenType,
      rows: Number(rows),
      columns: Number(columns),
      totalSeats,
      categoryPricing: {
        regular: Number(categoryPricing?.regular ?? 180),
        premium: Number(categoryPricing?.premium ?? 260),
        vip: Number(categoryPricing?.vip ?? 400)
      },
      seatMap
    });

    res.status(201).json({
      success: true,
      message: 'Screen created successfully',
      data: screen
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a screen
// @route   PUT /api/theatres/:theatreId/screens/:screenId
// @access  Private/Admin
export const updateScreen = async (req, res, next) => {
  try {
    const screen = await Screen.findOne({
      _id: req.params.screenId,
      theatre: req.params.theatreId
    });

    if (!screen) {
      res.status(404);
      throw new Error('Screen not found');
    }

    const {
      name,
      screenType,
      rows,
      columns,
      categoryPricing,
      vipRows,
      premiumRows,
      unavailableSeats,
      isActive
    } = req.body;

    if (name !== undefined) screen.name = String(name).trim();
    if (screenType !== undefined) screen.screenType = screenType;
    if (isActive !== undefined) screen.isActive = Boolean(isActive);
    if (categoryPricing) {
      screen.categoryPricing = {
        regular: Number(categoryPricing.regular ?? screen.categoryPricing.regular),
        premium: Number(categoryPricing.premium ?? screen.categoryPricing.premium),
        vip: Number(categoryPricing.vip ?? screen.categoryPricing.vip)
      };
    }

    if (rows !== undefined || columns !== undefined || vipRows || premiumRows || unavailableSeats) {
      const nextRows = rows !== undefined ? Number(rows) : screen.rows;
      const nextCols = columns !== undefined ? Number(columns) : screen.columns;
      const seatMap = buildSeatMap({
        rows: nextRows,
        columns: nextCols,
        vipRows: vipRows || [],
        premiumRows: premiumRows || [],
        unavailableSeats: unavailableSeats || []
      });
      screen.rows = nextRows;
      screen.columns = nextCols;
      screen.seatMap = seatMap;
      screen.totalSeats = seatMap.filter((s) => s.isAvailable !== false).length;
    }

    const updated = await screen.save();

    res.json({
      success: true,
      message: 'Screen updated successfully',
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a screen
// @route   DELETE /api/theatres/:theatreId/screens/:screenId
// @access  Private/Admin
export const deleteScreen = async (req, res, next) => {
  try {
    const screen = await Screen.findOne({
      _id: req.params.screenId,
      theatre: req.params.theatreId
    });

    if (!screen) {
      res.status(404);
      throw new Error('Screen not found');
    }

    const confirmedBookings = await Booking.exists({
      screen: screen._id,
      bookingStatus: 'confirmed'
    });

    if (confirmedBookings) {
      res.status(400);
      throw new Error('Cannot delete a screen with confirmed bookings');
    }

    await Show.deleteMany({ screen: screen._id });
    await screen.deleteOne();

    res.json({
      success: true,
      message: 'Screen deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};
