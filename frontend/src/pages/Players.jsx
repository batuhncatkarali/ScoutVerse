import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import API from '../api';
import { POSITIONS, FEET, DETAILED_POSITIONS, ageFrom, initials, positionShort } from '../playerUtils';
import FavoriteButton, { isScout } from '../components/FavoriteButton';

// "U19" means younger than 19, so the oldest allowed age is 18.
const AGE_GROUPS = [
  { value: '16', label: 'U17' },
  { value: '17', label: 'U18' },
  { value: '18', label: 'U19' },
  { value: '19', label: 'U20' },
  { value: '20', label: 'U21' },
  { value: '22', label: 'U23' },
];

const SORTS = [
  { value: 'name', label: 'Name (A–Z)' },
  { value: 'youngest', label: 'Youngest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'videos', label: 'Most videos' },
];

// Filters stored in the address bar, so they survive going back from a profile.
const FILTER_KEYS = ['search', 'position', 'detailedPosition', 'maxAge', 'foot', 'nationality', 'hasVideo', 'sort'];

const selectClass =
  'bg-gray-900/40 border border-gray-800 p-3 rounded-xl text-white outline-none focus:border-accent text-sm';

const Players = () => {
  const [params, setParams] = useSearchParams();
  const filters = Object.fromEntries(FILTER_KEYS.map((key) => [key, params.get(key) || '']));

  const [searchText, setSearchText] = useState(filters.search);
  const [players, setPlayers] = useState([]);
  const [nationalities, setNationalities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const isClub = !!localStorage.getItem('token') && localStorage.getItem('role') === 'club';
  const [savedIds, setSavedIds] = useState([]);

  // Changes one or more filters; empty values are removed from the address.
  // Builds on the latest address, so a delayed search update can't undo another change.
  const updateFilters = (changes) => {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      { replace: true }
    );
  };

  const activeCount = FILTER_KEYS.filter((key) => key !== 'sort' && filters[key]).length;
  const clearFilters = () => {
    setSearchText('');
    setParams(filters.sort ? { sort: filters.sort } : {}, { replace: true });
  };

  // Scouts: which players are already in the shortlist (for the stars).
  useEffect(() => {
    if (!isScout()) return;
    API.get('/favorites/ids')
      .then((res) => setSavedIds(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    API.get('/players/nationalities')
      .then((res) => setNationalities(res.data))
      .catch(() => {});
  }, []);

  const setSaved = (playerId, saved) =>
    setSavedIds((ids) => (saved ? [...ids, playerId] : ids.filter((x) => x !== playerId)));

  // Wait briefly after typing before updating the search filter.
  useEffect(() => {
    const timer = setTimeout(() => {
      // Keep the text as typed (the server trims it), so spaces don't vanish mid-typing.
      const value = searchText.trim() ? searchText : '';
      if (value !== filters.search) updateFilters({ search: value });
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText]);

  // Keep the text box in sync when the address changes (e.g. "Clear filters" or going back).
  useEffect(() => {
    setSearchText(filters.search);
  }, [filters.search]);

  const queryString = params.toString();
  useEffect(() => {
    setLoading(true);
    setError('');
    const query = Object.fromEntries(new URLSearchParams(queryString));
    API.get('/players', { params: query })
      .then((res) => setPlayers(res.data))
      .catch(() => setError("We couldn't load players. Please try again."))
      .finally(() => setLoading(false));
  }, [queryString]);

  return (
    <main>
      <div className="flex flex-wrap justify-between items-end gap-4 mb-8">
        <div>
          <h2 className="text-4xl md:text-5xl text-white">Players</h2>
          <p className="text-gray-500 mt-1">Browse player profiles and their videos.</p>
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

      <div className="space-y-3 mb-6">
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search by name..."
            className="flex-1 min-w-[200px] bg-gray-900/40 border border-gray-800 p-3 rounded-xl text-white outline-none focus:border-accent text-sm"
          />
          <select
            value={filters.position}
            onChange={(e) => updateFilters({ position: e.target.value, detailedPosition: '' })}
            className={selectClass}
            aria-label="Position"
          >
            <option value="">All positions</option>
            {POSITIONS.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <select
            value={filters.detailedPosition}
            onChange={(e) => updateFilters({ detailedPosition: e.target.value })}
            className={selectClass}
            aria-label="Role"
          >
            <option value="">All roles</option>
            {DETAILED_POSITIONS.filter((d) => !filters.position || d.group === filters.position).map((d) => (
              <option key={d.code} value={d.code}>{d.code} · {d.label}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={filters.maxAge}
            onChange={(e) => updateFilters({ maxAge: e.target.value })}
            className={selectClass}
            aria-label="Age group"
          >
            <option value="">All ages</option>
            {AGE_GROUPS.map((g) => (
              <option key={g.value} value={g.value}>{g.label}</option>
            ))}
          </select>
          <select
            value={filters.foot}
            onChange={(e) => updateFilters({ foot: e.target.value })}
            className={selectClass}
            aria-label="Preferred foot"
          >
            <option value="">Any foot</option>
            {FEET.map((f) => (
              <option key={f} value={f}>{f === 'Both' ? 'Both feet' : `${f} foot`}</option>
            ))}
          </select>
          <select
            value={filters.nationality}
            onChange={(e) => updateFilters({ nationality: e.target.value })}
            className={`${selectClass} max-w-[200px]`}
            aria-label="Nationality"
          >
            <option value="">All nationalities</option>
            {nationalities.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-sm text-gray-300 bg-gray-900/40 border border-gray-800 px-4 py-3 rounded-xl cursor-pointer select-none">
            <input
              type="checkbox"
              checked={filters.hasVideo === 'true'}
              onChange={(e) => updateFilters({ hasVideo: e.target.checked ? 'true' : '' })}
              className="accent-accent"
            />
            With videos only
          </label>
          <select
            value={filters.sort || 'name'}
            onChange={(e) => updateFilters({ sort: e.target.value === 'name' ? '' : e.target.value })}
            className={`${selectClass} md:ml-auto`}
            aria-label="Sort by"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>Sort: {s.label}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-4 text-sm text-gray-500 min-h-[1.5rem]">
          {!error && !(loading && players.length === 0) && (
            <span>
              {players.length} {players.length === 1 ? 'player' : 'players'}
            </span>
          )}
          {activeCount > 0 && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-accent hover:text-accent-hover font-semibold cursor-pointer"
            >
              Clear filters ({activeCount})
            </button>
          )}
        </div>
      </div>

      {error ? (
        <p className="text-center text-gray-400 py-20">{error}</p>
      ) : loading && players.length === 0 ? (
        <p className="text-center text-gray-500 py-20">Loading players…</p>
      ) : players.length === 0 ? (
        <p className="text-center text-gray-500 py-20">No players match these filters.</p>
      ) : (
        <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 transition-opacity ${loading ? 'opacity-50' : ''}`}>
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
                  <p className="text-xs text-gray-600 mt-1 truncate">
                    {[player.nationality, `${player.videoCount} ${player.videoCount === 1 ? 'video' : 'videos'}`]
                      .filter(Boolean)
                      .join(' · ')}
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
