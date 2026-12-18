import express from 'express';
import {
  getMovies,
  getMovieById,
  createMovie,
  updateMovie,
  deleteMovie
} from '../controllers/movieController.js';
import { protect } from '../middleware/authMiddleware.js';
import { adminOnly } from '../middleware/adminMiddleware.js';
import { uploadImage } from '../middleware/uploadMiddleware.js';

const router = express.Router();

const movieUploadFields = uploadImage.fields([
  { name: 'poster', maxCount: 1 },
  { name: 'banner', maxCount: 1 }
]);

router.get('/', getMovies);
router.get('/:id', getMovieById);
router.post('/', protect, adminOnly, movieUploadFields, createMovie);
router.put('/:id', protect, adminOnly, movieUploadFields, updateMovie);
router.delete('/:id', protect, adminOnly, deleteMovie);

export default router;
