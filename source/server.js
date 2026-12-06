// .env dosyası, ortam değişkenlerini kullanan dosyalar yüklenmeden ÖNCE okunmalı.
require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');

// Eksik ayar varsa sunucu sessizce yanlış çalışmasın, açıkça hata versin.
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

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/videos', videoRoutes);

app.get('/', (req, res) => {
  res.send('ScoutVerse API is running smoothly...');
});

// Render ve uptime servisleri için hafif bir sağlık kontrolü.
app.get('/api/health', (req, res) => {
  res.json({ ok: true, db: mongoose.connection.readyState === 1 });
});

// Dosya yükleme ve diğer beklenmeyen hatalar için JSON cevap.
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
  .then(() => console.log('✅ DATABASE CONNECTED SUCCESSFULLY!'))
  .catch((err) => console.error('❌ CONNECTION ERROR:', err.message));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
});
