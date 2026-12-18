import mongoose from 'mongoose';

const BookedSeatItemSchema = new mongoose.Schema(
  {
    seatNumber: {
      type: String,
      required: true
    },
    category: {
      type: String,
      enum: ['regular', 'premium', 'vip'],
      required: true
    },
    price: {
      type: Number,
      required: true,
      min: 0
    }
  },
  { _id: false }
);

const BookingSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    show: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Show',
      required: true
    },
    movie: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Movie',
      required: true
    },
    theatre: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Theatre',
      required: true
    },
    screen: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Screen',
      required: true
    },
    seats: {
      type: [BookedSeatItemSchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one seat must be selected'
      }
    },
    seatNumbers: {
      type: [String],
      required: true
    },
    totalSeats: {
      type: Number,
      required: true,
      min: 1
    },
    ticketSubtotal: {
      type: Number,
      required: true,
      min: 0
    },
    convenienceFee: {
      type: Number,
      default: 0,
      min: 0
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0
    },
    showDate: {
      type: Date,
      required: true
    },
    dateStr: {
      type: String,
      required: true
    },
    showTime: {
      type: String,
      required: true
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending'
    },
    bookingStatus: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled', 'expired'],
      default: 'pending'
    },
    lockToken: {
      type: String,
      default: null
    },
    lockExpiresAt: {
      type: Date,
      default: null
    },
    qrCodeData: {
      type: String,
      default: ''
    },
    qrCodeImage: {
      type: String,
      default: ''
    },
    ticketVerified: {
      type: Boolean,
      default: false
    },
    verifiedAt: {
      type: Date,
      default: null
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    cancelledAt: {
      type: Date,
      default: null
    },
    cancellationReason: {
      type: String,
      default: ''
    },
    emailSent: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

BookingSchema.index({ user: 1, createdAt: -1 });
BookingSchema.index({ show: 1, bookingStatus: 1 });
BookingSchema.index({ paymentStatus: 1, bookingStatus: 1 });

export default mongoose.model('Booking', BookingSchema);
