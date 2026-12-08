const mongoose = require('mongoose');

// A player saved to a scout's shortlist, with an optional private note.
const favoriteSchema = new mongoose.Schema(
  {
    scout: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    player: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', required: true },
    note: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

// A scout can save each player only once.
favoriteSchema.index({ scout: 1, player: 1 }, { unique: true });

module.exports = mongoose.model('Favorite', favoriteSchema);
