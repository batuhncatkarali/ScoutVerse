import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import API from '../../api';
import { ageFrom, initials } from '../../playerUtils';

const MyPlayers = () => {
  const [players, setPlayers] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    API.get('/players/mine')
      .then((res) => setPlayers(res.data))
      .catch(() => setError("We couldn't load your players. Please try again."));
  }, []);

  return (
    <div>
      <div className="flex flex-wrap justify-between items-end gap-4 mb-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-100">My Players</h2>
          <p className="text-gray-500 mt-2">Players your club added. Keep their profiles up to date.</p>
        </div>
        <Link to="/club/players/new" className="bg-[#34d399] text-black font-bold px-6 py-3 rounded-xl hover:bg-[#10b981] transition-all">
          + Add Player
        </Link>
      </div>

      {error ? (
        <p className="text-red-400">{error}</p>
      ) : players === null ? (
        <p className="text-gray-500">Loading…</p>
      ) : players.length === 0 ? (
        <p className="text-gray-500">You haven't added any players yet.</p>
      ) : (
        <div className="space-y-3">
          {players.map((p) => {
            const age = ageFrom(p.birthDate);
            return (
              <div key={p._id} className="flex flex-wrap items-center gap-4 bg-gray-900/40 border border-gray-800 rounded-2xl p-4">
                <div className="w-12 h-12 shrink-0 rounded-full bg-[#059669]/20 border border-[#34d399]/40 flex items-center justify-center text-[#34d399] font-black">
                  {initials(p.name)}
                </div>
                <div className="flex-1 min-w-[160px]">
                  <p className="font-bold text-white">
                    {p.name}
                    {p.isLegacy && (
                      <span className="ml-2 text-[10px] uppercase tracking-wider text-gray-500 border border-gray-700 rounded-full px-2 py-0.5">
                        older profile
                      </span>
                    )}
                  </p>
                  <p className="text-sm text-gray-500">
                    {[p.position, age !== null && `${age} yrs`, p.currentClub].filter(Boolean).join(' · ') || 'Profile incomplete'}
                    {' · '}
                    {p.videoCount} {p.videoCount === 1 ? 'video' : 'videos'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link to={`/players/${p._id}`} className="text-sm text-gray-300 border border-gray-700 rounded-lg px-3 py-2 hover:border-gray-500">
                    View
                  </Link>
                  <Link to={`/club/players/${p._id}/edit`} className="text-sm text-gray-300 border border-gray-700 rounded-lg px-3 py-2 hover:border-[#34d399] hover:text-[#34d399]">
                    Edit
                  </Link>
                  <Link to={`/club/upload?player=${p._id}`} className="text-sm text-black bg-[#34d399] rounded-lg px-3 py-2 font-bold hover:bg-[#10b981]">
                    Upload video
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyPlayers;
