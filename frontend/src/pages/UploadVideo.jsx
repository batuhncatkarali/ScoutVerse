import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import API from '../api';
import { POSITIONS } from '../playerUtils';

const inputClass =
  'w-full bg-[#030712] border border-gray-800 rounded-2xl px-5 py-3 text-white focus:border-[#34d399] outline-none transition-all';
const labelClass = 'block text-sm font-bold text-gray-400 mb-2 ml-1';

const UploadVideo = () => {
  const [searchParams] = useSearchParams();
  const [formData, setFormData] = useState({
    title: '',
    playerId: searchParams.get('player') || '',
    category: '',
    description: '',
  });

  const [players, setPlayers] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [progress, setProgress] = useState(null);

  const navigate = useNavigate();

  // Load players for the dropdown. A player chosen elsewhere (?player=id) is preselected.
  useEffect(() => {
    API.get('/players')
      .then((res) => {
        setPlayers(res.data);
        const chosen = res.data.find((p) => p._id === searchParams.get('player'));
        if (chosen?.position) setFormData((f) => ({ ...f, category: f.category || chosen.position }));
      })
      .catch(() => alert('Could not load players. Please refresh the page.'));
  }, [searchParams]);

  const onPlayerChange = (e) => {
    const playerId = e.target.value;
    const player = players.find((p) => p._id === playerId);
    // Use the player's position as the default category.
    setFormData({ ...formData, playerId, category: player?.position || formData.category });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (progress !== null) return;
    if (!formData.playerId) {
      alert('Please select a player!');
      return;
    }
    if (!selectedFile) {
      alert('Please select a video file!');
      return;
    }
    if (selectedFile.size > 100 * 1024 * 1024) {
      alert('Video must be smaller than 100 MB.');
      return;
    }

    setProgress(0);
    try {
      const data = new FormData();
      data.append('playerId', formData.playerId);
      data.append('title', formData.title);
      data.append('category', formData.category);
      data.append('description', formData.description);
      data.append('video', selectedFile);

      await API.post('/videos/upload', data, {
        timeout: 0, // large videos can take a while
        onUploadProgress: (e) => {
          if (e.total) setProgress(Math.round((e.loaded / e.total) * 100));
        },
      });

      alert('✅ Video successfully uploaded!');
      navigate('/club/videos');
    } catch (err) {
      console.error('Upload error details:', err.response?.data);
      alert('❌ Upload failed: ' + (err.response?.data?.message || 'Server Error'));
      setProgress(null);
    }
  };

  const uploading = progress !== null;

  return (
    <div className="max-w-2xl">
      <h2 className="text-3xl font-bold tracking-tight text-gray-100">Upload Video</h2>
      <p className="text-gray-500 mt-2 mb-8">Add a new highlight video to a player's profile.</p>

      <form onSubmit={handleSubmit} className="bg-[#111827] border border-gray-800 p-8 rounded-[2rem] space-y-5">
        <div>
          <label className={labelClass}>Player *</label>
          <select value={formData.playerId} onChange={onPlayerChange} required className={inputClass}>
            <option value="">Select a player</option>
            {players.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
                {p.position ? ` (${p.position})` : ''}
              </option>
            ))}
          </select>
          <Link to="/club/players/new?return=upload" className="inline-block text-sm text-[#34d399] hover:underline mt-2 ml-1">
            Player not in the list? Add a new player →
          </Link>
        </div>

        <div>
          <label className={labelClass}>Video Title *</label>
          <input
            type="text"
            value={formData.title}
            placeholder="e.g. Training Session Highlights"
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            maxLength={120}
            required
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Video File * (.mp4, .mov, max 100 MB)</label>
          <input
            type="file"
            accept="video/*"
            onChange={(e) => setSelectedFile(e.target.files[0])}
            required
            className="w-full bg-[#030712] border-2 border-dashed border-gray-800 rounded-2xl px-5 py-5 text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-[#34d399] file:text-black hover:file:bg-[#10b981] cursor-pointer"
          />
        </div>

        <div>
          <label className={labelClass}>Position / Category *</label>
          <select
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            required
            className={inputClass}
          >
            <option value="">Select position</option>
            {POSITIONS.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelClass}>Scout Notes & Description</label>
          <textarea
            value={formData.description}
            placeholder="Provide technical analysis..."
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            maxLength={2000}
            rows={5}
            className={`${inputClass} resize-y`}
          />
        </div>

        {uploading && (
          <div className="w-full bg-gray-800 rounded-full h-2 overflow-hidden">
            <div className="bg-[#34d399] h-2 transition-all" style={{ width: `${progress}%` }}></div>
          </div>
        )}

        <button
          type="submit"
          disabled={uploading}
          className="w-full bg-[#34d399] text-black font-black py-4 rounded-2xl hover:bg-[#10b981] transition-all shadow-lg cursor-pointer disabled:opacity-60 disabled:cursor-wait"
        >
          {!uploading ? 'Upload to ScoutVerse (+)' : progress < 100 ? `Uploading… ${progress}%` : 'Processing video…'}
        </button>
      </form>
    </div>
  );
};

export default UploadVideo;
