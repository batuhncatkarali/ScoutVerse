const mongoose = require('mongoose');

const POSITIONS = ['Goalkeeper', 'Defender', 'Midfielder', 'Forward'];
const FEET = ['Right', 'Left', 'Both'];

// Detailed positions and the general position each one belongs to.
const DETAILED_POSITIONS = {
  GK: 'Goalkeeper',
  CB: 'Defender',
  LB: 'Defender',
  RB: 'Defender',
  LWB: 'Defender',
  RWB: 'Defender',
  DM: 'Midfielder',
  CM: 'Midfielder',
  AM: 'Midfielder',
  LM: 'Midfielder',
  RM: 'Midfielder',
  LW: 'Forward',
  RW: 'Forward',
  CF: 'Forward',
  ST: 'Forward',
};

const playerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    position: { type: String, enum: POSITIONS },
    detailedPosition: { type: String, enum: Object.keys(DETAILED_POSITIONS) },
    birthDate: { type: Date },
    nationality: { type: String, trim: true, maxlength: 60 },
    currentClub: { type: String, trim: true, maxlength: 80 },
    preferredFoot: { type: String, enum: FEET },
    height: { type: Number, min: 120, max: 230 }, // cm
    weight: { type: Number, min: 30, max: 150 }, // kg
    bio: { type: String, trim: true, maxlength: 2000 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

playerSchema.index({ name: 1 });

module.exports = mongoose.model('Player', playerSchema);
module.exports.POSITIONS = POSITIONS;
module.exports.FEET = FEET;
module.exports.DETAILED_POSITIONS = DETAILED_POSITIONS;
