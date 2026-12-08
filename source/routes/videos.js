const express = require('express');
const router = express.Router();
const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('../config/cloudinary');
const mongoose = require('mongoose');
const Video = require('../models/Video');
const Player = require('../models/Player');
const { toPublicVideo, publicIdFromVideoUrl, canManageVideo } = require('../utils/videoFeed');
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

// Cloudinary generates a thumbnail from a frame of the video.
function thumbnailFor(publicId) {
  return cloudinary.url(publicId, {
    resource_type: 'video',
    format: 'jpg',
    transformation: [{ start_offset: '2', width: 640, height: 360, crop: 'fill' }],
  });
}

// Only club accounts can upload (hiding the button in the UI is not enough).
router.post('/upload', auth, requireRole('club'), upload.single('video'), async (req, res) => {
  try {
    const { title, playerId, category, description } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: 'Video file not selected.' });
    }

    const player = mongoose.isValidObjectId(playerId) ? await Player.findById(playerId) : null;
    if (!player) {
      // The file is already on Cloudinary at this point, so remove it again.
      await cloudinary.uploader.destroy(req.file.filename, { resource_type: 'video' }).catch(() => {});
      return res.status(400).json({ message: 'Please select a player.' });
    }

    const newVideo = new Video({
      title,
      player: player.name,
      playerRef: player._id,
      category: category || player.position,
      description,
      videoUrl: req.file.path,
      cloudinaryId: req.file.filename,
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

// Public feed. The video URL is left out: watching requires login.
router.get('/all', async (req, res) => {
  try {
    const videos = await Video.find()
      .sort({ uploadDate: -1 })
      .limit(100)
      .lean();

    res.json(videos.map(toPublicVideo));
  } catch (err) {
    console.error('Feed Error:', err.message);
    res.status(500).json({ message: 'Could not load videos.' });
  }
});

// Videos the logged-in club can manage (its own uploads and older videos without an uploader).
router.get('/mine', auth, requireRole('club'), async (req, res) => {
  try {
    const videos = await Video.find({
      $or: [{ uploader: req.user.id }, { uploader: { $exists: false } }, { uploader: null }],
    })
      .sort({ uploadDate: -1 })
      .lean();

    res.json(videos.map((v) => ({ ...toPublicVideo(v), isLegacy: !v.uploader })));
  } catch (err) {
    console.error('My videos error:', err.message);
    res.status(500).json({ message: 'Could not load your videos.' });
  }
});

// Finds a video and checks that the logged-in club may change it.
async function findManageableVideo(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(404).json({ message: 'Video not found.' });
    return null;
  }
  const video = await Video.findById(req.params.id);
  if (!video) {
    res.status(404).json({ message: 'Video not found.' });
    return null;
  }
  if (!canManageVideo(video, req.user)) {
    res.status(403).json({ message: 'You can only change videos your club uploaded.' });
    return null;
  }
  return video;
}

// Edit title, description and category.
router.put('/:id', auth, requireRole('club'), async (req, res) => {
  try {
    const video = await findManageableVideo(req, res);
    if (!video) return;

    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
    const category = req.body.category || '';

    if (!title) return res.status(400).json({ message: 'Title is required.' });
    if (title.length > 120) return res.status(400).json({ message: 'Title is too long (max 120 characters).' });
    if (description.length > 2000) {
      return res.status(400).json({ message: 'Description is too long (max 2000 characters).' });
    }
    if (category && !Player.POSITIONS.includes(category)) {
      return res.status(400).json({ message: 'Invalid category.' });
    }

    video.title = title;
    video.description = description || undefined;
    video.category = category || undefined;
    await video.save();

    res.json(toPublicVideo(video.toObject()));
  } catch (err) {
    console.error('Update video error:', err.message);
    res.status(500).json({ message: 'Could not update the video.' });
  }
});

// Delete a video from the database and from Cloudinary.
router.delete('/:id', auth, requireRole('club'), async (req, res) => {
  try {
    const video = await findManageableVideo(req, res);
    if (!video) return;

    const publicId = video.cloudinaryId || publicIdFromVideoUrl(video.videoUrl);
    if (publicId) {
      try {
        await cloudinary.uploader.destroy(publicId, { resource_type: 'video', invalidate: true });
      } catch (err) {
        // The database record is still removed; the file can be cleaned up in Cloudinary later.
        console.error('Cloudinary delete error:', err.message);
      }
    }

    await video.deleteOne();
    res.json({ message: 'Video deleted.' });
  } catch (err) {
    console.error('Delete video error:', err.message);
    res.status(500).json({ message: 'Could not delete the video.' });
  }
});

router.get('/specific/:id', auth, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id)
      .populate('uploader', 'username')
      .populate('playerRef', 'name position birthDate currentClub nationality');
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
