import mongoose from 'mongoose';

const TheatreSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Theatre name is required'],
      trim: true
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true
    },
    address: {
      type: String,
      required: [true, 'Theatre address is required'],
      trim: true
    },
    pincode: {
      type: String,
      trim: true,
      default: ''
    },
    phone: {
      type: String,
      trim: true,
      default: ''
    },
    amenities: {
      type: [String],
      default: []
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

TheatreSchema.index({ city: 1, isActive: 1 });
TheatreSchema.index({ name: 1, city: 1 }, { unique: true });

export default mongoose.model('Theatre', TheatreSchema);
