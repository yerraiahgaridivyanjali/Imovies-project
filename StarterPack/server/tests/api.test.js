import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import mongoose from 'mongoose';
import app from '../app.js';
import User from '../models/User.js';
import Movie from '../models/Movie.js';
import Theatre from '../models/Theatre.js';
import Screen from '../models/Screen.js';
import Show from '../models/Show.js';
import Seat from '../models/Seat.js';
import Booking from '../models/Booking.js';
import Payment from '../models/Payment.js';
import TicketVerification from '../models/TicketVerification.js';
import { verifyRazorpaySignature } from '../config/razorpay.js';

let server;
let baseUrl;
let adminToken;
let customerToken;
let customer2Token;
let movieId;
let theatreId;
let screenId;
let showId;
let bookingId;
let bookingCode;
let qrToken;

const TEST_MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/imovies_test_suite';
const TEST_RZP_SECRET = 'test_razorpay_secret_key_for_ci';

const request = async (path, { method = 'GET', token, body } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await res.json()
    : Buffer.from(await res.arrayBuffer());

  return { status: res.status, headers: res.headers, data };
};

before(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test_jwt_secret_imovies_12345';
  process.env.QR_SECRET = 'test_qr_secret_imovies_12345';
  process.env.RAZORPAY_KEY_ID = 'rzp_test_1234567890';
  process.env.RAZORPAY_KEY_SECRET = TEST_RZP_SECRET;

  await mongoose.connect(TEST_MONGO_URI);

  await Promise.all([
    User.deleteMany({}),
    Movie.deleteMany({}),
    Theatre.deleteMany({}),
    Screen.deleteMany({}),
    Show.deleteMany({}),
    Seat.deleteMany({}),
    Booking.deleteMany({}),
    Payment.deleteMany({}),
    TicketVerification.deleteMany({})
  ]);

  await User.create({
    name: 'Test Admin',
    email: 'admin@test.imovies.com',
    password: 'AdminPassword@123',
    role: 'admin',
    city: 'Mumbai'
  });

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('1. Authentication: Register enforces customer role, Login, Invalid creds, /me & RBAC', async () => {
  // Attempt privilege escalation on register
  const regRes = await request('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Customer One',
      email: 'cust1@test.com',
      password: 'Password@123',
      role: 'admin'
    }
  });
  assert.equal(regRes.status, 201);
  assert.equal(regRes.data.data.role, 'customer');
  customerToken = regRes.data.data.token;

  const reg2Res = await request('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Customer Two',
      email: 'cust2@test.com',
      password: 'Password@123'
    }
  });
  assert.equal(reg2Res.status, 201);
  customer2Token = reg2Res.data.data.token;

  // Invalid credentials
  const badLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { email: 'cust1@test.com', password: 'WrongPassword' }
  });
  assert.equal(badLogin.status, 401);

  // Admin login
  const adminLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@test.imovies.com', password: 'AdminPassword@123' }
  });
  assert.equal(adminLogin.status, 200);
  assert.equal(adminLogin.data.data.role, 'admin');
  adminToken = adminLogin.data.data.token;

  // /auth/me verification
  const meRes = await request('/api/auth/me', { token: customerToken });
  assert.equal(meRes.status, 200);
  assert.equal(meRes.data.data.email, 'cust1@test.com');

  // Admin authorization block on customer token
  const forbiddenRes = await request('/api/admin/dashboard', { token: customerToken });
  assert.equal(forbiddenRes.status, 403);
});

