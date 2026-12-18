import express from 'express';
import {
  downloadTicket,
  verifyTicket,
  getVerificationLogs
} from '../controllers/ticketController.js';
import { protect } from '../middleware/authMiddleware.js';
import { adminOnly } from '../middleware/adminMiddleware.js';

const router = express.Router();

router.get('/verifications', protect, adminOnly, getVerificationLogs);
router.post('/verify', protect, adminOnly, verifyTicket);
router.get('/:bookingId/download', protect, downloadTicket);

export default router;
