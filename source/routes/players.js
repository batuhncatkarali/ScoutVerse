const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Player = require('../models/Player');
const Video = require('../models/Video');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const { toPublicVideo, escapeRegex } = require('../utils/videoFeed');

const { POSITIONS, FEET, DETAILED_POSITIONS } = Player;

// Validates and cleans the player fields sent by the form.
function parsePlayerInput(body) {
  const data = {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) return { error: 'Player name is required.' };
  data.name = name;

  if (body.detailedPosition) {
    if (!DETAILED_POSITIONS[body.detailedPosition]) return { error: 'Invalid detailed position.' };
    data.detailedPosition = body.detailedPosition;
  } else data.detailedPosition = undefined;

  if (body.position) {
    if (!POSITIONS.includes(body.position)) return { error: 'Invalid position.' };
    data.position = body.position;
  } else data.position = undefined;

  // The general position always matches the detailed one (e.g. LB -> Defender).
  if (data.detailedPosition) data.position = DETAILED_POSITIONS[data.detailedPosition];

  if (body.preferredFoot) {
    if (!FEET.includes(body.preferredFoot)) return { error: 'Invalid preferred foot.' };
    data.preferredFoot = body.preferredFoot;
  } else data.preferredFoot = undefined;

  if (body.birthDate) {
    const date = new Date(body.birthDate);
    const year = date.getFullYear();
    const thisYear = new Date().getFullYear();
    if (isNaN(date) || year < thisYear - 60 || year > thisYear - 5) {
      return { error: 'Please enter a valid birth date.' };
    }
    data.birthDate = date;
  } else data.birthDate = undefined;

  for (const [field, min, max, label] of [
    ['height', 120, 230, 'Height (cm)'],
    ['weight', 30, 150, 'Weight (kg)'],
  ]) {
    if (body[field] === '' || body[field] === undefined || body[field] === null) {
      data[field] = undefined;
      continue;
    }
    const value = Number(body[field]);
    if (!Number.isFinite(value) || value < min || value > max) {
      return { error: `${label} must be between ${min} and ${max}.` };
    }
    data[field] = Math.round(value);
  }

  for (const field of ['nationality', 'currentClub', 'bio']) {
    const value = typeof body[field] === 'string' ? body[field].trim() : '';
    data[field] = value || undefined;
  }

  return { data };
}

// A club can edit the players it created. Players without an owner
// (for example, created from older videos) can be edited by any club.
function canEdit(player, user) {
  if (!user || user.role !== 'club') return false;
  return !player.createdBy || String(player.createdBy) === String(user.id);
}

// Turns the query string of GET /api/players into a MongoDB filter and a sort option.
// Supported: search, position, detailedPosition, foot, nationality, minAge, maxAge, hasVideo, sort.
function buildPlayerQuery(query, now = new Date()) {
  const filter = {};
  const search = typeof query.search === 'string' ? query.search.trim() : '';
  if (search) filter.name = { $regex: escapeRegex(search), $options: 'i' };
  if (POSITIONS.includes(query.position)) filter.position = query.position;
  if (DETAILED_POSITIONS[query.detailedPosition]) filter.detailedPosition = query.detailedPosition;
  if (FEET.includes(query.foot)) filter.preferredFoot = query.foot;

  const nationality = typeof query.nationality === 'string' ? query.nationality.trim() : '';
  if (nationality) filter.nationality = { $regex: `^${escapeRegex(nationality)}$`, $options: 'i' };

  // Age limits become birth date limits. Someone is at least N years old
  // if they were born on or before today's date N years ago.
  const yearsAgo = (years) => {
    const d = new Date(now);
    d.setFullYear(d.getFullYear() - years);
    return d;
  };
  const minAge = parseInt(query.minAge, 10);
  const maxAge = parseInt(query.maxAge, 10);
  const birthDate = {};
  if (minAge >= 0 && minAge <= 60) birthDate.$lte = yearsAgo(minAge);
  if (maxAge >= 0 && maxAge <= 60) birthDate.$gt = yearsAgo(maxAge + 1);
  if (Object.keys(birthDate).length) filter.birthDate = birthDate;

  const sort = ['name', 'youngest', 'oldest', 'videos'].includes(query.sort) ? query.sort : 'name';
  const hasVideo = query.hasVideo === 'true' || query.hasVideo === '1';

  return { filter, sort, hasVideo };
}

// Sorts players in place. Players without a birth date always go last when sorting by age.
function sortPlayers(players, sort) {
  const time = (p) => (p.birthDate ? new Date(p.birthDate).getTime() : null);
  const byName = (a, b) => a.name.localeCompare(b.name);
  const byAge = (direction) => (a, b) => {
    const ta = time(a);
    const tb = time(b);
    if (ta === null && tb === null) return byName(a, b);
    if (ta === null) return 1;
    if (tb === null) return -1;
    return direction * (tb - ta) || byName(a, b);
  };

  if (sort === 'youngest') players.sort(byAge(1));
  else if (sort === 'oldest') players.sort(byAge(-1));
  else if (sort === 'videos') players.sort((a, b) => b.videoCount - a.videoCount || byName(a, b));
  else players.sort(byName);
  return players;
}

