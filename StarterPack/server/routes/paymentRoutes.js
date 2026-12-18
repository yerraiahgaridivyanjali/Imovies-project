import express from 'express';
import { rateLimit } from 'express-rate-limit';
import {
  createOrder,
  verifyPayment,
  recordPaymentFailure
} from '../controllers/paymentController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 1000 : 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many payment requests. Please wait a moment and try again.'
  }
});

router.post('/create-order', protect, paymentLimiter, createOrder);
router.post('/verify', protect, paymentLimiter, verifyPayment);
router.post('/failure', protect, recordPaymentFailure);

export default router;
