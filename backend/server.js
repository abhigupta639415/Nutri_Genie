const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4']);
if (dns.setDefaultResultOrder) {
  dns.setDefaultResultOrder('ipv4first');
}

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const connectDB = require('./config/db');

// Import routes
const authRoutes = require('./routes/authRoutes');
const dietRoutes = require('./routes/dietRoutes');
const workoutRoutes = require('./routes/workoutRoutes');
const progressRoutes = require('./routes/progressRoutes');
const chatbotRoutes = require('./routes/chatbotRoutes');
const todoRoutes = require('./routes/todoRoutes');
const foodRoutes = require('./routes/foodRoutes');

// Fail fast instead of buffering queries for 10s when DB is disconnected
mongoose.set('bufferCommands', false);

// Initialize express app
const app = express();

// Connect to MongoDB (non-blocking, retries every 5s on failure)
connectDB();

// CORS allowlist
const DEFAULT_CORS_ORIGINS = [
  'https://frontend-blush-nine-11.vercel.app',
  'http://localhost:3000'
];

const normalizeOrigin = (origin) => origin.trim().replace(/\/+$/, '');

const allowedOrigins = (
  process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',').map(normalizeOrigin).filter(Boolean)
    : DEFAULT_CORS_ORIGINS
);

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests without an Origin header (curl, server-to-server, health checks)
    if (!origin) {
      return callback(null, true);
    }
    const normalized = normalizeOrigin(origin);
    if (allowedOrigins.includes(normalized)) {
      return callback(null, true);
    }
    console.warn(`⚠️ Blocked CORS request from origin: ${origin}`);
    return callback(new Error(`Origin ${origin} not allowed by CORS`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-admin-key']
};

// Middleware
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check route (fast, never waits on DB)
app.get('/health', (req, res) => {
  res.json({
    ok: true,
    dbState: mongoose.connection.readyState
  });
});

// Fail fast on API routes if MongoDB is not connected
app.use('/api', (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      message: 'Database is not connected yet. Please try again in a moment.'
    });
  }
  next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/diet', dietRoutes);
app.use('/api/workout', workoutRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/chatbot', chatbotRoutes);
app.use('/api/todos', todoRoutes);
app.use('/api/food', foodRoutes);

// Root info route
app.get('/', (req, res) => {
  res.json({
    message: 'NutriGenie API is running! 🚀',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      auth: '/api/auth',
      diet: '/api/diet',
      workout: '/api/workout',
      progress: '/api/progress',
      chatbot: '/api/chatbot',
      todos: '/api/todos',
      food: '/api/food'
    }
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  if (err && err.message && err.message.includes('not allowed by CORS')) {
    return res.status(403).json({ message: err.message });
  }
  console.error(err.stack);
  res.status(500).json({
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Start server
const PORT = process.env.PORT || 3001;
const HOST = '0.0.0.0';
app.listen(PORT, HOST, () => {
  console.log(`🚀 Server running on ${HOST}:${PORT}`);
  console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🌐 Allowed CORS origins: ${allowedOrigins.join(', ')}`);
});
