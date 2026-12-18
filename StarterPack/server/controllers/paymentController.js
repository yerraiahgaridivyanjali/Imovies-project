import Booking from '../models/Booking.js';
import Payment from '../models/Payment.js';
import Seat from '../models/Seat.js';
import Show from '../models/Show.js';
import Movie from '../models/Movie.js';
import { getRazorpayInstance, verifyRazorpaySignature } from '../config/razorpay.js';
import { createSignedQRPayload, generateQRCodeDataURL } from '../utils/generateQRCode.js';
import { generateTicketPDF } from '../utils/generateTicket.js';
import { sendBookingConfirmationEmail } from '../utils/sendEmail.js';

const releaseBookingSeats = async (booking) => {
  await Seat.updateMany(
    {
      show: booking.show,
      seatNumber: { $in: booking.seatNumbers },
      lockToken: booking.lockToken,
      status: 'locked'
    },
    {
      $set: {
        status: 'available',
        lockedBy: null,
        lockedUntil: null,
        lockToken: null
      }
    }
  );
  const availableCount = await Seat.countDocuments({ show: booking.show, status: 'available' });
  await Show.findByIdAndUpdate(booking.show, { $set: { availableSeats: availableCount } });
};

// @desc    Create a Razorpay order for a pending booking
// @route   POST /api/payments/create-order
// @access  Private
export const createOrder = async (req, res, next) => {
  try {
    const { bookingId } = req.body;

    if (!bookingId) {
      res.status(400);
      throw new Error('bookingId is required');
    }

    const booking = await Booking.findById(bookingId)
      .populate('movie', 'title posterUrl')
      .populate('theatre', 'name city')
      .populate('screen', 'name');

    if (!booking) {
      res.status(404);
      throw new Error('Booking not found');
    }

    if (req.user.role !== 'admin' && String(booking.user) !== String(req.user._id)) {
      res.status(403);
      throw new Error('Not authorized to pay for this booking');
    }

    if (booking.paymentStatus === 'paid' || booking.bookingStatus === 'confirmed') {
      res.status(409);
      throw new Error('This booking has already been paid and confirmed');
    }

    if (booking.bookingStatus === 'cancelled' || booking.bookingStatus === 'expired') {
      res.status(400);
      throw new Error(`Cannot process payment for a ${booking.bookingStatus} booking`);
    }

    if (booking.lockExpiresAt && new Date(booking.lockExpiresAt) < new Date()) {
      booking.bookingStatus = 'expired';
      booking.paymentStatus = 'failed';
      await booking.save();
      await releaseBookingSeats(booking);
      res.status(400);
      throw new Error('Seat reservation expired. Please select your seats again.');
    }

    const amountInPaise = Math.round(booking.totalAmount * 100);
    if (amountInPaise < 100) {
      res.status(400);
      throw new Error('Order amount must be at least INR 1.00');
    }

    // Reuse an active created payment order for this booking if one exists
    const existingOrder = await Payment.findOne({
      booking: booking._id,
      status: 'created',
      amountInPaise
    }).sort({ createdAt: -1 });

    if (existingOrder) {
      return res.json({
        success: true,
        data: {
          orderId: existingOrder.razorpayOrderId,
          amount: existingOrder.amount,
          amountInPaise: existingOrder.amountInPaise,
          currency: existingOrder.currency,
          keyId: process.env.RAZORPAY_KEY_ID,
          booking
        }
      });
    }

    const razorpay = getRazorpayInstance();
    const order = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: booking.bookingCode,
      notes: {
        bookingId: String(booking._id),
        bookingCode: booking.bookingCode,
        userId: String(req.user._id)
      }
    });

    await Payment.create({
      booking: booking._id,
      user: req.user._id,
      razorpayOrderId: order.id,
      amount: booking.totalAmount,
      amountInPaise,
      currency: order.currency || 'INR',
      status: 'created'
    });

    res.json({
      success: true,
      data: {
        orderId: order.id,
        amount: booking.totalAmount,
        amountInPaise: order.amount,
        currency: order.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
        booking
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify Razorpay payment signature & confirm booking atomically
// @route   POST /api/payments/verify
// @access  Private
export const verifyPayment = async (req, res, next) => {
  try {
    const {
      bookingId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    } = req.body;

    if (!bookingId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      res.status(400);
      throw new Error('Missing required payment verification parameters');
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      res.status(404);
      throw new Error('Booking not found');
    }

    if (req.user.role !== 'admin' && String(booking.user) !== String(req.user._id)) {
      res.status(403);
      throw new Error('Not authorized to verify payment for this booking');
    }

    // Prevent duplicate payment processing
    const existingCapturedByPaymentId = await Payment.findOne({
      razorpayPaymentId: razorpay_payment_id,
      status: 'captured'
    });

    if (existingCapturedByPaymentId) {
      if (String(existingCapturedByPaymentId.booking) === String(booking._id)) {
        const confirmedBooking = await Booking.findById(booking._id)
          .populate('movie', 'title posterUrl duration language certificate')
          .populate('theatre', 'name city address')
          .populate('screen', 'name screenType')
          .populate('user', 'name email phone');

        return res.json({
          success: true,
          message: 'Payment already verified',
          data: confirmedBooking
        });
      }
      res.status(409);
      throw new Error('Duplicate payment detected: this payment ID is already linked to another booking');
    }

    if (booking.paymentStatus === 'paid' && booking.bookingStatus === 'confirmed') {
      res.status(409);
      throw new Error('Booking is already confirmed and paid');
    }

    const paymentRecord = await Payment.findOne({
      booking: booking._id,
      razorpayOrderId: razorpay_order_id
    });

    if (!paymentRecord) {
      res.status(404);
      throw new Error('Matching payment order record not found');
    }

    // Server-side HMAC SHA-256 verification (never trust client alone)
    const isSignatureValid = verifyRazorpaySignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature
    });

    if (!isSignatureValid) {
      paymentRecord.status = 'failed';
      paymentRecord.failureReason = 'Invalid Razorpay signature';
      await paymentRecord.save();

      res.status(400);
      throw new Error('Payment verification failed: invalid signature');
    }

    // Atomically confirm seats held by this booking's lockToken
    const seatConfirmResult = await Seat.updateMany(
      {
        show: booking.show,
        seatNumber: { $in: booking.seatNumbers },
        $or: [
          { status: 'locked', lockToken: booking.lockToken },
          { status: 'available' }
        ]
      },
      {
        $set: {
          status: 'booked',
          booking: booking._id,
          lockedBy: null,
          lockedUntil: null,
          lockToken: null
        }
      }
    );

    if (seatConfirmResult.modifiedCount !== booking.seatNumbers.length) {
      res.status(409);
      throw new Error('Seat lock expired and one or more seats were taken before payment completed. Please contact support for refund.');
    }

    const availableCount = await Seat.countDocuments({ show: booking.show, status: 'available' });
    await Show.findByIdAndUpdate(booking.show, {
      $addToSet: { bookedSeats: { $each: booking.seatNumbers } },
      $set: { availableSeats: availableCount }
    });

    // Generate cryptographically signed QR payload + DataURL
    const qrPayload = createSignedQRPayload(booking);
    const qrCodeImage = await generateQRCodeDataURL(qrPayload);

    booking.paymentStatus = 'paid';
    booking.bookingStatus = 'confirmed';
    booking.qrCodeData = qrPayload;
    booking.qrCodeImage = qrCodeImage;
    booking.lockExpiresAt = null;
    await booking.save();

    paymentRecord.razorpayPaymentId = razorpay_payment_id;
    paymentRecord.razorpaySignature = razorpay_signature;
    paymentRecord.status = 'captured';
    paymentRecord.paidAt = new Date();
    paymentRecord.rawResponse = {
      razorpay_order_id,
      razorpay_payment_id
    };
    await paymentRecord.save();

    await Movie.findByIdAndUpdate(booking.movie, {
      $inc: { popularityScore: booking.totalSeats }
    });

    const populatedBooking = await Booking.findById(booking._id)
      .populate('movie', 'title posterUrl duration language genre certificate')
      .populate('theatre', 'name city address')
      .populate('screen', 'name screenType')
      .populate('user', 'name email phone');

    // Generate PDF ticket and send confirmation email asynchronously
    generateTicketPDF(populatedBooking)
      .then((pdfBuffer) => sendBookingConfirmationEmail(populatedBooking, pdfBuffer))
      .then((mailResult) => {
        if (mailResult?.sent) {
          Booking.findByIdAndUpdate(booking._id, { $set: { emailSent: true } }).catch(() => {});
        }
      })
      .catch(() => {});

    res.json({
      success: true,
      message: 'Payment verified and booking confirmed successfully',
      data: populatedBooking
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Handle failed or cancelled Razorpay checkout payment
// @route   POST /api/payments/failure
// @access  Private
export const recordPaymentFailure = async (req, res, next) => {
  try {
    const { bookingId, razorpay_order_id, reason = 'Payment cancelled or failed by user' } = req.body;

    if (!bookingId) {
      res.status(400);
      throw new Error('bookingId is required');
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      res.status(404);
      throw new Error('Booking not found');
    }

    if (req.user.role !== 'admin' && String(booking.user) !== String(req.user._id)) {
      res.status(403);
      throw new Error('Not authorized');
    }

    if (booking.paymentStatus === 'paid') {
      return res.json({
        success: true,
        message: 'Booking is already paid',
        data: booking
      });
    }

    if (razorpay_order_id) {
      await Payment.findOneAndUpdate(
        { booking: booking._id, razorpayOrderId: razorpay_order_id, status: { $ne: 'captured' } },
        { $set: { status: 'failed', failureReason: String(reason) } }
      );
    }

    booking.paymentStatus = 'failed';
    booking.bookingStatus = 'cancelled';
    booking.cancelledAt = new Date();
    booking.cancellationReason = String(reason);
    await booking.save();

    await releaseBookingSeats(booking);

    res.json({
      success: true,
      message: 'Payment failure recorded and reserved seats released',
      data: booking
    });
  } catch (error) {
    next(error);
  }
};
