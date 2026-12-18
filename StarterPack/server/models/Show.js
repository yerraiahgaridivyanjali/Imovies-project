import mongoose from 'mongoose';

const ShowSchema = new mongoose.Schema(
  {
    movie: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Movie',
      required: [true, 'Movie is required']
    },
    theatre: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Theatre',
      required: [true, 'Theatre is required']
    },
    screen: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Screen',
      required: [true, 'Screen is required']
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true
    },
    showDate: {
      type: Date,
      required: [true, 'Show date is required']
    },
    dateStr: {
      type: String,
      required: [true, 'Date string (YYYY-MM-DD) is required'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Invalid date string format']
    },
    startTime: {
      type: String,
      required: [true, 'Start time (HH:mm) is required'],
      match: [/^\d{2}:\d{2}$/, 'Start time must be in HH:mm format']
    },
    endTime: {
      type: String,
      required: [true, 'End time (HH:mm) is required']
    },
    startMinutes: {
      type: Number,
      required: true,
      min: 0,
      max: 1439
    },
    endMinutes: {
      type: Number,
      required: true
    },
    pricing: {
      regular: {
        type: Number,
        required: true,
        min: [0, 'Regular price cannot be negative']
      },
      premium: {
        type: Number,
        required: true,
        min: [0, 'Premium price cannot be negative']
      },
      vip: {
        type: Number,
        required: true,
        min: [0, 'VIP price cannot be negative']
      }
    },
    totalSeats: {
      type: Number,
      required: true,
      min: 1
    },
    availableSeats: {
      type: Number,
      required: true,
      min: 0
    },
    bookedSeats: {
      type: [String],
      default: []
    },
    status: {
      type: String,
      enum: ['scheduled', 'cancelled', 'completed'],
      default: 'scheduled'
    }
  },
  {
    timestamps: true
  }
);

ShowSchema.index({ movie: 1, city: 1, dateStr: 1, status: 1 });
ShowSchema.index({ screen: 1, dateStr: 1, status: 1 });
ShowSchema.index({ theatre: 1, dateStr: 1 });

export default mongoose.model('Show', ShowSchema);