test('2. Movies CRUD, Search & Filtering', async () => {
  const createRes = await request('/api/movies', {
    method: 'POST',
    token: adminToken,
    body: {
      title: 'Interstellar Odyssey',
      description: 'A deep space odyssey through a wormhole.',
      genre: ['Sci-Fi', 'Adventure'],
      language: ['English', 'Hindi'],
      duration: 150,
      releaseDate: '2026-12-01',
      director: 'Christopher Nolan',
      cast: ['Matthew M as Cooper'],
      rating: 9.2,
      certificate: 'UA',
      posterUrl: 'https://example.com/poster.jpg',
      status: 'now_showing',
      isFeatured: true
    }
  });
  assert.equal(createRes.status, 201);
  movieId = createRes.data.data._id;

  // Update movie
  const updateRes = await request(`/api/movies/${movieId}`, {
    method: 'PUT',
    token: adminToken,
    body: { rating: 9.4 }
  });
  assert.equal(updateRes.status, 200);
  assert.equal(updateRes.data.data.rating, 9.4);

  // Search and filter
  const searchRes = await request('/api/movies?search=Odyssey&genre=Sci-Fi&language=Hindi&minRating=9');
  assert.equal(searchRes.status, 200);
  assert.equal(searchRes.data.data.length, 1);
  assert.equal(searchRes.data.data[0].title, 'Interstellar Odyssey');

  // Create temporary movie & delete it
  const tempRes = await request('/api/movies', {
    method: 'POST',
    token: adminToken,
    body: {
      title: 'Temp Movie',
      description: 'To be deleted',
      genre: ['Drama'],
      language: ['English'],
      duration: 100,
      releaseDate: '2026-12-01',
      director: 'Test Dir',
      posterUrl: 'https://example.com/temp.jpg'
    }
  });
  assert.equal(tempRes.status, 201);
  const delRes = await request(`/api/movies/${tempRes.data.data._id}`, {
    method: 'DELETE',
    token: adminToken
  });
  assert.equal(delRes.status, 200);
});

test('3. Theatres, Screens & Showtime Schedule Conflict Prevention', async () => {
  const theatreRes = await request('/api/theatres', {
    method: 'POST',
    token: adminToken,
    body: {
      name: 'IMOVIES Grand IMAX',
      city: 'Mumbai',
      address: 'Lower Parel, Mumbai',
      amenities: ['IMAX', 'Dolby Atmos']
    }
  });
  assert.equal(theatreRes.status, 201);
  theatreId = theatreRes.data.data._id;

  const screenRes = await request(`/api/theatres/${theatreId}/screens`, {
    method: 'POST',
    token: adminToken,
    body: {
      name: 'Screen 1',
      screenType: 'IMAX',
      rows: 5,
      columns: 8,
      categoryPricing: { regular: 200, premium: 300, vip: 500 }
    }
  });
  assert.equal(screenRes.status, 201);
  screenId = screenRes.data.data._id;
  assert.equal(screenRes.data.data.totalSeats, 40);

  const tomorrow = new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0];

  // Valid showtime at 14:00 (150 min + 15 min buffer -> ends 16:45)
  const showRes = await request('/api/shows', {
    method: 'POST',
    token: adminToken,
    body: {
      movieId,
      theatreId,
      screenId,
      showDate: tomorrow,
      startTime: '14:00',
      pricing: { regular: 200, premium: 300, vip: 500 }
    }
  });
  assert.equal(showRes.status, 201);
  showId = showRes.data.data._id;
  assert.equal(showRes.data.data.availableSeats, 40);

  // Overlapping showtime at 15:30 on same screen must fail with 409 Conflict
  const conflictRes = await request('/api/shows', {
    method: 'POST',
    token: adminToken,
    body: {
      movieId,
      theatreId,
      screenId,
      showDate: tomorrow,
      startTime: '15:30'
    }
  });
  assert.equal(conflictRes.status, 409);

  // Past showtime must fail with 400
  const pastRes = await request('/api/shows', {
    method: 'POST',
    token: adminToken,
    body: {
      movieId,
      theatreId,
      screenId,
      showDate: '2020-01-01',
      startTime: '12:00'
    }
  });
  assert.equal(pastRes.status, 400);
});

