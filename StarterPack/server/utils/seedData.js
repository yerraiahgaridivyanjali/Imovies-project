import dotenv from 'dotenv';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Movie from '../models/Movie.js';
import Theatre from '../models/Theatre.js';
import Screen from '../models/Screen.js';
import Show from '../models/Show.js';
import Seat from '../models/Seat.js';

dotenv.config();

const buildSeatMap = (rows = 8, columns = 12) => {
  const seatMap = [];
  for (let r = 0; r < rows; r++) {
    const rowLabel = String.fromCharCode(65 + r);
    const ratio = (r + 1) / rows;
    let category = 'regular';
    if (ratio > 0.75) category = 'vip';
    else if (ratio > 0.4) category = 'premium';

    for (let c = 1; c <= columns; c++) {
      seatMap.push({
        seatNumber: `${rowLabel}${c}`,
        row: rowLabel,
        column: c,
        category,
        isAvailable: true
      });
    }
  }
  return seatMap;
};

const getLocalDateStr = (offsetDays) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const sampleMovies = [
  {
    title: 'Eclipse of Orion',
    description:
      'When an uncharted deep-space signal disrupts orbital defense grids across Earth, a rogue astrophysicist and a veteran pilot embark on a perilous mission past Jupiter to rewrite humanity’s survival.',
    genre: ['Sci-Fi', 'Action', 'Thriller'],
    language: ['English', 'Hindi'],
    duration: 148,
    releaseDate: new Date('2026-11-20'),
    director: 'Aarav Menon',
    cast: [
      { name: 'Vikramaditya Rao', role: 'Commander Kabir' },
      { name: 'Elena Vance', role: 'Dr. Maya Lin' },
      { name: 'Rohan Kapoor', role: 'Flight Engineer Dev' }
    ],
    rating: 8.9,
    certificate: 'UA',
    posterUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1600&q=80',
    trailerUrl: 'https://www.youtube.com/watch?v=YoHD9XEInc0',
    status: 'now_showing',
    isFeatured: true,
    popularityScore: 95
  },
  {
    title: 'Crown of Fire',
    description:
      'An epic historical action saga chronicling the rise of a fearless warrior queen who unites fragmented kingdoms against an invading armada.',
    genre: ['Action', 'Drama', 'Adventure'],
    language: ['Telugu', 'Hindi', 'Tamil'],
    duration: 162,
    releaseDate: new Date('2026-12-05'),
    director: 'S. Karthikeya',
    cast: [
      { name: 'Anushka Sen', role: 'Queen Rudrama' },
      { name: 'Siddharth Verma', role: 'General Rudra' },
      { name: 'Prakash Narayan', role: 'Mahamantri' }
    ],
    rating: 9.1,
    certificate: 'UA',
    posterUrl: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1600&q=80',
    trailerUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    status: 'now_showing',
    isFeatured: true,
    popularityScore: 98
  },
  {
    title: 'Midnight in Malabar',
    description:
      'A gripping neo-noir mystery set along the monsoon-drenched coast of Kochi, where an investigative journalist unravels a decades-old maritime conspiracy.',
    genre: ['Mystery', 'Crime', 'Drama'],
    language: ['Malayalam', 'Hindi', 'Tamil'],
    duration: 136,
    releaseDate: new Date('2026-12-01'),
    director: 'Nandita Varma',
    cast: [
      { name: 'Fahadh Krishnan', role: 'Arjun Nair' },
      { name: 'Meera Iyer', role: 'Inspector Kavya' }
    ],
    rating: 8.6,
    certificate: 'UA',
    posterUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=1600&q=80',
    trailerUrl: 'https://www.youtube.com/watch?v=ysz5S6PUM-U',
    status: 'now_showing',
    isFeatured: true,
    popularityScore: 84
  },
  {
    title: 'Dune: Sovereign Sands',
    description:
      'Across endless crimson dunes, rival desert houses collide for control of a crystalline energy source capable of bending space-time across star systems.',
    genre: ['Sci-Fi', 'Adventure', 'Drama'],
    language: ['English', 'Hindi'],
    duration: 166,
    releaseDate: new Date('2026-12-10'),
    director: 'Denis Laurent',
    cast: [
      { name: 'Liam Mercer', role: 'Paul Aurelius' },
      { name: 'Zara Sterling', role: 'Chani' }
    ],
    rating: 9.0,
    certificate: 'UA',
    posterUrl: 'https://images.unsplash.com/photo-1509316785289-025f5b846b35?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1547234935-80c7145ec969?auto=format&fit=crop&w=1600&q=80',
    trailerUrl: 'https://www.youtube.com/watch?v=Way9Dexny3w',
    status: 'now_showing',
    isFeatured: true,
    popularityScore: 93
  },
  {
    title: 'Velvet Symphony',
    description:
      'Two rival concert pianists forced to share a historic conservatory in Vienna discover unexpected harmony while preparing for the competition of a lifetime.',
    genre: ['Romance', 'Drama', 'Music'],
    language: ['English'],
    duration: 124,
    releaseDate: new Date('2026-11-28'),
    director: 'Claire Moreau',
    cast: [
      { name: 'Julian Mercer', role: 'Leo Vance' },
      { name: 'Ananya Sen', role: 'Tara Deshmukh' }
    ],
    rating: 8.2,
    certificate: 'U',
    posterUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1507838153414-b4b713384a76?auto=format&fit=crop&w=1600&q=80',
    trailerUrl: 'https://www.youtube.com/watch?v=0pdqf4P9MB8',
    status: 'now_showing',
    isFeatured: false,
    popularityScore: 76
  },
  {
    title: 'Kalki Chronicles: Dawn',
    description:
      'In a futuristic metropolis suspended above the clouds, an unlikely protector awakens an ancient artifact to restore balance to a divided world.',
    genre: ['Action', 'Sci-Fi', 'Adventure'],
    language: ['Telugu', 'Hindi', 'Tamil', 'Kannada'],
    duration: 168,
    releaseDate: new Date('2026-12-12'),
    director: 'Nag Ashwin Rao',
    cast: [
      { name: 'Prabhas Reddy', role: 'Bhairava' },
      { name: 'Deepika Nair', role: 'Sumathi' },
      { name: 'Kamal Hasan', role: 'Supreme Yaskin' }
    ],
    rating: 8.8,
    certificate: 'UA',
    posterUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=1600&q=80',
    trailerUrl: 'https://www.youtube.com/watch?v=kQDd1AhGIHk',
    status: 'now_showing',
    isFeatured: false,
    popularityScore: 91
  },
  {
    title: 'Shadow of the Citadel',
    description:
      'A decorated intelligence officer returns from exile when a syndicate infiltrates the country’s financial core, sparking a high-stakes cat-and-mouse chase.',
    genre: ['Thriller', 'Action', 'Crime'],
    language: ['Hindi', 'Tamil'],
    duration: 142,
    releaseDate: new Date('2026-12-08'),
    director: 'Vikramaditya Sen',
    cast: [
      { name: 'Hrithik Malhotra', role: 'Major Kabir' },
      { name: 'Nayanthara Devi', role: 'Agent Rhea' }
    ],
    rating: 8.4,
    certificate: 'UA',
    posterUrl: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=1600&q=80',
    trailerUrl: 'https://www.youtube.com/watch?v=EXeTwQWrcwY',
    status: 'now_showing',
    isFeatured: false,
    popularityScore: 82
  },
  {
    title: 'Chasing Monsoons',
    description:
      'Two estranged childhood friends accidentally book the same heritage train cabin across Western India, turning a chaotic detour into a second chance at love.',
    genre: ['Comedy', 'Romance', 'Drama'],
    language: ['Hindi', 'English'],
    duration: 128,
    releaseDate: new Date('2026-12-14'),
    director: 'Zoya Kapoor',
    cast: [
      { name: 'Ranbir Desai', role: 'Aditya' },
      { name: 'Alia Krishnan', role: 'Naina' }
    ],
    rating: 8.1,
    certificate: 'U',
    posterUrl: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1524985069026-dd778a71c7b4?auto=format&fit=crop&w=1600&q=80',
    trailerUrl: 'https://www.youtube.com/watch?v=0pdqf4P9MB8',
    status: 'now_showing',
    isFeatured: false,
    popularityScore: 78
  },
  {
    title: 'Neon Protocol',
    description:
      'In a hyper-connected metropolis of 2049, a white-hat security architect races against time after her neural identity is framed for an international heist.',
    genre: ['Thriller', 'Sci-Fi', 'Action'],
    language: ['English', 'Hindi'],
    duration: 132,
    releaseDate: new Date('2027-01-15'),
    director: 'Rishabh Malhotra',
    cast: [
      { name: 'Zoya Akhtar', role: 'Nadia Roy' },
      { name: 'Kabir Bedi', role: 'Director Cole' }
    ],
    rating: 8.5,
    certificate: 'UA',
    posterUrl: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1600&q=80',
    trailerUrl: 'https://www.youtube.com/watch?v=YoHD9XEInc0',
    status: 'upcoming',
    isFeatured: false,
    popularityScore: 68
  },
  {
    title: 'Whispers of Ladakh',
    description:
      'A heartwarming adventure following three childhood friends on a motorcycle expedition across the highest Himalayan passes to restore a forgotten village school.',
    genre: ['Adventure', 'Comedy', 'Drama'],
    language: ['Hindi'],
    duration: 140,
    releaseDate: new Date('2027-01-26'),
    director: 'Farhan Qureshi',
    cast: [
      { name: 'Ishaan Sharma', role: 'Aryan' },
      { name: 'Sanya Roy', role: 'Meera' }
    ],
    rating: 8.4,
    certificate: 'U',
    posterUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1600&q=80',
    trailerUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    status: 'upcoming',
    isFeatured: false,
    popularityScore: 64
  },
  {
    title: 'Starlight Express 2099',
    description:
      'A curious young inventor and her clockwork owl board an interstellar steam train on a quest to relight the fading stars of the Andromeda frontier.',
    genre: ['Animation', 'Adventure', 'Family'],
    language: ['English', 'Hindi', 'Tamil'],
    duration: 115,
    releaseDate: new Date('2027-02-05'),
    director: 'Maya Takahashi',
    cast: [
      { name: 'Aanya Verma', role: 'Lyra (Voice)' },
      { name: 'Neil Fernandes', role: 'Captain Pip (Voice)' }
    ],
    rating: 8.3,
    certificate: 'U',
    posterUrl: 'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1600&q=80',
    trailerUrl: 'https://www.youtube.com/watch?v=ysz5S6PUM-U',
    status: 'upcoming',
    isFeatured: false,
    popularityScore: 61
  },
  {
    title: 'The Last Verdict',
    description:
      'Inside a high-profile courtroom drama, a principled defense attorney uncovers forged forensic files that threaten to implicate the city’s most respected judge.',
    genre: ['Crime', 'Drama', 'Mystery'],
    language: ['Tamil', 'Telugu', 'Hindi'],
    duration: 145,
    releaseDate: new Date('2027-02-14'),
    director: 'Vetrimaaran S.',
    cast: [
      { name: 'Suriya Narayanan', role: 'Advocate Vikram' },
      { name: 'Revathi Menon', role: 'Justice Padma' }
    ],
    rating: 8.7,
    certificate: 'UA',
    posterUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1505664194779-8beaceb93744?auto=format&fit=crop&w=1600&q=80',
    trailerUrl: 'https://www.youtube.com/watch?v=EXeTwQWrcwY',
    status: 'upcoming',
    isFeatured: false,
    popularityScore: 70
  }
];

