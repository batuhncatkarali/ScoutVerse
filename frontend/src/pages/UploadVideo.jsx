import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import API from '../api';

const UploadVideo = () => {
  const [searchParams] = useSearchParams();
  const [formData, setFormData] = useState({
    title: '',
    playerId: searchParams.get('player') || '',
    category: '',
    description: ''
  });
  
  const [players, setPlayers] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [progress, setProgress] = useState(null);
  
  const navigate = useNavigate();

  // Load players for the dropdown. A player chosen on the "Add Player" page is preselected.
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
      alert("Please select a player!");
      return;
    }
    if (!selectedFile) {
      alert("Please select a video file!");
      return;
    }
    if (selectedFile.size > 100 * 1024 * 1024) {
      alert("Video must be smaller than 100 MB.");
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
        }
      });

      alert('✅ Video successfully uploaded to the system!');
      navigate(`/players/${formData.playerId}`); 
    } catch (err) {
      console.error("Upload error details:", err.response?.data);
      alert('❌ Upload failed: ' + (err.response?.data?.message || 'Server Error'));
      setProgress(null);
    }
  };

  if (localStorage.getItem('role') !== 'club') {
    return (
      <div style={{ padding: '2rem', color: 'white', textAlign: 'center' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1rem' }}>Only club accounts can upload videos.</h2>
        <button onClick={() => navigate('/login')} style={{ ...buttonStyle, padding: '0.8rem 1.5rem' }}>Login as a club</button>
      </div>
    );
  }

  return (
    <div className="upload-container" style={{ padding: '2rem', color: 'white', backgroundColor: '#0f172a', minHeight: '100vh' }}>
      <h2 style={{ color: '#2ecc71', marginBottom: '1.5rem' }}>Add New Future Star</h2>
      
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem', maxWidth: '600px' }}>
        
        <div style={fieldStyle}>
          <label>Player</label>
          <select value={formData.playerId} onChange={onPlayerChange} required style={inputStyle}>
            <option value="">Select a player</option>
            {players.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}{p.position ? ` (${p.position})` : ''}
              </option>
            ))}
          </select>
          <Link to="/players/new?return=upload" style={{ color: '#34d399', fontSize: '0.85rem' }}>
            Player not in the list? Add a new player →
          </Link>
        </div>

        <div style={fieldStyle}>
          <label>Video Title</label>
          <input 
            type="text" 
            placeholder="e.g. Training Session Highlights" 
            onChange={(e) => setFormData({...formData, title: e.target.value})}
            required 
            style={inputStyle}
          />
        </div>

        {}
        <div style={fieldStyle}>
          <label style={{ color: '#34d399', fontWeight: 'bold' }}>Select Video File (.mp4, .mov, etc.)</label>
          <input 
            type="file" 
            accept="video/*" 
            onChange={(e) => setSelectedFile(e.target.files[0])}
            required 
            style={{...inputStyle, padding: '0.5rem', cursor: 'pointer'}}
          />
        </div>

        <div style={fieldStyle}>
          <label>Position / Category</label>
          <select 
            value={formData.category}
            onChange={(e) => setFormData({...formData, category: e.target.value})}
            style={inputStyle}
            required
          >
            <option value="">Select Position</option>
            <option value="Forward">Forward</option>
            <option value="Midfielder">Midfielder</option>
            <option value="Defender">Defender</option>
            <option value="Goalkeeper">Goalkeeper</option>
          </select>
        </div>

        <div style={fieldStyle}>
          <label>Scout Notes & Description</label>
          <textarea 
            placeholder="Provide technical analysis..." 
            onChange={(e) => setFormData({...formData, description: e.target.value})}
            style={{...inputStyle, height: '120px', resize: 'vertical'}}
          />
        </div>

        <button
          type="submit"
          disabled={progress !== null}
          style={{ ...buttonStyle, opacity: progress !== null ? 0.6 : 1, cursor: progress !== null ? 'wait' : 'pointer' }}
        >
          {progress === null
            ? 'Upload to ScoutVerse (+)'
            : progress < 100
              ? `Uploading… ${progress}%`
              : 'Processing video…'}
        </button>
      </form>
    </div>
  );
};

const fieldStyle = { display: 'flex', flexDirection: 'column', gap: '0.5rem' };
const inputStyle = { 
  padding: '0.8rem', 
  borderRadius: '8px', 
  border: '1px solid #334155', 
  background: '#1e293b', 
  color: 'white',
  outline: 'none'
};
const buttonStyle = { 
  padding: '1rem', 
  borderRadius: '8px', 
  border: 'none', 
  background: '#2ecc71', 
  color: '#0f172a', 
  fontWeight: 'bold', 
  fontSize: '1rem',
  cursor: 'pointer',
  marginTop: '1rem',
  transition: '0.3s opacity'
};

export default UploadVideo;