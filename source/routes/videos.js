const express = require('express');
const router = express.Router();
const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('../config/cloudinary');
const Video = require('../models/Video');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');

const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'scoutverse_videos',
    resource_type: 'video',
    allowed_formats: ['mp4', 'mov', 'avi', 'mkv', 'webm'],
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100 MB
});

// Cloudinary videonun bir karesinden otomatik küçük resim üretir.
function thumbnailFor(publicId) {
  return cloudinary.url(publicId, {
    resource_type: 'video',
    format: 'jpg',
    transformation: [{ start_offset: '2', width: 640, height: 360, crop: 'fill' }],
  });
}

// Sadece kulüp hesapları video yükleyebilir (arayüzde butonu gizlemek yetmez).
router.post('/upload', auth, requireRole('club'), upload.single('video'), async (req, res) => {
  try {
    const { title, player, category, description } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: 'Video file not selected.' });
    }
    if (!player || !player.trim()) {
      return res.status(400).json({ message: 'Player name is required.' });
    }

    const newVideo = new Video({
      title,
      player: player.trim(),
      category,
      description,
      videoUrl: req.file.path,
      thumbnail: thumbnailFor(req.file.filename),
      uploader: req.user.id,
      uploadDate: new Date(),
    });

    const savedVideo = await newVideo.save();
    res.status(201).json({
      message: 'Video uploaded successfully!',
      video: savedVideo,
    });
  } catch (err) {
    console.error('Upload Error:', err);
    res.status(500).json({ message: 'Internal server error during upload.' });
  }
});

// Herkese açık akış. Video adresi burada verilmez: izlemek için giriş gerekir.
router.get('/all', async (req, res) => {
  try {
    const videos = await Video.find()
      .select('-videoUrl')
      .sort({ uploadDate: -1 })
      .limit(100);
    res.json(videos);
  } catch (err) {
    console.error('Feed Error:', err.message);
    res.status(500).json({ message: 'Could not load videos.' });
  }
});

router.get('/specific/:id', auth, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id).populate('uploader', 'username');
    if (!video) {
      return res.status(404).json({ message: 'Video not found.' });
    }
    res.json(video);
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(404).json({ message: 'Video not found.' });
    }
    res.status(500).json({ message: 'Error retrieving video details.' });
  }
});

module.exports = router;