test('4. Atomic Seat Locking & Double-Booking Concurrency Prevention', async () => {
  // Concurrent booking attempts for overlapping seats A1, A2
  const [res1, res2] = await Promise.all([
    request('/api/bookings', {
      method: 'POST',
      token: customerToken,
      body: { showId, seatNumbers: ['A1', 'A2'] }
    }),
    request('/api/bookings', {
      method: 'POST',
      token: customer2Token,
      body: { showId, seatNumbers: ['A2', 'A3'] }
    })
  ]);

  const statuses = [res1.status, res2.status].sort();
  assert.deepEqual(statuses, [201, 409]);

  const res1Won = res1.status === 201;
  const winner = res1Won ? res1.data.data : res2.data.data;
  const loserUncontestedSeat = res1Won ? 'A3' : 'A1';
  bookingId = winner._id;
  bookingCode = winner.bookingCode;
  // Row A in 5 rows is Regular (200 * 2 = 400) + 5% convenience fee (20) = 420
  assert.equal(winner.ticketSubtotal, 400);
  assert.equal(winner.convenienceFee, 20);
  assert.equal(winner.totalAmount, 420);

  // Verify the losing concurrent request rolled back its uncontested seat cleanly!
  const showState = await request(`/api/shows/${showId}`);
  const rolledBackSeat = showState.data.data.seats.find(
    (s) => s.seatNumber === loserUncontestedSeat
  );
  assert.equal(rolledBackSeat.status, 'available');
});

test('5. Razorpay Signature Verification, Duplicate Payment Prevention & Failure Release', async () => {
  // Verify HMAC helper directly
  const sampleOrderId = 'order_test_999';
  const samplePaymentId = 'pay_test_888';
  const validSig = crypto
    .createHmac('sha256', TEST_RZP_SECRET)
    .update(`${sampleOrderId}|${samplePaymentId}`)
    .digest('hex');

  assert.equal(
    verifyRazorpaySignature({ orderId: sampleOrderId, paymentId: samplePaymentId, signature: validSig }),
    true
  );
  assert.equal(
    verifyRazorpaySignature({ orderId: sampleOrderId, paymentId: samplePaymentId, signature: 'tampered_sig' }),
    false
  );

  // Create a Payment order record directly matching Razorpay order creation flow for signature verification test
  const bookingDoc = await Booking.findById(bookingId);
  await Payment.create({
    booking: bookingDoc._id,
    user: bookingDoc.user,
    razorpayOrderId: sampleOrderId,
    amount: bookingDoc.totalAmount,
    amountInPaise: bookingDoc.totalAmount * 100,
    currency: 'INR',
    status: 'created'
  });

  // Invalid signature must be rejected
  const badVerify = await request('/api/payments/verify', {
    method: 'POST',
    token: bookingDoc.user.equals((await User.findOne({ email: 'cust1@test.com' }))._id)
      ? customerToken
      : customer2Token,
    body: {
      bookingId,
      razorpay_order_id: sampleOrderId,
      razorpay_payment_id: samplePaymentId,
      razorpay_signature: 'invalid_signature_hex'
    }
  });
  assert.equal(badVerify.status, 400);

  // Valid signature confirms booking and generates signed QR code
  const ownerToken = bookingDoc.user.equals((await User.findOne({ email: 'cust1@test.com' }))._id)
    ? customerToken
    : customer2Token;

  const okVerify = await request('/api/payments/verify', {
    method: 'POST',
    token: ownerToken,
    body: {
      bookingId,
      razorpay_order_id: sampleOrderId,
      razorpay_payment_id: samplePaymentId,
      razorpay_signature: validSig
    }
  });
  assert.equal(okVerify.status, 200);
  assert.equal(okVerify.data.data.bookingStatus, 'confirmed');
  assert.equal(okVerify.data.data.paymentStatus, 'paid');
  assert.ok(okVerify.data.data.qrCodeData.startsWith('IMV1.'));
  assert.ok(okVerify.data.data.qrCodeImage.startsWith('data:image/png;base64,'));
  qrToken = okVerify.data.data.qrCodeData;

  // Test payment failure on a new booking releases seats back to available
  const failBookingRes = await request('/api/bookings', {
    method: 'POST',
    token: customer2Token,
    body: { showId, seatNumbers: ['B1'] }
  });
  assert.equal(failBookingRes.status, 201);
  const failId = failBookingRes.data.data._id;

  const failReport = await request('/api/payments/failure', {
    method: 'POST',
    token: customer2Token,
    body: { bookingId: failId, reason: 'Card declined' }
  });
  assert.equal(failReport.status, 200);

  const showAfterFail = await request(`/api/shows/${showId}`);
  const seatB1 = showAfterFail.data.data.seats.find((s) => s.seatNumber === 'B1');
  assert.equal(seatB1.status, 'available');
});

