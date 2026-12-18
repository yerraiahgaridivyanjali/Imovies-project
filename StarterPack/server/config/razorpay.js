import Razorpay from 'razorpay';
import crypto from 'crypto';

const PLACEHOLDERS = ['your_razorpay_key_id', 'your_razorpay_key_secret'];

export const isRazorpayConfigured = () => {
  const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = process.env;
  if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
    return false;
  }
  if (PLACEHOLDERS.includes(RAZORPAY_KEY_ID) || PLACEHOLDERS.includes(RAZORPAY_KEY_SECRET)) {
    return false;
  }
  return true;
};

export const getRazorpayInstance = () => {
  if (!isRazorpayConfigured()) {
    const err = new Error(
      'Razorpay payment gateway is not configured. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server/.env.'
    );
    err.statusCode = 503;
    throw err;
  }

  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
  });
};

export const verifyRazorpaySignature = ({ orderId, paymentId, signature }) => {
  if (!isRazorpayConfigured()) {
    return false;
  }
  if (!orderId || !paymentId || !signature) {
    return false;
  }

  const body = `${orderId}|${paymentId}`;
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  const receivedBuf = Buffer.from(String(signature), 'utf8');

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
};
