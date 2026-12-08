import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import API from '../../api';

const StatCard = ({ label, value, to }) => (
  <Link to={to} className="bg-gray-900/40 border border-gray-800 rounded-2xl p-6 hover:border-[#34d399] transition-all">
    <p className="text-xs font-bold uppercase tracking-widest text-gray-500">{label}</p>
    <p className="text-4xl font-black text-white mt-2">{value ?? '…'}</p>
  </Link>
);

const ClubOverview = () => {
  const [players, setPlayers] = useState(null);
  const [videos, setVideos] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([API.get('/players/mine'), API.get('/videos/mine')])
      .then(([p, v]) => {
        setPlayers(p.data);
        setVideos(v.data);
      })
      .catch(() => setError("We couldn't load your club data. Please try again."));
  }, []);

  return (
    <div>
      <h2 className="text-3xl font-bold tracking-tight text-gray-100">Overview</h2>
      <p className="text-gray-500 mt-2 mb-8">Manage your players and their videos in one place.</p>

      {error && <p className="text-red-400 mb-6">{error}</p>}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
        <StatCard label="Players" value={players?.length} to="/club/players" />
        <StatCard label="Videos" value={videos?.length} to="/club/videos" />
      </div>

      <div className="flex flex-wrap gap-3 mb-10">
        <Link to="/club/upload" className="bg-[#34d399] text-black font-bold px-6 py-3 rounded-xl hover:bg-[#10b981] transition-all">
          ⬆️ Upload Video
        </Link>
        <Link
          to="/club/players/new"
          className="border border-gray-700 text-gray-200 font-bold px-6 py-3 rounded-xl hover:border-[#34d399] hover:text-[#34d399] transition-all"
        >
          + Add Player
        </Link>
      </div>

      <h3 className="text-xl font-bold text-gray-100 mb-4">Recent uploads</h3>
      {videos === null ? (
        <p className="text-gray-500">Loading…</p>
      ) : videos.length === 0 ? (
        <p className="text-gray-500">No videos yet. Upload your first one!</p>
      ) : (
        <div className="space-y-3">
          {videos.slice(0, 5).map((v) => (
            <Link
              key={v._id}
              to={`/video/${v._id}`}
              className="flex items-center gap-4 bg-gray-900/40 border border-gray-800 rounded-xl p-3 hover:border-[#34d399] transition-all"
            >
              <div className="w-28 aspect-video bg-black rounded-lg overflow-hidden shrink-0">
                {v.thumbnail && <img src={v.thumbnail} alt="" loading="lazy" className="w-full h-full object-cover" />}
              </div>
              <div className="min-w-0">
                <p className="font-bold text-white truncate">{v.title || v.player}</p>
                <p className="text-sm text-gray-500 truncate">
                  {v.player} · {new Date(v.uploadDate).toLocaleDateString()}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default ClubOverview;
