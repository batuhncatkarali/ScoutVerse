import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import API from '../api';
import { POSITIONS, DETAILED_POSITIONS, ageFrom, initials, positionShort } from '../playerUtils';
import FavoriteButton, { isScout } from '../components/FavoriteButton';

const Players = () => {
  const [players, setPlayers] = useState([]);
  const [search, setSearch] = useState('');
  const [position, setPosition] = useState('');
  const [detailed, setDetailed] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const isClub = !!localStorage.getItem('token') && localStorage.getItem('role') === 'club';
  const [savedIds, setSavedIds] = useState([]);

  // Scouts: which players are already in the shortlist (for the stars).
  useEffect(() => {
    if (!isScout()) return;
    API.get('/favorites/ids')
      .then((res) => setSavedIds(res.data))
      .catch(() => {});
  }, []);

  const setSaved = (playerId, saved) =>
    setSavedIds((ids) => (saved ? [...ids, playerId] : ids.filter((x) => x !== playerId)));

  // Wait briefly after typing before asking the server.
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      setError('');
      API.get('/players', {
        params: { search: search || undefined, position: position || undefined, detailedPosition: detailed || undefined },
      })
        .then((res) => setPlayers(res.data))
        .catch(() => setError("We couldn't load players. Please try again."))
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [search, position, detailed]);

  return (
    <main className="max-w-6xl mx-auto">
      <div className="flex flex-wrap justify-between items-end gap-4 mb-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-100">Players</h2>
          <p className="text-gray-500 mt-2 text-lg">Browse player profiles and their videos.</p>
        </div>
        {isClub && (
          <Link
            to="/club/players"
            className="border border-gray-700 text-gray-300 px-6 py-3 rounded-xl font-bold hover:border-accent hover:text-accent transition-all"
          >
            Manage my players →
          </Link>
        )}
      </div>

      <div className="flex flex-wrap gap-3 mb-8">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name..."
          className="flex-1 min-w-[200px] bg-gray-900/40 border border-gray-800 p-3 rounded-xl text-white outline-none focus:border-accent text-sm"
        />
        <select
          value={position}
          onChange={(e) => {
            setPosition(e.target.value);
            setDetailed('');
          }}
          className="bg-gray-900/40 border border-gray-800 p-3 rounded-xl text-white outline-none focus:border-accent text-sm"
        >
          <option value="">All positions</option>
          {POSITIONS.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <select
          value={detailed}
          onChange={(e) => setDetailed(e.target.value)}
          className="bg-gray-900/40 border border-gray-800 p-3 rounded-xl text-white outline-none focus:border-accent text-sm"
        >
          <option value="">All roles</option>
          {DETAILED_POSITIONS.filter((d) => !position || d.group === position).map((d) => (
            <option key={d.code} value={d.code}>{d.code} · {d.label}</option>
          ))}
        </select>
      </div>

      {error ? (
        <p className="text-center text-gray-400 py-20">{error}</p>
      ) : loading && players.length === 0 ? (
        <p className="text-center text-gray-500 py-20">Loading players…</p>
      ) : players.length === 0 ? (
        <p className="text-center text-gray-500 py-20">No players found.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {players.map((player) => {
            const age = ageFrom(player.birthDate);
            return (
              <Link
                key={player._id}
                to={`/players/${player._id}`}
                className="flex items-center gap-4 bg-gray-900/40 border border-gray-800 rounded-2xl p-5 hover:border-accent transition-all group"
              >
                <div className="w-14 h-14 shrink-0 rounded-full bg-accent/20 border border-accent/40 flex items-center justify-center text-accent font-black text-lg">
                  {initials(player.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-bold text-white truncate group-hover:text-accent transition-colors">
                    {player.name}
                  </h3>
                  <p className="text-sm text-gray-400 truncate">
                    {[positionShort(player), age !== null && `${age} yrs`, player.currentClub].filter(Boolean).join(' · ') ||
                      'No details yet'}
                  </p>
                  <p className="text-xs text-gray-600 mt-1">
                    {player.videoCount} {player.videoCount === 1 ? 'video' : 'videos'}
                  </p>
                </div>
                <FavoriteButton
                  compact
                  playerId={player._id}
                  saved={savedIds.includes(player._id)}
                  onChange={(saved) => setSaved(player._id, saved)}
                />
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
};

export default Players;
