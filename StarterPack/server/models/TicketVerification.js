import mongoose from 'mongoose';

const TicketVerificationSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null
    },
    bookingCode: {
      type: String,
      required: true,
      trim: true
    },
    show: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Show',
      default: null
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    status: {
      type: String,
      enum: ['accepted', 'rejected'],
      required: true
    },
    reason: {
      type: String,
      required: true
    },
    scannedPayload: {
      type: String,
      default: ''
    },
    verifiedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

TicketVerificationSchema.index({ bookingCode: 1, verifiedAt: -1 });
TicketVerificationSchema.index({ booking: 1 });

export default mongoose.model('TicketVerification', TicketVerificationSchema);
