import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import API from '../api';
import { ageFrom } from '../playerUtils';

function VideoDetail() {
  const { id } = useParams();
  const [video, setVideo] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setVideo(null);
    setError('');

    if (!localStorage.getItem('token')) {
      setError('Please login to watch player performances.');
      return;
    }

    API.get(`/videos/specific/${id}`)
      .then(res => setVideo(res.data))
      .catch(err => {
        console.error("Video details not found: ", err);
        const status = err.response?.status;
        if (status === 401) setError('Your session has expired. Please login again.');
        else if (status === 404) setError('This video could not be found.');
        else setError('Could not load this video. Please try again.');
      });
  }, [id]);

  if (error) {
    const needsLogin = error.toLowerCase().includes('login');
    return (
      <div className="max-w-xl mx-auto mt-20 text-center">
        <p className="text-xl font-bold text-gray-300 mb-6">{error}</p>
        <Link
          to={needsLogin ? '/login' : '/'}
          className="bg-[#059669] text-white px-6 py-3 rounded-full font-bold hover:bg-[#10b981] transition-all"
        >
          {needsLogin ? 'Go to Login' : 'Back to Feed'}
        </Link>
      </div>
    );
  }

  if (!video) return <div className="text-white text-center mt-20 font-black">LOADING VIDEO...</div>;

  return (
    <div className="max-w-6xl mx-auto p-6 min-h-screen">
      <Link to="/" className="inline-block text-gray-400 hover:text-white mb-6">← Back to Feed</Link>

      <div className="relative rounded-[2.5rem] overflow-hidden shadow-2xl border-4 border-gray-800 bg-black">
        <video
          key={video.videoUrl}
          controls
          poster={video.thumbnail}
          className="w-full h-full object-contain aspect-video"
          controlsList="nodownload"
        >
          <source src={video.videoUrl} />
          Your browser does not support the video tag.
        </video>
      </div>

      <div className="mt-12 p-10 bg-gray-900/60 backdrop-blur-xl rounded-[3rem] border border-gray-800 shadow-2xl">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          {video.category && (
            <span className="text-[#34d399] text-xs font-bold uppercase tracking-wider border border-[#34d399]/40 rounded-full px-3 py-1">
              {video.category}
            </span>
          )}
          {video.uploadDate && (
            <span className="text-gray-500 text-xs">{new Date(video.uploadDate).toLocaleDateString()}</span>
          )}
          {video.uploader?.username && (
            <span className="text-gray-500 text-xs">Uploaded by {video.uploader.username}</span>
          )}
        </div>
        {video.playerRef?._id ? (
          <Link to={`/players/${video.playerRef._id}`} className="group inline-block">
            <h1 className="text-4xl md:text-6xl font-black text-white italic uppercase tracking-tighter break-words group-hover:text-[#34d399] transition-colors">
              {video.playerRef.name || video.player}
            </h1>
          </Link>
        ) : (
          <h1 className="text-4xl md:text-6xl font-black text-white italic uppercase tracking-tighter break-words">
            {video.player}
          </h1>
        )}
        {video.playerRef?._id && (
          <p className="text-gray-400 mt-2">
            {[
              video.playerRef.position,
              ageFrom(video.playerRef.birthDate) !== null && `${ageFrom(video.playerRef.birthDate)} yrs`,
              video.playerRef.currentClub,
            ]
              .filter(Boolean)
              .join(' · ')}
            {' '}
            <Link to={`/players/${video.playerRef._id}`} className="text-[#34d399] hover:underline ml-2">
              View profile →
            </Link>
          </p>
        )}
        {video.title && <p className="text-gray-400 text-lg mt-2">{video.title}</p>}
        <div className="mt-6 p-8 bg-black/40 rounded-2xl border border-gray-800">
          <h3 className="text-[#34d399] font-bold uppercase tracking-widest mb-4">Tactical Analysis</h3>
          <p className="text-gray-300 text-xl leading-relaxed italic whitespace-pre-line">
            {video.description || 'No notes yet.'}
          </p>
        </div>
      </div>
    </div>
  );
}

export default VideoDetail;
