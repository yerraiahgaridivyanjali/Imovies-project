import Movie from '../models/Movie.js';
import Show from '../models/Show.js';
import Booking from '../models/Booking.js';
import { deleteImage } from '../config/cloudinary.js';
import { persistUploadedImage } from '../middleware/uploadMiddleware.js';

const parseStringList = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((item) => String(item).trim()).filter(Boolean);
        }
      } catch {
        // Fallback to comma split
      }
    }
    return trimmed
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
};

const parseCastList = (value) => {
  if (!value) return [];
  let list = value;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        list = JSON.parse(trimmed);
      } catch {
        list = trimmed.split(',').map((s) => s.trim());
      }
    } else {
      list = trimmed.split(',').map((s) => s.trim());
    }
  }
  if (!Array.isArray(list)) return [];
  return list
    .map((entry) => {
      if (typeof entry === 'string') {
        const [name, role] = entry.split(' as ').map((p) => p.trim());
        return name ? { name, role: role || '' } : null;
      }
      if (entry && entry.name) {
        return { name: String(entry.name).trim(), role: String(entry.role || '').trim() };
      }
      return null;
    })
    .filter(Boolean);
};

// @desc    Get all movies with search, filter, sort, pagination
// @route   GET /api/movies
// @access  Public
export const getMovies = async (req, res, next) => {
  try {
    const {
      search,
      genre,
      language,
      minRating,
      status,
      featured,
      sort = 'releaseDate',
      page = 1,
      limit = 12
    } = req.query;

    const query = {};

    if (status && status !== 'all') {
      query.status = status;
    } else if (!status) {
      query.status = { $ne: 'archived' };
    }

    if (featured === 'true') {
      query.isFeatured = true;
    }

    if (genre && genre !== 'all') {
      query.genre = { $in: [new RegExp(`^${String(genre).trim()}$`, 'i')] };
    }

    if (language && language !== 'all') {
      query.language = { $in: [new RegExp(`^${String(language).trim()}$`, 'i')] };
    }

    if (minRating !== undefined && minRating !== '') {
      const ratingNum = Number(minRating);
      if (!Number.isNaN(ratingNum)) {
        query.rating = { $gte: ratingNum };
      }
    }

    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { title: regex },
        { director: regex },
        { description: regex },
        { genre: regex },
        { language: regex }
      ];
    }

    const sortOptions = {
      popular: { popularityScore: -1, rating: -1, releaseDate: -1 },
      rating: { rating: -1, popularityScore: -1 },
      releaseDate: { releaseDate: -1, createdAt: -1 },
      title: { title: 1 }
    };
    const sortBy = sortOptions[sort] || sortOptions.releaseDate;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const [movies, total, distinctGenres, distinctLanguages] = await Promise.all([
      Movie.find(query).sort(sortBy).skip(skip).limit(limitNum),
      Movie.countDocuments(query),
      Movie.distinct('genre', { status: { $ne: 'archived' } }),
      Movie.distinct('language', { status: { $ne: 'archived' } })
    ]);

    res.json({
      success: true,
      data: movies,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1
      },
      facets: {
        genres: distinctGenres.sort(),
        languages: distinctLanguages.sort()
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single movie details
// @route   GET /api/movies/:id
// @access  Public
export const getMovieById = async (req, res, next) => {
  try {
    const movie = await Movie.findById(req.params.id);
    if (!movie) {
      res.status(404);
      throw new Error('Movie not found');
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const upcomingShowsCount = await Show.countDocuments({
      movie: movie._id,
      status: 'scheduled',
      dateStr: { $gte: todayStr }
    });

    res.json({
      success: true,
      data: {
        ...movie.toObject(),
        upcomingShowsCount
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a movie (Admin)
// @route   POST /api/movies
// @access  Private/Admin
export const createMovie = async (req, res, next) => {
  try {
    const {
      title,
      description,
      genre,
      language,
      duration,
      releaseDate,
      director,
      cast,
      rating,
      certificate,
      posterUrl,
      bannerUrl,
      trailerUrl,
      status,
      isFeatured
    } = req.body;

    let finalPosterUrl = posterUrl || '';
    let posterPublicId = '';
    let finalBannerUrl = bannerUrl || '';
    let bannerPublicId = '';

    if (req.files?.poster?.[0]) {
      const uploadedPoster = await persistUploadedImage(req.files.poster[0], 'imovies/posters');
      finalPosterUrl = uploadedPoster.url;
      posterPublicId = uploadedPoster.publicId;
    }

    if (req.files?.banner?.[0]) {
      const uploadedBanner = await persistUploadedImage(req.files.banner[0], 'imovies/banners');
      finalBannerUrl = uploadedBanner.url;
      bannerPublicId = uploadedBanner.publicId;
    }

    if (!finalPosterUrl) {
      res.status(400);
      throw new Error('Movie poster image or posterUrl is required');
    }

    const parsedGenre = parseStringList(genre);
    const parsedLanguage = parseStringList(language);
    const parsedCast = parseCastList(cast);

    const movie = await Movie.create({
      title,
      description,
      genre: parsedGenre,
      language: parsedLanguage,
      duration: Number(duration),
      releaseDate,
      director,
      cast: parsedCast,
      rating: rating !== undefined && rating !== '' ? Number(rating) : 0,
      certificate: certificate || 'UA',
      posterUrl: finalPosterUrl,
      posterPublicId,
      bannerUrl: finalBannerUrl || finalPosterUrl,
      bannerPublicId,
      trailerUrl: trailerUrl || '',
      status: status || 'now_showing',
      isFeatured: isFeatured === true || isFeatured === 'true'
    });

    res.status(201).json({
      success: true,
      message: 'Movie created successfully',
      data: movie
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a movie (Admin)
// @route   PUT /api/movies/:id
// @access  Private/Admin
export const updateMovie = async (req, res, next) => {
  try {
    const movie = await Movie.findById(req.params.id);
    if (!movie) {
      res.status(404);
      throw new Error('Movie not found');
    }

    const {
      title,
      description,
      genre,
      language,
      duration,
      releaseDate,
      director,
      cast,
      rating,
      certificate,
      posterUrl,
      bannerUrl,
      trailerUrl,
      status,
      isFeatured
    } = req.body;

    if (req.files?.poster?.[0]) {
      const uploadedPoster = await persistUploadedImage(req.files.poster[0], 'imovies/posters');
      if (movie.posterPublicId) {
        await deleteImage(movie.posterPublicId);
      }
      movie.posterUrl = uploadedPoster.url;
      movie.posterPublicId = uploadedPoster.publicId;
    } else if (posterUrl) {
      movie.posterUrl = posterUrl;
    }

    if (req.files?.banner?.[0]) {
      const uploadedBanner = await persistUploadedImage(req.files.banner[0], 'imovies/banners');
      if (movie.bannerPublicId) {
        await deleteImage(movie.bannerPublicId);
      }
      movie.bannerUrl = uploadedBanner.url;
      movie.bannerPublicId = uploadedBanner.publicId;
    } else if (bannerUrl !== undefined) {
      movie.bannerUrl = bannerUrl || movie.posterUrl;
    }

    if (title !== undefined) movie.title = title;
    if (description !== undefined) movie.description = description;
    if (genre !== undefined) {
      const parsedGenre = parseStringList(genre);
      if (parsedGenre.length > 0) movie.genre = parsedGenre;
    }
    if (language !== undefined) {
      const parsedLang = parseStringList(language);
      if (parsedLang.length > 0) movie.language = parsedLang;
    }
    if (duration !== undefined) movie.duration = Number(duration);
    if (releaseDate !== undefined) movie.releaseDate = releaseDate;
    if (director !== undefined) movie.director = director;
    if (cast !== undefined) movie.cast = parseCastList(cast);
    if (rating !== undefined && rating !== '') movie.rating = Number(rating);
    if (certificate !== undefined) movie.certificate = certificate;
    if (trailerUrl !== undefined) movie.trailerUrl = trailerUrl;
    if (status !== undefined) movie.status = status;
    if (isFeatured !== undefined) movie.isFeatured = isFeatured === true || isFeatured === 'true';

    const updated = await movie.save();

    res.json({
      success: true,
      message: 'Movie updated successfully',
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a movie (Admin)
// @route   DELETE /api/movies/:id
// @access  Private/Admin
export const deleteMovie = async (req, res, next) => {
  try {
    const movie = await Movie.findById(req.params.id);
    if (!movie) {
      res.status(404);
      throw new Error('Movie not found');
    }

    const activeConfirmedBooking = await Booking.exists({
      movie: movie._id,
      bookingStatus: 'confirmed'
    });

    if (activeConfirmedBooking) {
      res.status(400);
      throw new Error('Cannot delete a movie that has confirmed bookings. Archive it instead.');
    }

    await Show.deleteMany({ movie: movie._id });

    if (movie.posterPublicId) await deleteImage(movie.posterPublicId);
    if (movie.bannerPublicId) await deleteImage(movie.bannerPublicId);

    await movie.deleteOne();

    res.json({
      success: true,
      message: 'Movie deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};
