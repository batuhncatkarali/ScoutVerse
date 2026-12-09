import React, { useState } from 'react';
import API from '../api';

export const isScout = () => !!localStorage.getItem('token') && localStorage.getItem('role') === 'scout';

// Star button that saves a player to (or removes it from) the scout's shortlist.
// `compact` shows only the star (for cards); otherwise a labelled button.
const FavoriteButton = ({ playerId, saved, onChange, compact = false }) => {
  const [busy, setBusy] = useState(false);

  if (!isScout()) return null;

  const toggle = async (e) => {
    // The button can sit inside a card link; don't follow the link.
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;

    setBusy(true);
    try {
      if (saved) await API.delete(`/favorites/${playerId}`);
      else await API.post(`/favorites/${playerId}`);
      onChange?.(!saved);
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update your shortlist.');
    } finally {
      setBusy(false);
    }
  };

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        title={saved ? 'Remove from shortlist' : 'Add to shortlist'}
        aria-label={saved ? 'Remove from shortlist' : 'Add to shortlist'}
        className={`text-2xl leading-none transition-transform hover:scale-110 cursor-pointer disabled:opacity-50 ${
          saved ? 'text-yellow-400' : 'text-gray-600 hover:text-yellow-400'
        }`}
      >
        {saved ? '★' : '☆'}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      className={`px-5 py-2 rounded-sm font-bold uppercase tracking-wide text-sm transition-all cursor-pointer disabled:opacity-50 border ${
        saved
          ? 'bg-yellow-400/10 border-yellow-400/60 text-yellow-400 hover:bg-yellow-400/20'
          : 'border-gray-700 text-gray-300 hover:border-yellow-400 hover:text-yellow-400'
      }`}
    >
      {saved ? '★ In Shortlist' : '☆ Add to Shortlist'}
    </button>
  );
};

export default FavoriteButton;
