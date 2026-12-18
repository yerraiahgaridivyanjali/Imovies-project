# IMOVIES — Testing & Verification Report

This report records the automated verification checks executed against the `StarterPack` codebase.

## 1. Backend Integration Test Suite (`server/tests/api.test.js`)

Executed via `npm test` (`node --test tests/*.test.js`) against MongoDB 9.0 (`127.0.0.1:27017`):

| # | Test Suite | Verified Scenarios | Result |
| :--- | :--- | :--- | :--- |
| 1 | **Authentication & RBAC** | Customer registration forces `role: "customer"`, invalid login rejected (`401`), admin login succeeds (`200`), `/api/auth/me` token verification (`200`), customer blocked from `/api/admin/dashboard` (`403`). | Passed |
| 2 | **Movies CRUD & Filtering** | Admin movie creation (`201`), update (`200`), search + genre + language + minRating query filtering (`200`), movie deletion (`200`). | Passed |
| 3 | **Theatres, Screens & Show Conflicts** | Theatre creation (`201`), screen creation with 40 seats (`201`), valid show scheduling (`201`), overlapping screen schedule blocked (`409 Conflict`), past showtime rejected (`400`). | Passed |
| 4 | **Concurrency & Double-Booking Prevention** | Concurrent `POST /api/bookings` for overlapping seats (`['A1','A2']` vs `['A2','A3']`) resolves atomically (`201` + `409`), uncontested seat on losing request rolls back to `available`, server-side fare (`400 + 20 = 420`) verified. | Passed |
| 5 | **Razorpay Verification & Failure Release** | HMAC-SHA256 `verifyRazorpaySignature` validation, tampered signature rejected (`400`), valid signature confirms booking (`confirmed` + `paid`) and generates `IMV1.` QR token + PNG DataURL, payment failure releases locked seats back to `available`. | Passed |
| 6 | **PDF Ticket & QR Duplicate Blocking** | `/api/tickets/:bookingId/download` returns valid `%PDF-` binary (`application/pdf`), tampered QR rejected (`400`), first valid admin scan marks `ticketVerified: true` (`200`), second scan blocked (`409 Conflict`), used ticket cannot be cancelled (`400`). | Passed |
| 7 | **Cancellation & Admin Analytics** | Customer cancellation releases seats back to `available` (`200`), `/api/admin/dashboard` aggregates confirmed bookings (`1`), total revenue (`420`), and tickets sold (`2`). | Passed |

**Summary:** 7/7 test cases passed (`0` failed, `0` skipped) in ~2.91s.

## 2. Database Seeding Verification (`server/utils/seedData.js`)

Verified `seedDatabase()` against MongoDB (`127.0.0.1:27017/imovies_seed_check`, dropped after verification):
- Seeded **6** movies (`now_showing` & `upcoming`)
- Seeded **3** theatres with multi-screen layouts
- Seeded **60** scheduled shows
- Seeded **5,136** per-show `Seat` inventory records

## 3. Production Frontend Build (`client`)

Executed `npm run build` (`vite build`):
- Transformed **1,606** modules
- Built `dist/index.html` (`0.80 kB`), CSS bundle (`46.67 kB`), and JS bundle (`541.57 kB`) with exit code `0`.

## 4. Notes on External Third-Party Services

- **Razorpay Order Creation, Cloudinary Upload, and SMTP Email Dispatch**: Implemented with the official `razorpay`, `cloudinary`, and `nodemailer` SDKs and guarded by configuration checks; end-to-end live network calls to external Razorpay/Cloudinary/SMTP endpoints require valid credentials in `server/.env` and `client/.env`.
