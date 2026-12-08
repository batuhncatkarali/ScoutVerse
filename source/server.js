// Load .env BEFORE requiring any file that reads environment variables.
require('dotenv').config();

const http = require('http');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');
const { Server } = require('socket.io');

// Fail fast with a clear message if a required setting is missing.
const REQUIRED_ENV = [
  'MONGO_URI',
  'JWT_SECRET',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
];
const missing = REQUIRED_ENV.filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`❌ Missing environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

const authRoutes = require('./routes/auth.js');
const videoRoutes = require('./routes/videos.js');
const chatRoutes = require('./routes/chat.js');
const playerRoutes = require('./routes/players.js');
const favoriteRoutes = require('./routes/favorites.js');
const linkVideosToPlayers = require('./utils/linkVideosToPlayers.js');
const setupChat = require('./socket/chat.js');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/videos', videoRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/players', playerRoutes);
app.use('/api/favorites', favoriteRoutes);

app.get('/', (req, res) => {
  res.send('ScoutVerse API is running smoothly...');
});

// Lightweight health check for Render and uptime monitors.
app.get('/api/health', (req, res) => {
  res.json({ ok: true, db: mongoose.connection.readyState === 1 });
});

// Return JSON for upload errors and any other unexpected errors.
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large.' : err.message;
    return res.status(400).json({ message });
  }
  if (err && err.status === 400) {
    return res.status(400).json({ message: err.message });
  }
  console.error('❌ Unhandled error:', err);
  res.status(500).json({ message: 'Server error' });
});

mongoose
  .connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 })
  .then(() => {
    console.log('✅ DATABASE CONNECTED SUCCESSFULLY!');
    return linkVideosToPlayers().catch((err) => console.error('❌ Player link error:', err.message));
  })
  .catch((err) => console.error('❌ CONNECTION ERROR:', err.message));

// Socket.IO shares the same HTTP server (and port) as Express.
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
setupChat(io);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
});
