import React from 'react';
import { Link, useNavigate } from 'react-router-dom';

// Video card used on the home feed and on player profiles.
const VideoCard = ({ video, isLoggedIn, showPlayer = true }) => {
  const navigate = useNavigate();

  // The whole card is a link, so the player name uses navigate() instead of a nested link.
  const openPlayer = (e) => {
    if (!video.playerRef) return;
    e.preventDefault();
    e.stopPropagation();
    navigate(`/players/${video.playerRef}`);
  };

  return (
    <Link
      to={isLoggedIn ? `/video/${video._id}` : '/login'}
      className={`block group ${!isLoggedIn ? 'cursor-not-allowed' : ''}`}
      onClick={() => {
        if (!isLoggedIn) {
          alert('Access Denied: Please login to watch player performances!');
        }
      }}
    >
      <div
        className={`bg-gray-900/40 border border-gray-800 rounded-2xl overflow-hidden p-1 h-full transition-all
        ${isLoggedIn ? 'hover:border-[#34d399]' : 'opacity-80'}`}
      >
        <div className="aspect-video bg-black rounded-xl relative mb-4 overflow-hidden">
          {video.thumbnail ? (
            <img
              src={video.thumbnail}
              alt={video.title || video.player}
              loading="lazy"
              className={`w-full h-full object-cover transition-transform duration-300 ${
                isLoggedIn ? 'group-hover:scale-105' : 'blur-md scale-110'
              }`}
            />
          ) : (
            isLoggedIn && (
              <div className="w-full h-full flex items-center justify-center">
                <span className="text-[#34d399] font-mono text-xs opacity-70">VIEW ANALYSIS</span>
              </div>
            )
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent pointer-events-none"></div>

          {isLoggedIn ? (
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <span className="w-14 h-14 rounded-full bg-[#34d399]/90 flex items-center justify-center shadow-lg">
                <span className="ml-1 w-0 h-0 border-y-[10px] border-y-transparent border-l-[16px] border-l-black"></span>
              </span>
            </div>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="flex items-center gap-2 bg-black/70 border border-gray-700 rounded-full px-4 py-2">
                <span className="text-base">🔒</span>
                <span className="text-[10px] font-black uppercase tracking-widest text-white">Member Only</span>
              </span>
            </div>
          )}
        </div>

        <div className="px-3 pb-3">
          <h3 className="text-lg font-bold text-white mb-1 group-hover:text-[#34d399] transition-colors">
            {video.title || video.player}
          </h3>
          {showPlayer && video.title && (
            <p className="text-sm mb-1">
              {video.playerRef ? (
                <span
                  role="link"
                  tabIndex={0}
                  onClick={openPlayer}
                  onKeyDown={(e) => e.key === 'Enter' && openPlayer(e)}
                  className="text-gray-400 hover:text-[#34d399] hover:underline cursor-pointer"
                >
                  {video.player}
                </span>
              ) : (
                <span className="text-gray-400">{video.player}</span>
              )}
            </p>
          )}
          <p className="text-gray-500 text-sm mb-4 line-clamp-1">
            {isLoggedIn ? video.description : 'Login to view scout notes and analysis...'}
          </p>

          <div className="flex justify-between items-center border-t border-gray-800 pt-3">
            <span className="text-[#34d399] text-xs font-bold uppercase tracking-wider">{video.category}</span>
            <span className="text-gray-600 text-[10px]">{new Date(video.uploadDate).toLocaleDateString()}</span>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default VideoCard;
