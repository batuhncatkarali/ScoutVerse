const jwt = require('jsonwebtoken');
const Message = require('../models/Message');
const User = require('../models/User');

const ROOM = 'scouts';
const MAX_LENGTH = 1000;
const MIN_INTERVAL_MS = 700; // simple flood protection per connection

module.exports = function setupChat(io) {
  // Only logged-in scouts can open a chat connection.
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Not authorized'));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (decoded.role !== 'scout') return next(new Error('Only scouts can join the chat'));

      const user = await User.findById(decoded.id).select('username role').lean();
      if (!user || user.role !== 'scout') return next(new Error('Not authorized'));

      socket.data.user = { id: String(user._id), username: user.username };
      next();
    } catch (err) {
      next(new Error('Not authorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(ROOM);
    let lastSentAt = 0;

    socket.on('chat:send', async (payload, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      try {
        const text = typeof payload?.text === 'string' ? payload.text.trim() : '';
        if (!text) return reply({ ok: false, message: 'Message is empty.' });
        if (text.length > MAX_LENGTH) {
          return reply({ ok: false, message: `Message is too long (max ${MAX_LENGTH} characters).` });
        }

        const now = Date.now();
        if (now - lastSentAt < MIN_INTERVAL_MS) {
          return reply({ ok: false, message: 'You are sending messages too fast.' });
        }
        lastSentAt = now;

        const { id, username } = socket.data.user;
        const message = await Message.create({ sender: id, senderName: username, text });

        io.to(ROOM).emit('chat:message', message.toObject());
        reply({ ok: true });
      } catch (err) {
        console.error('Chat send error:', err.message);
        reply({ ok: false, message: 'Message could not be sent.' });
      }
    });
  });
};
