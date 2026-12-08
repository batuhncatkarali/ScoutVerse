const Player = require('../models/Player');
const Video = require('../models/Video');

const POSITIONS = Player.POSITIONS;

// Videos uploaded before player profiles existed only store the player's name.
// This creates a player for each such name (or reuses an existing one) and links the video.
// Safe to run on every start: videos that are already linked are skipped.
async function linkVideosToPlayers() {
  const unlinked = await Video.find({ playerRef: { $exists: false } });
  let linked = 0;

  for (const video of unlinked) {
    const name = (video.player || '').trim();
    if (!name) continue;

    let player = await Player.findOne({ name }).collation({ locale: 'en', strength: 2 });
    if (!player) {
      player = await Player.create({
        name,
        position: POSITIONS.includes(video.category) ? video.category : undefined,
      });
    }

    video.playerRef = player._id;
    await video.save();
    linked += 1;
  }

  if (linked) console.log(`🔗 Linked ${linked} older video(s) to player profiles.`);
}

module.exports = linkVideosToPlayers;
