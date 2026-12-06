const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('../config/cloudinary');
const User = require('../models/User');

const ALLOWED_ROLES = ['scout', 'club'];
const ALLOWED_DOC_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Doğrulama belgeleri kişisel veridir: Cloudinary'de "authenticated" (gizli) olarak saklanır,
// herkese açık bir adresleri olmaz. Render'ın silinen diskinde de tutulmaz.
const documentStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'scoutverse_documents',
    resource_type: 'auto',
    type: 'authenticated',
  },
});

const uploadDocument = multer({
  storage: documentStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => {
    if (ALLOWED_DOC_TYPES.includes(file.mimetype)) return cb(null, true);
    const err = new Error('Document must be a PDF, JPG, PNG or WEBP file.');
    err.status = 400;
    cb(err);
  },
});

// REGISTER
router.post('/register', uploadDocument.single('document'), async (req, res) => {
  try {
    const username = (req.body.username || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const { password, role } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a verification document!' });
    }
    if (!username) {
      return res.status(400).json({ message: 'Name is required.' });
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }
    if (!ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({ message: 'Invalid account type.' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'This email is already registered!' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      username,
      email,
      password: hashedPassword,
      role,
      // Cloudinary'deki gizli dosyanın kimliği (public_id). Gerektiğinde imzalı link üretilebilir.
      document: req.file.filename,
    });

    await newUser.save();
    console.log('✅ New user registered:', username);
    res.status(201).json({ message: 'User created and document uploaded successfully!' });
  } catch (error) {
    console.error('❌ Register Error:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// LOGIN
router.post('/login', async (req, res) => {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    const { password } = req.body;

    const user = await User.findOne({ email });
    // Aynı mesaj: hangi e-postaların kayıtlı olduğu dışarıdan anlaşılmasın.
    if (!user || !(await bcrypt.compare(password || '', user.password))) {
      return res.status(400).json({ message: 'Invalid email or password.' });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.status(200).json({
      message: 'Login successful!',
      token,
      user: { id: user._id, username: user.username, role: user.role },
    });
  } catch (error) {
    console.error('❌ LOGIN ERROR:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
