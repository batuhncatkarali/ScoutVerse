import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import API from '../../api';
import { POSITIONS } from '../../playerUtils';

const inputClass =
  'w-full bg-[#030712] border border-gray-800 rounded-xl px-4 py-2 text-white focus:border-[#34d399] outline-none transition-all text-sm';

const MyVideos = () => {
  const [videos, setVideos] = useState(null);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState({ title: '', description: '', category: '' });
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    API.get('/videos/mine')
      .then((res) => setVideos(res.data))
      .catch(() => setError("We couldn't load your videos. Please try again."));
  }, []);

  const startEdit = (video) => {
    setEditingId(video._id);
    setDraft({ title: video.title || '', description: video.description || '', category: video.category || '' });
  };

  const saveEdit = async (id) => {
    setBusyId(id);
    try {
      const res = await API.put(`/videos/${id}`, draft);
      setVideos((list) => list.map((v) => (v._id === id ? { ...v, ...res.data } : v)));
      setEditingId(null);
    } catch (err) {
      alert(err.response?.data?.message || 'Could not save the changes.');
    } finally {
      setBusyId(null);
    }
  };

  const deleteVideo = async (video) => {
    const ok = window.confirm(
      `Delete "${video.title || video.player}"?\n\nThe video will be removed from ScoutVerse and from Cloudinary. This cannot be undone.`
    );
    if (!ok) return;

    setBusyId(video._id);
    try {
      await API.delete(`/videos/${video._id}`);
      setVideos((list) => list.filter((v) => v._id !== video._id));
    } catch (err) {
      alert(err.response?.data?.message || 'Could not delete the video.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap justify-between items-end gap-4 mb-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-100">My Videos</h2>
          <p className="text-gray-500 mt-2">Edit or remove the videos your club uploaded.</p>
        </div>
        <Link to="/club/upload" className="bg-[#34d399] text-black font-bold px-6 py-3 rounded-xl hover:bg-[#10b981] transition-all">
          ⬆️ Upload Video
        </Link>
      </div>

      {error ? (
        <p className="text-red-400">{error}</p>
      ) : videos === null ? (
        <p className="text-gray-500">Loading…</p>
      ) : videos.length === 0 ? (
        <p className="text-gray-500">No videos yet.</p>
      ) : (
        <div className="space-y-3">
          {videos.map((v) => {
            const editing = editingId === v._id;
            const busy = busyId === v._id;
            return (
              <div key={v._id} className="bg-gray-900/40 border border-gray-800 rounded-2xl p-4">
                <div className="flex flex-wrap gap-4">
                  <Link to={`/video/${v._id}`} className="w-40 aspect-video bg-black rounded-lg overflow-hidden shrink-0">
                    {v.thumbnail && <img src={v.thumbnail} alt="" loading="lazy" className="w-full h-full object-cover" />}
                  </Link>

                  {editing ? (
                    <div className="flex-1 min-w-[220px] space-y-2">
                      <input
                        value={draft.title}
                        onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                        maxLength={120}
                        placeholder="Title"
                        className={inputClass}
                      />
                      <select
                        value={draft.category}
                        onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                        className={inputClass}
                      >
                        <option value="">No category</option>
                        {POSITIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                      </select>
                      <textarea
                        value={draft.description}
                        onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                        maxLength={2000}
                        rows={3}
                        placeholder="Scout notes & description"
                        className={`${inputClass} resize-y`}
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => saveEdit(v._id)}
                          disabled={busy || !draft.title.trim()}
                          className="bg-[#34d399] text-black font-bold text-sm px-4 py-2 rounded-lg hover:bg-[#10b981] cursor-pointer disabled:opacity-50"
                        >
                          {busy ? 'Saving…' : 'Save'}
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="text-sm text-gray-300 border border-gray-700 rounded-lg px-4 py-2 hover:border-gray-500 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex-1 min-w-[180px]">
                        <p className="font-bold text-white">{v.title || '(untitled)'}</p>
                        <p className="text-sm text-gray-400">
                          {v.playerRef ? (
                            <Link to={`/players/${v.playerRef}`} className="hover:text-[#34d399]">{v.player}</Link>
                          ) : (
                            v.player
                          )}
                          {v.category && <span className="text-[#34d399]"> · {v.category}</span>}
                        </p>
                        <p className="text-xs text-gray-600 mt-1">
                          {new Date(v.uploadDate).toLocaleDateString()}
                          {v.isLegacy && ' · older upload'}
                        </p>
                        {v.description && <p className="text-sm text-gray-500 mt-2 line-clamp-2">{v.description}</p>}
                      </div>
                      <div className="flex md:flex-col gap-2 self-start">
                        <button
                          onClick={() => startEdit(v)}
                          disabled={busy}
                          className="text-sm text-gray-300 border border-gray-700 rounded-lg px-4 py-2 hover:border-[#34d399] hover:text-[#34d399] cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteVideo(v)}
                          disabled={busy}
                          className="text-sm text-red-400 border border-red-900/60 rounded-lg px-4 py-2 hover:bg-red-900/30 cursor-pointer disabled:opacity-50"
                        >
                          {busy ? 'Deleting…' : 'Delete'}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyVideos;
