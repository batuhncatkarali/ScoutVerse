const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');

const PAGE_SIZE = 50;

// Chat history for scouts. Newest 50 messages, returned oldest-first.
// Pass ?before=<ISO date> to load older messages.
router.get('/messages', auth, requireRole('scout'), async (req, res) => {
  try {
    const filter = {};
    if (req.query.before) {
      const before = new Date(req.query.before);
      if (!isNaN(before)) filter.createdAt = { $lt: before };
    }

    const messages = await Message.find(filter)
      .sort({ createdAt: -1 })
      .limit(PAGE_SIZE)
      .lean();

    res.json(messages.reverse());
  } catch (err) {
    console.error('Chat history error:', err.message);
    res.status(500).json({ message: 'Could not load messages.' });
  }
});

module.exports = router;
