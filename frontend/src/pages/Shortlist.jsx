import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import API from '../api';
import { isScout } from '../components/FavoriteButton';
import { ageFrom, initials } from '../playerUtils';

// One shortlist entry with an editable private note.
const ShortlistItem = ({ item, onRemove, onNoteSaved }) => {
  const { player } = item;
  const [note, setNote] = useState(item.note);
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState('');
  const changed = note.trim() !== item.note;
  const age = ageFrom(player.birthDate);

  const saveNote = async () => {
    setSaving(true);
    setSavedMessage('');
    try {
      const res = await API.put(`/favorites/${player._id}`, { note });
      onNoteSaved(player._id, res.data.note);
      setSavedMessage('Saved');
      setTimeout(() => setSavedMessage(''), 2000);
    } catch (err) {
      alert(err.response?.data?.message || 'Could not save the note.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-gray-900/40 border border-gray-800 rounded-2xl p-5 flex flex-col md:flex-row gap-5">
      <Link to={`/players/${player._id}`} className="md:w-56 shrink-0">
        <div className="aspect-video bg-black rounded-xl overflow-hidden relative">
          {item.latestVideo?.thumbnail ? (
            <img src={item.latestVideo.thumbnail} alt="" loading="lazy" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[#34d399] font-black text-3xl">
              {initials(player.name)}
            </div>
          )}
        </div>
      </Link>

      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-start gap-3">
          <div className="min-w-0">
            <Link to={`/players/${player._id}`} className="text-xl font-bold text-white hover:text-[#34d399] transition-colors">
              {player.name}
            </Link>
            <p className="text-sm text-gray-400">
              {[player.position, age !== null && `${age} yrs`, player.currentClub, player.nationality]
                .filter(Boolean)
                .join(' · ') || 'No details yet'}
            </p>
            <p className="text-xs text-gray-600 mt-1">
              {item.videoCount} {item.videoCount === 1 ? 'video' : 'videos'} · saved {new Date(item.savedAt).toLocaleDateString()}
            </p>
          </div>
          <button
            onClick={() => onRemove(player)}
            className="text-sm text-gray-500 hover:text-red-400 border border-gray-800 hover:border-red-900/60 rounded-lg px-3 py-1 cursor-pointer shrink-0"
          >
            Remove
          </button>
        </div>

        <div className="mt-4">
          <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">My private notes</label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={1000}
            rows={2}
            placeholder="Only you can see this. e.g. Watch again vs. strong opponents…"
            className="w-full bg-[#030712] border border-gray-800 rounded-xl px-4 py-2 text-white text-sm focus:border-[#34d399] outline-none resize-y"
          />
          <div className="flex items-center gap-3 mt-2">
            <button
              onClick={saveNote}
              disabled={!changed || saving}
              className="bg-[#34d399] text-black text-sm font-bold px-4 py-1.5 rounded-lg hover:bg-[#10b981] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {saving ? 'Saving…' : 'Save note'}
            </button>
            {savedMessage && <span className="text-xs text-[#34d399]">{savedMessage}</span>}
          </div>
        </div>
      </div>
    </div>
  );
};

const Shortlist = () => {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isScout()) return;
    API.get('/favorites')
      .then((res) => setItems(res.data))
      .catch(() => setError("We couldn't load your shortlist. Please try again."));
  }, []);

  const removePlayer = async (player) => {
    if (!window.confirm(`Remove ${player.name} from your shortlist? Your note for this player will be deleted.`)) return;
    try {
      await API.delete(`/favorites/${player._id}`);
      setItems((list) => list.filter((i) => i.player._id !== player._id));
    } catch (err) {
      alert(err.response?.data?.message || 'Could not remove the player.');
    }
  };

  const onNoteSaved = (playerId, note) => {
    setItems((list) => list.map((i) => (i.player._id === playerId ? { ...i, note } : i)));
  };

  if (!isScout()) {
    return (
      <div className="max-w-xl mx-auto mt-20 text-center">
        <p className="text-xl font-bold text-gray-300 mb-6">The shortlist is only available to scout accounts.</p>
        <Link to="/login" className="bg-[#059669] text-white px-6 py-3 rounded-full font-bold hover:bg-[#10b981] transition-all">
          Login as a scout
        </Link>
      </div>
    );
  }

  return (
    <main className="max-w-5xl mx-auto">
      <h2 className="text-3xl font-bold tracking-tight text-gray-100">My Shortlist</h2>
      <p className="text-gray-500 mt-2 mb-8">Players you are following, with your private notes.</p>

      {error ? (
        <p className="text-red-400">{error}</p>
      ) : items === null ? (
        <p className="text-gray-500">Loading…</p>
      ) : items.length === 0 ? (
        <div className="border-2 border-dashed border-gray-800 rounded-[2rem] p-12 text-center">
          <p className="text-xl font-bold text-gray-400 mb-2">Your shortlist is empty</p>
          <p className="text-gray-500 mb-6">Tap the ☆ star on a player to save them here.</p>
          <Link to="/players" className="bg-[#059669] text-white px-6 py-3 rounded-full font-bold hover:bg-[#10b981] transition-all">
            Browse Players
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <ShortlistItem key={item._id} item={item} onRemove={removePlayer} onNoteSaved={onNoteSaved} />
          ))}
        </div>
      )}
    </main>
  );
};

export default Shortlist;
