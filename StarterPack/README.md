# IMOVIES — Movie Ticket Booking System

A full-stack MERN (MongoDB, Express.js, React.js, Node.js) Movie Ticket Booking Application built on top of the `StarterPack` foundation with end-to-end customer booking workflows, Razorpay payment processing, Cloudinary image uploads, PDFKit e-tickets, cryptographically signed QR codes, Nodemailer email confirmations, and a complete Administrator Dashboard.

---

## Key Features

### Customer Module
- **Home & Discovery**: Featured movie banner carousel with trailer modal, Currently Playing, Popular Movies, Upcoming Releases, global City Selector, and quick search/genre/language filters.
- **Movie Browsing & Details**: Search by title/director/genre, filter by genre, language, rating, and status (`now_showing`, `upcoming`), sort by popularity/rating/release date, and inspect full movie details with embedded theatre schedules.
- **Theatre & Showtime Selection**: City and 7-day date selection displaying active theatres, amenities, screen formats (`2D`, `3D`, `IMAX`, `4DX`, `Dolby`), ticket pricing tiers, and live available seat counts.
- **Interactive Seat Layout**: Graphical cinema layout grouped into **Regular**, **Premium**, and **VIP** tiers with central aisle spacing, seat availability legend, live fare calculation, and 10-minute atomic seat reservations.
- **Razorpay Payment Checkout**: Server-side order creation (`POST /api/payments/create-order`), Razorpay modal checkout, and strict server-side HMAC-SHA256 signature verification (`POST /api/payments/verify`) with duplicate payment protection.
- **Digital Tickets & Booking History**: Branded PDFKit e-ticket download containing a tamper-evident signed QR code, email confirmation attachment, and a `My Bookings` portal (`All`, `Upcoming`, `Previous`, `Cancelled`) with 2-hour cutoff cancellation support.

### Administrator Module
- **Analytics Dashboard**: Total users, movies, theatres, shows, bookings, total revenue, interactive 7-day revenue bar chart, top revenue movies chart, and recent bookings.
- **Movie Management**: Full CRUD with Cloudinary image uploads (and automatic `/uploads` fallback when Cloudinary env vars are unconfigured), genres, languages, trailers, cast, ratings, and featured flags.
- **Theatre & Screen Management**: Configure cities, theatre addresses, amenities, multiple screens, row/column dimensions, custom VIP/Premium rows, unavailable seats, and category pricing.
- **Showtime Management**: Schedule movie shows across theatre screens with automatic cleaning buffer and screen overlap conflict detection.
- **Booking Management**: Search/filter all bookings, inspect Razorpay payment details, download PDF tickets, and cancel eligible bookings.
- **QR Ticket Verification Scanner**: Live webcam QR scanner (`jsQR`), QR image file upload decoder, manual Booking ID lookup, and atomic duplicate-entry blocking with verification audit logs.

---

## Preserved Project Structure

```text
StarterPack/
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── index.css
│       ├── main.jsx
│       ├── components/     # Reusable UI + Movie, Seat, Ticket & Admin components
│       ├── context/        # AuthContext (auth, selected city, global toasts)
│       ├── layouts/        # DashboardLayout & AdminLayout
│       ├── pages/          # Customer, Auth & Admin pages
│       └── services/       # Axios API client & domain service modules
└── server/
    ├── .env.example
    ├── app.js
    ├── server.js
    ├── package.json
    ├── config/             # db.js, cloudinary.js, razorpay.js, email.js
    ├── controllers/        # auth, movie, theatre, show, booking, payment, ticket, admin
    ├── middleware/         # authMiddleware, adminMiddleware, uploadMiddleware, errorMiddleware
    ├── models/             # User, Movie, Theatre, Screen, Show, Seat, Booking, Payment, TicketVerification
    ├── routes/             # REST API route definitions
    ├── tests/              # End-to-end integration test suite (api.test.js)
    ├── uploads/            # Local upload fallback directory
    └── utils/              # generateToken, generateQRCode, generateTicket, sendEmail, seedData
```

---

## Installation & Setup

