import User from '../models/User.js';
import Movie from '../models/Movie.js';
import Theatre from '../models/Theatre.js';
import Show from '../models/Show.js';
import Booking from '../models/Booking.js';
import TicketVerification from '../models/TicketVerification.js';

// @desc    Get Admin Dashboard Analytics & Summary
// @route   GET /api/admin/dashboard
// @access  Private/Admin
export const getAdminDashboard = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalMovies,
      totalTheatres,
      totalShows,
      totalBookings,
      confirmedBookingsCount,
      cancelledBookingsCount,
      revenueAgg,
      recentBookings,
      popularMovies,
      recentVerifications
    ] = await Promise.all([
      User.countDocuments({ role: 'customer' }),
      Movie.countDocuments({ status: { $ne: 'archived' } }),
      Theatre.countDocuments(),
      Show.countDocuments(),
      Booking.countDocuments(),
      Booking.countDocuments({ bookingStatus: 'confirmed' }),
      Booking.countDocuments({ bookingStatus: 'cancelled' }),
      Booking.aggregate([
        { $match: { paymentStatus: 'paid', bookingStatus: 'confirmed' } },
        { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' }, totalTickets: { $sum: '$totalSeats' } } }
      ]),
      Booking.find()
        .populate('user', 'name email')
        .populate('movie', 'title posterUrl')
        .populate('theatre', 'name city')
        .sort({ createdAt: -1 })
        .limit(8),
      Movie.find({ status: { $ne: 'archived' } })
        .sort({ popularityScore: -1, rating: -1 })
        .limit(6),
      TicketVerification.find()
        .populate('verifiedBy', 'name')
        .sort({ verifiedAt: -1 })
        .limit(6)
    ]);

    // Build 7-day daily revenue & booking chart series
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setUTCHours(0, 0, 0, 0);
    sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 6);

    const dailyAgg = await Booking.aggregate([
      {
        $match: {
          createdAt: { $gte: sevenDaysAgo },
          paymentStatus: 'paid',
          bookingStatus: 'confirmed'
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$totalAmount' },
          bookings: { $sum: 1 },
          tickets: { $sum: '$totalSeats' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const dailyMap = new Map(dailyAgg.map((item) => [item._id, item]));
    const revenueTrend = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(sevenDaysAgo);
      d.setUTCDate(sevenDaysAgo.getUTCDate() + i);
      const key = d.toISOString().split('T')[0];
      const existing = dailyMap.get(key);
      revenueTrend.push({
        date: key,
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
        revenue: existing?.revenue || 0,
        bookings: existing?.bookings || 0,
        tickets: existing?.tickets || 0
      });
    }

    // Movie revenue breakdown for bar chart
    const movieStatsAgg = await Booking.aggregate([
      { $match: { paymentStatus: 'paid', bookingStatus: 'confirmed' } },
      {
        $group: {
          _id: '$movie',
          revenue: { $sum: '$totalAmount' },
          ticketsSold: { $sum: '$totalSeats' },
          bookingsCount: { $sum: 1 }
        }
      },
      { $sort: { revenue: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'movies',
          localField: '_id',
          foreignField: '_id',
          as: 'movieInfo'
        }
      },
      { $unwind: '$movieInfo' },
      {
        $project: {
          title: '$movieInfo.title',
          revenue: 1,
          ticketsSold: 1,
          bookingsCount: 1
        }
      }
    ]);

    const totalRevenue = revenueAgg[0]?.totalRevenue || 0;
    const totalTicketsSold = revenueAgg[0]?.totalTickets || 0;

    res.json({
      success: true,
      data: {
        stats: {
          totalUsers,
          totalMovies,
          totalTheatres,
          totalShows,
          totalBookings,
          confirmedBookings: confirmedBookingsCount,
          cancelledBookings: cancelledBookingsCount,
          totalRevenue,
          totalTicketsSold
        },
        recentBookings,
        popularMovies,
        revenueTrend,
        topRevenueMovies: movieStatsAgg,
        recentVerifications
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    List users (Admin)
// @route   GET /api/admin/users
// @access  Private/Admin
export const getUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 }).limit(100);
    res.json({
      success: true,
      data: users
    });
  } catch (error) {
    next(error);
  }
};
