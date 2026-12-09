import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import API from '../api';
import VideoCard from '../components/VideoCard';
import FavoriteButton, { isScout } from '../components/FavoriteButton';
import { ageFrom, initials, canEditPlayer, detailedLabel } from '../playerUtils';

const Stat = ({ label, value }) => (
  <div className="bg-black/30 border border-gray-800 rounded-2xl px-5 py-4">
    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">{label}</p>
    <p className="text-lg font-bold text-white mt-1">{value ?? '—'}</p>
  </div>
);

const PlayerProfile = () => {
  const { id } = useParams();
  const [player, setPlayer] = useState(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const isLoggedIn = !!localStorage.getItem('token');

  // Scouts: is this player already in the shortlist?
  useEffect(() => {
    if (!isScout()) return;
    API.get('/favorites/ids')
      .then((res) => setSaved(res.data.includes(id)))
      .catch(() => {});
  }, [id]);

  useEffect(() => {
    setPlayer(null);
    setError('');
    API.get(`/players/${id}`)
      .then((res) => setPlayer(res.data))
      .catch((err) =>
        setError(err.response?.status === 404 ? 'This player could not be found.' : 'Could not load this player.')
      );
  }, [id]);

  if (error) {
    return (
      <div className="max-w-xl mx-auto mt-20 text-center">
        <p className="text-xl font-bold text-gray-300 mb-6">{error}</p>
        <Link to="/players" className="bg-accent text-black px-6 py-3 rounded-sm font-bold hover:bg-accent-hover transition-all">
          All Players
        </Link>
      </div>
    );
  }

  if (!player) return <div className="text-white text-center mt-20 font-black">LOADING PLAYER...</div>;

  const age = ageFrom(player.birthDate);

  return (
    <main className="max-w-6xl mx-auto">
      <Link to="/players" className="inline-block text-gray-400 hover:text-white mb-6">← All Players</Link>

      <section className="p-8 md:p-10 bg-gray-900/60 rounded-xl border border-gray-800 shadow-2xl">
        <div className="flex flex-wrap items-center gap-6">
          <div className="w-24 h-24 shrink-0 rounded-full bg-accent/20 border-2 border-accent/50 flex items-center justify-center text-accent font-black text-3xl">
            {initials(player.name)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap gap-2">
              {player.detailedPosition && (
                <span className="bg-accent text-black text-xs font-extrabold uppercase tracking-wider rounded-sm px-3 py-1">
                  {player.detailedPosition} · {detailedLabel(player.detailedPosition)}
                </span>
              )}
              {player.position && (
                <span className="text-accent text-xs font-bold uppercase tracking-wider border border-accent/40 rounded-sm px-3 py-1">
                  {player.position}
                </span>
              )}
            </div>
            <h1 className="text-4xl md:text-5xl font-black text-white italic uppercase tracking-tighter mt-3 break-words">
              {player.name}
            </h1>
            {player.currentClub && <p className="text-gray-400 mt-1">{player.currentClub}</p>}
          </div>
          <FavoriteButton playerId={player._id} saved={saved} onChange={setSaved} />
          {canEditPlayer(player) && (
            <Link
              to={`/club/players/${player._id}/edit`}
              className="border border-gray-700 text-gray-300 px-5 py-2 rounded-sm font-bold hover:border-accent hover:text-accent transition-all"
            >
              Edit Profile
            </Link>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-8">
          <Stat label="Age" value={age !== null ? age : null} />
          <Stat label="Nationality" value={player.nationality} />
          <Stat label="Preferred Foot" value={player.preferredFoot} />
          <Stat label="Height" value={player.height ? `${player.height} cm` : null} />
          <Stat label="Weight" value={player.weight ? `${player.weight} kg` : null} />
        </div>

        {player.bio && (
          <div className="mt-6 p-6 bg-black/30 rounded-2xl border border-gray-800">
            <h3 className="text-accent font-bold uppercase tracking-widest text-sm mb-3">About</h3>
            <p className="text-gray-300 leading-relaxed whitespace-pre-line">{player.bio}</p>
          </div>
        )}
      </section>

      <section className="mt-12">
        <h2 className="text-2xl font-bold text-gray-100 mb-6">
          Videos <span className="text-gray-600 font-normal">({player.videos.length})</span>
        </h2>
        {player.videos.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {player.videos.map((video) => (
              <VideoCard key={video._id} video={video} isLoggedIn={isLoggedIn} showPlayer={false} />
            ))}
          </div>
        ) : (
          <p className="text-gray-500">No videos for this player yet.</p>
        )}
      </section>
    </main>
  );
};

export default PlayerProfile;