### Prerequisites
- **Node.js** v18+ (tested on v26.15.0)
- **MongoDB** (Local MongoDB Community Server or MongoDB Atlas)
- **Razorpay** Test Account (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`)
- **Cloudinary** Account (optional for cloud image storage; falls back to `/uploads` if unset)
- **SMTP Email** Account (optional for Nodemailer ticket emails)

### 1. Backend Setup

```bash
cd StarterPack/server
npm install
cp .env.example .env
```

Edit `StarterPack/server/.env`:
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb://localhost:27017/imovies
JWT_SECRET=replace_with_a_strong_random_secret
QR_SECRET=replace_with_a_qr_signing_secret

RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxxxxxxxx

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
EMAIL_FROM=IMOVIES <noreply@imovies.com>
```

Seed sample movies, theatres, screens, showtimes, and demo users:
```bash
npm run seed
```
Default seeded demo accounts (configurable via `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`):
- **Admin**: `admin@imovies.com` / `Admin@123456`
- **Customer**: `customer@imovies.com` / `Customer@123456`

Start the backend server:
```bash
npm run dev
```

### 2. Frontend Setup

```bash
cd StarterPack/client
npm install
cp .env.example .env
```

Edit `StarterPack/client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
VITE_RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxx
```

Start the frontend development server:
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## REST API Reference

| Module | Endpoint | Method | Access | Description |
| :--- | :--- | :--- | :--- | :--- |
| Auth | `/api/auth/register` | POST | Public | Register new customer account |
| Auth | `/api/auth/login` | POST | Public | Authenticate user & issue JWT |
| Auth | `/api/auth/me` | GET | Private | Get current user profile |
| Auth | `/api/auth/profile` | PUT | Private | Update profile or change password |
| Auth | `/api/auth/logout` | POST | Public | Logout confirmation |
| Movies | `/api/movies` | GET | Public | Search, filter, sort & paginate movies |
| Movies | `/api/movies/:id` | GET | Public | Get movie details & upcoming show count |
| Movies | `/api/movies` | POST | Admin | Create movie (supports poster/banner upload) |
| Movies | `/api/movies/:id` | PUT | Admin | Update movie & replace Cloudinary media |
| Movies | `/api/movies/:id` | DELETE | Admin | Delete movie (blocked if confirmed bookings exist) |
| Theatres | `/api/theatres/cities` | GET | Public | List active cities |
| Theatres | `/api/theatres` | GET | Public | List theatres with configured screens |
| Theatres | `/api/theatres/:id` | GET | Public | Get single theatre & screens |
| Theatres | `/api/theatres` | POST/PUT/DELETE | Admin | Create, update, delete theatres |
| Screens | `/api/theatres/:id/screens` | GET/POST | Public/Admin | List or create theatre screens & seat grid |
| Screens | `/api/theatres/:tId/screens/:sId` | PUT/DELETE | Admin | Update or delete theatre screen |
| Shows | `/api/shows` | GET | Public | Filter shows by movie, theatre, city, date |
| Shows | `/api/shows/:id` | GET | Public | Get show & live per-seat availability map |
| Shows | `/api/shows` | POST/PUT/DELETE | Admin | Manage showtimes with conflict prevention |
| Bookings | `/api/bookings` | POST | Private | Atomically lock seats & create pending booking |
| Bookings | `/api/bookings/my` | GET | Private | List customer bookings (`upcoming`/`previous`/`cancelled`) |
| Bookings | `/api/bookings/:id` | GET | Private | View booking & payment details |
| Bookings | `/api/bookings` | GET | Admin | Search & filter all customer bookings |
| Bookings | `/api/bookings/:id/cancel` | PATCH | Private/Admin | Cancel booking & release seats |
| Payments | `/api/payments/create-order` | POST | Private | Create Razorpay order on server |
| Payments | `/api/payments/verify` | POST | Private | Verify HMAC signature, confirm seats & generate QR |
| Payments | `/api/payments/failure` | POST | Private | Record failure & release locked seats |
| Tickets | `/api/tickets/:bookingId/download` | GET | Private | Download PDFKit e-ticket with QR code |
| Tickets | `/api/tickets/verify` | POST | Admin | Verify signed QR / Booking ID & block duplicate entry |
| Tickets | `/api/tickets/verifications` | GET | Admin | View QR scan audit history |
| Admin | `/api/admin/dashboard` | GET | Admin | Aggregated KPI stats, revenue trends & recent bookings |

---

## Security & Concurrency Highlights

1. **Double-Booking Prevention**: `POST /api/bookings` uses an atomic `Seat.updateMany` conditional filter with a unique `lockToken` and rollback safeguard so concurrent requests for overlapping seats can never both succeed, even on standalone MongoDB instances.
2. **Server-Side Payment Verification**: Razorpay orders are created strictly on the server from server-computed seat fares (`ticketSubtotal + 5% convenienceFee`). Payment confirmation requires valid HMAC-SHA256 signature verification (`crypto.timingSafeEqual`) and enforces unique `razorpayPaymentId` indexing.
3. **Tamper-Proof QR Codes & Duplicate Entry Protection**: QR tokens are HMAC-signed (`IMV1.<payload>.<signature>`). Gate verification performs an atomic `findOneAndUpdate({ ticketVerified: false })` transition so duplicate scans are strictly rejected with HTTP `409 Conflict`.
4. **Role-Based Access Control**: Public registration always sets `role: 'customer'`. Admin routes enforce `protect` + `adminOnly` middleware, and auth/payment routes apply `express-rate-limit` + `helmet`.

---

## Running Tests & Production Build

```bash
# Backend integration tests (requires running MongoDB instance)
cd StarterPack/server
npm test

# Frontend production build
cd StarterPack/client
npm run build
```
