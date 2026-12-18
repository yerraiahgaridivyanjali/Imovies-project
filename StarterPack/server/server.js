import dotenv from 'dotenv';
import app from './app.js';
import connectDB from './config/db.js';

// Load Environment Variables
dotenv.config();

const PORT = process.env.PORT || 5000;

// Connect to MongoDB and start HTTP server
connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(
        `IMOVIES Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`
      );
    });
  })
  .catch((err) => {
    console.error(`Database connection failed: ${err.message}`);
    process.exit(1);
  });