test('6. PDF Ticket Generation & QR Verification with Duplicate Entry Blocking', async () => {
  const bookingDoc = await Booking.findById(bookingId);
  const ownerToken = bookingDoc.user.equals((await User.findOne({ email: 'cust1@test.com' }))._id)
    ? customerToken
    : customer2Token;

  // Download PDF ticket
  const pdfRes = await request(`/api/tickets/${bookingId}/download`, { token: ownerToken });
  assert.equal(pdfRes.status, 200);
  assert.equal(pdfRes.headers.get('content-type'), 'application/pdf');
  assert.ok(pdfRes.data.subarray(0, 5).toString() === '%PDF-');

  // Tampered QR payload must be rejected
  const tamperedVerify = await request('/api/tickets/verify', {
    method: 'POST',
    token: adminToken,
    body: { qrData: `${qrToken}tamper` }
  });
  assert.equal(tamperedVerify.status, 400);

  // First valid scan by admin must succeed
  const firstScan = await request('/api/tickets/verify', {
    method: 'POST',
    token: adminToken,
    body: { qrData: qrToken }
  });
  assert.equal(firstScan.status, 200);
  assert.equal(firstScan.data.data.ticketVerified, true);

  // Second scan of same ticket must be blocked with 409 Conflict
  const secondScan = await request('/api/tickets/verify', {
    method: 'POST',
    token: adminToken,
    body: { bookingCode }
  });
  assert.equal(secondScan.status, 409);

  // Used ticket cannot be cancelled by customer
  const cancelUsed = await request(`/api/bookings/${bookingId}/cancel`, {
    method: 'PATCH',
    token: ownerToken,
    body: { reason: 'Trying to cancel after entry' }
  });
  assert.equal(cancelUsed.status, 400);
});

test('7. Booking Cancellation Releases Seats & Admin Dashboard Stats', async () => {
  // Create a booking and cancel it before payment
  const bRes = await request('/api/bookings', {
    method: 'POST',
    token: customerToken,
    body: { showId, seatNumbers: ['C1', 'C2'] }
  });
  assert.equal(bRes.status, 201);
  const tempBookingId = bRes.data.data._id;

  const cancelRes = await request(`/api/bookings/${tempBookingId}/cancel`, {
    method: 'PATCH',
    token: customerToken,
    body: { reason: 'Changed plan' }
  });
  assert.equal(cancelRes.status, 200);

  const showAfterCancel = await request(`/api/shows/${showId}`);
  const seatC1 = showAfterCancel.data.data.seats.find((s) => s.seatNumber === 'C1');
  assert.equal(seatC1.status, 'available');

  // Admin dashboard analytics check
  const dashRes = await request('/api/admin/dashboard', { token: adminToken });
  assert.equal(dashRes.status, 200);
  assert.equal(dashRes.data.data.stats.confirmedBookings, 1);
  assert.equal(dashRes.data.data.stats.totalRevenue, 420);
  assert.equal(dashRes.data.data.stats.totalTicketsSold, 2);
});
