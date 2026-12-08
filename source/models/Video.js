const mongoose = require('mongoose');

const videoSchema = new mongoose.Schema({
  title: { 
    type: String, 
    required: false
  },
  description: { 
    type: String 
  },
  videoUrl: { 
    type: String, 
    required: true 
  },
  thumbnail: { 
    type: String 
  }, 
  // Player name, kept for display and for videos uploaded before player profiles.
  player: { 
    type: String, 
    required: true 
  }, 
  playerRef: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Player',
    index: true
  }, 
  category: { 
    type: String 
  }, 
  cloudinaryId: { 
    type: String 
  }, 
  uploader: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  }, 
  uploadDate: { 
    type: Date, 
    default: Date.now 
  }
});

module.exports = mongoose.model('Video', videoSchema);