const theatreSpecs = [
  {
    name: 'IMOVIES IMAX Palladium',
    city: 'Mumbai',
    address: 'Lower Parel, Senapati Bapat Marg, Mumbai',
    pincode: '400013',
    phone: '022-40012233',
    amenities: ['IMAX Laser', 'Dolby Atmos', 'Recliner Seats', 'Valet Parking'],
    screens: [
      { name: 'Screen 1 - IMAX', screenType: 'IMAX', rows: 8, columns: 12, pricing: { regular: 240, premium: 360, vip: 550 } },
      { name: 'Screen 2 - Dolby', screenType: 'Dolby', rows: 7, columns: 10, pricing: { regular: 200, premium: 300, vip: 450 } }
    ]
  },
  {
    name: 'IMOVIES Luxe Orion Mall',
    city: 'Bengaluru',
    address: 'Dr Rajkumar Road, Rajajinagar, Bengaluru',
    pincode: '560055',
    phone: '080-41129900',
    amenities: ['4DX', 'Dolby Atmos', 'Gourmet Lounge', 'Wheelchair Access'],
    screens: [
      { name: 'Audi 1 - Luxe', screenType: '3D', rows: 8, columns: 12, pricing: { regular: 220, premium: 320, vip: 480 } },
      { name: 'Audi 2 - 4DX', screenType: '4DX', rows: 7, columns: 10, pricing: { regular: 260, premium: 380, vip: 560 } }
    ]
  },
  {
    name: 'IMOVIES AMB Grand',
    city: 'Hyderabad',
    address: 'Gachibowli - Miyapur Rd, Kondapur, Hyderabad',
    pincode: '500084',
    phone: '040-67891122',
    amenities: ['Laser Projection', 'Dolby Atmos', 'VIP Lounge', 'Food Court'],
    screens: [
      { name: 'Screen 1 - Grand', screenType: 'IMAX', rows: 8, columns: 12, pricing: { regular: 190, premium: 290, vip: 450 } },
      { name: 'Screen 2 - Gold', screenType: '2D', rows: 7, columns: 10, pricing: { regular: 160, premium: 250, vip: 390 } }
    ]
  },
  {
    name: 'IMOVIES Select Citywalk',
    city: 'Delhi',
    address: 'A-3 District Centre, Saket, New Delhi',
    pincode: '110017',
    phone: '011-45678900',
    amenities: ['IMAX Laser', 'Dolby Atmos', 'In-Seat Dining', 'Metro Access'],
    screens: [
      { name: 'Audi 1 - IMAX', screenType: 'IMAX', rows: 8, columns: 12, pricing: { regular: 250, premium: 370, vip: 580 } },
      { name: 'Audi 2 - Premier', screenType: '3D', rows: 7, columns: 10, pricing: { regular: 210, premium: 310, vip: 460 } }
    ]
  }
];

