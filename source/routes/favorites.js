const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Favorite = require('../models/Favorite');
const Player = require('../models/Player');
const Video = require('../models/Video');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const { toPublicVideo } = require('../utils/videoFeed');

// Every route here is for logged-in scouts only, and only touches their own shortlist.
router.use(auth, requireRole('scout'));

// GET /api/favorites/ids — ids of saved players (used to show filled stars).
router.get('/ids', async (req, res) => {
  try {
    const favorites = await Favorite.find({ scout: req.user.id }).select('player').lean();
    res.json(favorites.map((f) => String(f.player)));
  } catch (err) {
    console.error('Favorite ids error:', err.message);
    res.status(500).json({ message: 'Could not load your shortlist.' });
  }
});

// GET /api/favorites — the full shortlist with player details and latest video thumbnail.
router.get('/', async (req, res) => {
  try {
    const favorites = await Favorite.find({ scout: req.user.id })
      .sort({ createdAt: -1 })
      .populate('player')
      .lean();

    // Skip entries whose player was removed.
    const valid = favorites.filter((f) => f.player);
    const playerIds = valid.map((f) => f.player._id);

    const videos = await Video.find({ playerRef: { $in: playerIds } }).sort({ uploadDate: -1 }).lean();
    const byPlayer = {};
    for (const v of videos) {
      const key = String(v.playerRef);
      if (!byPlayer[key]) byPlayer[key] = { count: 0, latest: toPublicVideo(v) };
      byPlayer[key].count += 1;
    }

    res.json(
      valid.map((f) => ({
        _id: f._id,
        note: f.note || '',
        savedAt: f.createdAt,
        player: f.player,
        videoCount: byPlayer[String(f.player._id)]?.count || 0,
        latestVideo: byPlayer[String(f.player._id)]?.latest || null,
      }))
    );
  } catch (err) {
    console.error('Favorites error:', err.message);
    res.status(500).json({ message: 'Could not load your shortlist.' });
  }
});

// POST /api/favorites/:playerId — save a player.
router.post('/:playerId', async (req, res) => {
  try {
    const { playerId } = req.params;
    if (!mongoose.isValidObjectId(playerId) || !(await Player.exists({ _id: playerId }))) {
      return res.status(404).json({ message: 'Player not found.' });
    }

    // Upsert: saving an already saved player is not an error.
    await Favorite.updateOne(
      { scout: req.user.id, player: playerId },
      { $setOnInsert: { scout: req.user.id, player: playerId } },
      { upsert: true }
    );
    res.status(201).json({ saved: true });
  } catch (err) {
    console.error('Save favorite error:', err.message);
    res.status(500).json({ message: 'Could not save the player.' });
  }
});

// PUT /api/favorites/:playerId — update the private note.
router.put('/:playerId', async (req, res) => {
  try {
    const note = typeof req.body.note === 'string' ? req.body.note.trim() : '';
    if (note.length > 1000) return res.status(400).json({ message: 'Note is too long (max 1000 characters).' });
    if (!mongoose.isValidObjectId(req.params.playerId)) {
      return res.status(404).json({ message: 'Player is not in your shortlist.' });
    }

    const favorite = await Favorite.findOneAndUpdate(
      { scout: req.user.id, player: req.params.playerId },
      note ? { note } : { $unset: { note: 1 } },
      { new: true }
    );
    if (!favorite) return res.status(404).json({ message: 'Player is not in your shortlist.' });
    res.json({ note: favorite.note || '' });
  } catch (err) {
    console.error('Update note error:', err.message);
    res.status(500).json({ message: 'Could not save the note.' });
  }
});

// DELETE /api/favorites/:playerId — remove a player from the shortlist.
router.delete('/:playerId', async (req, res) => {
  try {
    if (mongoose.isValidObjectId(req.params.playerId)) {
      await Favorite.deleteOne({ scout: req.user.id, player: req.params.playerId });
    }
    res.json({ saved: false });
  } catch (err) {
    console.error('Remove favorite error:', err.message);
    res.status(500).json({ message: 'Could not remove the player.' });
  }
});

module.exports = router;
