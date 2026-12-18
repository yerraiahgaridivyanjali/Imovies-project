import express from 'express';
import {
  getCities,
  getTheatres,
  getTheatreById,
  createTheatre,
  updateTheatre,
  deleteTheatre,
  getScreensByTheatre,
  createScreen,
  updateScreen,
  deleteScreen
} from '../controllers/theatreController.js';
import { protect } from '../middleware/authMiddleware.js';
import { adminOnly } from '../middleware/adminMiddleware.js';

const router = express.Router();

router.get('/cities', getCities);
router.get('/', getTheatres);
router.get('/:id', getTheatreById);
router.post('/', protect, adminOnly, createTheatre);
router.put('/:id', protect, adminOnly, updateTheatre);
router.delete('/:id', protect, adminOnly, deleteTheatre);

router.get('/:id/screens', getScreensByTheatre);
router.post('/:id/screens', protect, adminOnly, createScreen);
router.put('/:theatreId/screens/:screenId', protect, adminOnly, updateScreen);
router.delete('/:theatreId/screens/:screenId', protect, adminOnly, deleteScreen);

export default router;
