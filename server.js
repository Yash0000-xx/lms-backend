const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet'); // Re-enabled for production security
const morgan = require('morgan'); // Added for request logging (crucial for debugging)
require('dotenv').config();

const app = express();

// --- 1. SECURITY & MIDDLEWARE ---
app.use(helmet()); 
app.use(morgan('dev')); // Logs every request to the terminal so you can see errors instantly
app.use(cors());       // Allows communication from frontend
app.use(express.json());

// --- 2. DATABASE CONNECTION ---
// Added a check to ensure MONGO_URI exists before connecting
if (!process.env.MONGO_URI) {
  console.error('FATAL ERROR: MONGO_URI is not defined in .env');
  process.exit(1);
}

mongoose.connect(process.env.MONGO_URI, {
  serverSelectionTimeoutMS: 5000
})
  .then(() => console.log('Successfully connected to MongoDB Cluster'))
  .catch((err) => {
    console.error('Database Connection Error:', err.message);
    process.exit(1); 
  });

// --- 3. ROUTES ---
const authRoutes = require('./routes/authRoutes');
const courseRoutes = require('./routes/courseRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);

// --- 4. HEALTH CHECK & ERROR HANDLING ---
app.get('/', (req, res) => {
  res.status(200).json({ status: '3Skill Backend Active', environment: process.env.NODE_ENV });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong on the server.' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});