import mongoose from 'mongoose';

const CastMemberSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    role: {
      type: String,
      trim: true,
      default: ''
    }
  },
  { _id: false }
);

const MovieSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Movie title is required'],
      trim: true,
      maxlength: [160, 'Movie title cannot exceed 160 characters']
    },
    slug: {
      type: String,
      trim: true,
      lowercase: true
    },
    description: {
      type: String,
      required: [true, 'Movie description is required'],
      trim: true
    },
    genre: {
      type: [String],
      required: [true, 'At least one genre is required'],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one genre is required'
      }
    },
    language: {
      type: [String],
      required: [true, 'At least one language is required'],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one language is required'
      }
    },
    duration: {
      type: Number,
      required: [true, 'Duration in minutes is required'],
      min: [1, 'Duration must be at least 1 minute']
    },
    releaseDate: {
      type: Date,
      required: [true, 'Release date is required']
    },
    director: {
      type: String,
      required: [true, 'Director name is required'],
      trim: true
    },
    cast: {
      type: [CastMemberSchema],
      default: []
    },
    rating: {
      type: Number,
      min: [0, 'Rating cannot be negative'],
      max: [10, 'Rating cannot exceed 10'],
      default: 0
    },
    certificate: {
      type: String,
      enum: ['U', 'UA', 'A', 'S', 'PG', 'PG-13', 'R'],
      default: 'UA'
    },
    posterUrl: {
      type: String,
      required: [true, 'Poster image is required'],
      trim: true
    },
    posterPublicId: {
      type: String,
      default: ''
    },
    bannerUrl: {
      type: String,
      trim: true,
      default: ''
    },
    bannerPublicId: {
      type: String,
      default: ''
    },
    trailerUrl: {
      type: String,
      trim: true,
      default: ''
    },
    status: {
      type: String,
      enum: ['now_showing', 'upcoming', 'archived'],
      default: 'now_showing'
    },
    isFeatured: {
      type: Boolean,
      default: false
    },
    popularityScore: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

MovieSchema.index(
  { title: 'text', description: 'text', director: 'text' },
  { default_language: 'english', language_override: 'textSearchLanguage' }
);
MovieSchema.index({ status: 1, releaseDate: -1 });
MovieSchema.index({ genre: 1 });
MovieSchema.index({ language: 1 });
MovieSchema.index({ rating: -1 });

MovieSchema.pre('save', function (next) {
  if (this.isModified('title') || !this.slug) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
  }
  if (!this.bannerUrl && this.posterUrl) {
    this.bannerUrl = this.posterUrl;
  }
  next();
});

export default mongoose.model('Movie', MovieSchema);
