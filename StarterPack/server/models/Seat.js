import mongoose from 'mongoose';

const SeatSchema = new mongoose.Schema(
  {
    show: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Show',
      required: true
    },
    screen: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Screen',
      required: true
    },
    seatNumber: {
      type: String,
      required: true,
      trim: true
    },
    row: {
      type: String,
      required: true,
      trim: true
    },
    column: {
      type: Number,
      required: true,
      min: 1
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
    },
    status: {
      type: String,
      enum: ['available', 'locked', 'booked', 'unavailable'],
      default: 'available'
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null
    },
    lockedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    lockedUntil: {
      type: Date,
      default: null
    },
    lockToken: {
      type: String,
      default: null
    }
  },
  {
    timestamps: true
  }
);

SeatSchema.index({ show: 1, seatNumber: 1 }, { unique: true });
SeatSchema.index({ show: 1, status: 1 });
SeatSchema.index({ lockToken: 1 });

export default mongoose.model('Seat', SeatSchema);
