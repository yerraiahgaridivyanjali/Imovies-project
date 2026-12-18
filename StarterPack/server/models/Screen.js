import mongoose from 'mongoose';

const ScreenSeatSchema = new mongoose.Schema(
  {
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
      default: 'regular'
    },
    isAvailable: {
      type: Boolean,
      default: true
    }
  },
  { _id: false }
);

const ScreenSchema = new mongoose.Schema(
  {
    theatre: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Theatre',
      required: [true, 'Theatre reference is required']
    },
    name: {
      type: String,
      required: [true, 'Screen name is required'],
      trim: true
    },
    screenType: {
      type: String,
      enum: ['2D', '3D', 'IMAX', '4DX', 'Dolby'],
      default: '2D'
    },
    rows: {
      type: Number,
      required: [true, 'Number of rows is required'],
      min: [1, 'At least 1 row required'],
      max: [26, 'Maximum 26 rows supported']
    },
    columns: {
      type: Number,
      required: [true, 'Number of columns is required'],
      min: [1, 'At least 1 column required'],
      max: [30, 'Maximum 30 columns supported']
    },
    totalSeats: {
      type: Number,
      required: true,
      min: 1
    },
    categoryPricing: {
      regular: {
        type: Number,
        required: true,
        min: [0, 'Price cannot be negative'],
        default: 180
      },
      premium: {
        type: Number,
        required: true,
        min: [0, 'Price cannot be negative'],
        default: 260
      },
      vip: {
        type: Number,
        required: true,
        min: [0, 'Price cannot be negative'],
        default: 400
      }
    },
    seatMap: {
      type: [ScreenSeatSchema],
      required: true
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

ScreenSchema.index({ theatre: 1, name: 1 }, { unique: true });

export default mongoose.model('Screen', ScreenSchema);