export const seedDatabase = async () => {
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@imovies.com';
  const adminPass = process.env.SEED_ADMIN_PASSWORD || 'Admin@123456';
  const customerEmail = process.env.SEED_CUSTOMER_EMAIL || 'customer@imovies.com';
  const customerPass = process.env.SEED_CUSTOMER_PASSWORD || 'Customer@123456';

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: 'IMOVIES Admin',
      email: adminEmail,
      password: adminPass,
      role: 'admin',
      city: 'Mumbai',
      phone: '9876543210'
    });
  }

  let customer = await User.findOne({ email: customerEmail });
  if (!customer) {
    customer = await User.create({
      name: 'Aarav Sharma',
      email: customerEmail,
      password: customerPass,
      role: 'customer',
      city: 'Mumbai',
      phone: '9123456789'
    });
  }

  // Upsert/insert missing sample movies by title so seeding is incremental and idempotent
  const movies = [];
  for (const item of sampleMovies) {
    let movie = await Movie.findOne({ title: item.title });
    if (!movie) {
      movie = await Movie.create(item);
    }
    movies.push(movie);
  }

  // Ensure all sample theatres and their screens exist
  const allScreens = [];
  for (const spec of theatreSpecs) {
    let theatre = await Theatre.findOne({ name: spec.name, city: spec.city });
    if (!theatre) {
      theatre = await Theatre.create({
        name: spec.name,
        city: spec.city,
        address: spec.address,
        pincode: spec.pincode,
        phone: spec.phone,
        amenities: spec.amenities
      });
    }

    for (const s of spec.screens) {
      let screen = await Screen.findOne({ theatre: theatre._id, name: s.name });
      if (!screen) {
        const seatMap = buildSeatMap(s.rows, s.columns);
        screen = await Screen.create({
          theatre: theatre._id,
          name: s.name,
          screenType: s.screenType,
          rows: s.rows,
          columns: s.columns,
          totalSeats: seatMap.length,
          categoryPricing: s.pricing,
          seatMap
        });
      }
      allScreens.push({ theatre, screen });
    }
  }

  // Seed upcoming scheduled shows for today (remaining slots) + next 4 days
  const nowShowingMovies = movies.filter((m) => m.status === 'now_showing');
  const times = [
    { start: '10:30', mins: 630 },
    { start: '14:30', mins: 870 },
    { start: '19:00', mins: 1140 },
    { start: '22:30', mins: 1350 }
  ];

  if (nowShowingMovies.length > 0 && allScreens.length > 0) {
    for (let dayOffset = 0; dayOffset <= 4; dayOffset++) {
      const dateStr = getLocalDateStr(dayOffset);
      for (let idx = 0; idx < allScreens.length; idx++) {
        const { theatre, screen } = allScreens[idx];
        for (let t = 0; t < times.length; t++) {
          const slotDateTime = new Date(`${dateStr}T${times[t].start}:00`);
          if (slotDateTime.getTime() <= Date.now() + 30 * 60 * 1000) {
            continue;
          }

          const existingShow = await Show.findOne({
            screen: screen._id,
            dateStr,
            startTime: times[t].start,
            status: 'scheduled'
          });
          if (existingShow) {
            continue;
          }

          const movie = nowShowingMovies[(idx + t + dayOffset) % nowShowingMovies.length];
          const startMinutes = times[t].mins;
          const endMinutes = startMinutes + movie.duration + 15;
          const endHH = String(Math.floor((endMinutes % 1440) / 60)).padStart(2, '0');
          const endMM = String(endMinutes % 60).padStart(2, '0');

          const show = await Show.create({
            movie: movie._id,
            theatre: theatre._id,
            screen: screen._id,
            city: theatre.city,
            showDate: new Date(`${dateStr}T00:00:00.000Z`),
            dateStr,
            startTime: times[t].start,
            endTime: `${endHH}:${endMM}`,
            startMinutes,
            endMinutes,
            pricing: screen.categoryPricing,
            totalSeats: screen.totalSeats,
            availableSeats: screen.totalSeats,
            bookedSeats: [],
            status: 'scheduled'
          });

          const seatDocs = screen.seatMap.map((seat) => ({
            show: show._id,
            screen: screen._id,
            seatNumber: seat.seatNumber,
            row: seat.row,
            column: seat.column,
            category: seat.category,
            price: screen.categoryPricing[seat.category],
            status: 'available'
          }));

          await Seat.insertMany(seatDocs);
        }
      }
    }
  }

  return { admin, customer };
};

// Allow direct CLI execution: node utils/seedData.js
const isDirectRun = process.argv[1] && process.argv[1].endsWith('seedData.js');
if (isDirectRun) {
  connectDB()
    .then(async () => {
      await seedDatabase();
      console.log('IMOVIES sample database seeded successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seeding error:', err);
      process.exit(1);
    });
}