// GET /api/players?search=arda&foot=Left&maxAge=18  — public list, used by the players page and the upload form.
router.get('/', async (req, res) => {
  try {
    const { filter, sort, hasVideo } = buildPlayerQuery(req.query);
    const players = await Player.find(filter).limit(500).lean();

    // Number of videos per player, shown on the player cards.
    const counts = await Video.aggregate([
      { $match: { playerRef: { $in: players.map((p) => p._id) } } },
      { $group: { _id: '$playerRef', count: { $sum: 1 } } },
    ]);
    const countById = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));

    let result = players.map((p) => ({ ...p, videoCount: countById[String(p._id)] || 0 }));
    if (hasVideo) result = result.filter((p) => p.videoCount > 0);
    res.json(sortPlayers(result, sort));
  } catch (err) {
    console.error('Players list error:', err.message);
    res.status(500).json({ message: 'Could not load players.' });
  }
});

// GET /api/players/nationalities — every nationality in use, for the filter dropdown.
router.get('/nationalities', async (req, res) => {
  try {
    const values = await Player.distinct('nationality');
    res.json(values.filter(Boolean).sort((a, b) => a.localeCompare(b)));
  } catch (err) {
    console.error('Nationalities error:', err.message);
    res.status(500).json({ message: 'Could not load nationalities.' });
  }
});

// GET /api/players/mine — players the logged-in club can manage
// (its own players and older players without an owner).
router.get('/mine', auth, requireRole('club'), async (req, res) => {
  try {
    const players = await Player.find({
      $or: [{ createdBy: req.user.id }, { createdBy: { $exists: false } }, { createdBy: null }],
    })
      .sort({ name: 1 })
      .lean();

    const counts = await Video.aggregate([
      { $match: { playerRef: { $in: players.map((p) => p._id) } } },
      { $group: { _id: '$playerRef', count: { $sum: 1 } } },
    ]);
    const countById = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));

    res.json(players.map((p) => ({ ...p, videoCount: countById[String(p._id)] || 0, isLegacy: !p.createdBy })));
  } catch (err) {
    console.error('My players error:', err.message);
    res.status(500).json({ message: 'Could not load your players.' });
  }
});

// GET /api/players/:id — public profile with the player's videos (without video URLs).
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Player not found.' });
    }
    const player = await Player.findById(req.params.id).lean();
    if (!player) return res.status(404).json({ message: 'Player not found.' });

    const videos = await Video.find({ playerRef: player._id }).sort({ uploadDate: -1 }).lean();
    res.json({ ...player, videos: videos.map(toPublicVideo) });
  } catch (err) {
    console.error('Player profile error:', err.message);
    res.status(500).json({ message: 'Could not load player.' });
  }
});

// POST /api/players — clubs add a new player.
router.post('/', auth, requireRole('club'), async (req, res) => {
  try {
    const { data, error } = parsePlayerInput(req.body);
    if (error) return res.status(400).json({ message: error });

    const existing = await Player.findOne({ name: data.name })
      .collation({ locale: 'en', strength: 2 }); // case-insensitive
    if (existing) {
      return res.status(400).json({ message: 'A player with this name already exists.', playerId: existing._id });
    }

    const player = await Player.create({ ...data, createdBy: req.user.id });
    res.status(201).json(player);
  } catch (err) {
    console.error('Create player error:', err.message);
    res.status(500).json({ message: 'Could not create player.' });
  }
});

// PUT /api/players/:id — clubs update a player they are allowed to edit.
router.put('/:id', auth, requireRole('club'), async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Player not found.' });
    }
    const player = await Player.findById(req.params.id);
    if (!player) return res.status(404).json({ message: 'Player not found.' });
    if (!canEdit(player, req.user)) {
      return res.status(403).json({ message: 'You can only edit players your club added.' });
    }

    const { data, error } = parsePlayerInput(req.body);
    if (error) return res.status(400).json({ message: error });

    const nameChanged = data.name !== player.name;
    player.set(data);
    await player.save();

    // Keep the player name stored on the videos in sync.
    if (nameChanged) {
      await Video.updateMany({ playerRef: player._id }, { player: player.name });
    }

    res.json(player);
  } catch (err) {
    console.error('Update player error:', err.message);
    res.status(500).json({ message: 'Could not update player.' });
  }
});

module.exports = router;
module.exports.canEdit = canEdit;
module.exports.parsePlayerInput = parsePlayerInput;
module.exports.buildPlayerQuery = buildPlayerQuery;
module.exports.sortPlayers = sortPlayers;
