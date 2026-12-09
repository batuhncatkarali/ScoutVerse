import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import API from '../api';
import { POSITIONS, FEET, DETAILED_POSITIONS, canEditPlayer } from '../playerUtils';

const EMPTY = {
  name: '',
  position: '',
  detailedPosition: '',
  birthDate: '',
  nationality: '',
  currentClub: '',
  preferredFoot: '',
  height: '',
  weight: '',
  bio: '',
};

const inputClass =
  'w-full bg-ink border border-gray-800 rounded-2xl px-5 py-3 text-white focus:border-accent outline-none transition-all';
const labelClass = 'block text-sm font-bold text-gray-400 mb-2 ml-1';

// Used both for adding a new player (/players/new) and editing one (/players/:id/edit).
const PlayerForm = () => {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnToUpload = searchParams.get('return') === 'upload';

  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [forbidden, setForbidden] = useState(false);

  const isClub = !!localStorage.getItem('token') && localStorage.getItem('role') === 'club';

  useEffect(() => {
    if (!isEdit) return;
    API.get(`/players/${id}`)
      .then((res) => {
        const p = res.data;
        if (!canEditPlayer(p)) setForbidden(true);
        setForm({
          name: p.name || '',
          position: p.position || '',
          detailedPosition: p.detailedPosition || '',
          birthDate: p.birthDate ? p.birthDate.slice(0, 10) : '',
          nationality: p.nationality || '',
          currentClub: p.currentClub || '',
          preferredFoot: p.preferredFoot || '',
          height: p.height ?? '',
          weight: p.weight ?? '',
          bio: p.bio || '',
        });
      })
      .catch(() => setError('Could not load this player.'))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // Picking a detailed position also sets the general one (e.g. LB -> Defender).
  const onDetailedChange = (e) => {
    const code = e.target.value;
    const group = DETAILED_POSITIONS.find((d) => d.code === code)?.group;
    setForm({ ...form, detailedPosition: code, position: group || form.position });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      const res = isEdit ? await API.put(`/players/${id}`, form) : await API.post('/players', form);
      const playerId = res.data._id;
      navigate(returnToUpload ? `/club/upload?player=${playerId}` : '/club/players');
    } catch (err) {
      const data = err.response?.data;
      setError(data?.message || 'Could not save the player. Please try again.');
      setSaving(false);
    }
  };

  if (!isClub || forbidden) {
    return (
      <div className="max-w-xl mx-auto mt-20 text-center">
        <p className="text-xl font-bold text-gray-300 mb-6">
          {forbidden ? 'You can only edit players your club added.' : 'Only club accounts can add or edit players.'}
        </p>
        <Link to="/players" className="bg-accent text-black px-6 py-3 rounded-sm font-bold hover:bg-accent-hover transition-all">
          All Players
        </Link>
      </div>
    );
  }

  if (loading) return <div className="text-white text-center mt-20 font-black">LOADING...</div>;

  return (
    <div className="max-w-2xl">
      <div className="bg-ink-2 border border-gray-800 p-8 md:p-10 rounded-xl shadow-2xl">
        <h2 className="text-3xl font-black text-white mb-2">{isEdit ? 'Edit Player' : 'Add New Player'}</h2>
        <p className="text-gray-500 mb-8">Only the name is required. You can fill in the rest later.</p>

        <form onSubmit={onSubmit} className="space-y-5">
          <div>
            <label className={labelClass}>Full Name *</label>
            <input name="name" value={form.name} onChange={onChange} required maxLength={80} className={inputClass} placeholder="e.g. Arda Güler" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className={labelClass}>Detailed Position</label>
              <select name="detailedPosition" value={form.detailedPosition} onChange={onDetailedChange} className={inputClass}>
                <option value="">Select detailed position</option>
                {POSITIONS.map((group) => (
                  <optgroup key={group} label={group}>
                    {DETAILED_POSITIONS.filter((d) => d.group === group).map((d) => (
                      <option key={d.code} value={d.code}>{d.code} · {d.label}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Position</label>
              <select
                name="position"
                value={form.position}
                onChange={onChange}
                disabled={!!form.detailedPosition}
                className={`${inputClass} disabled:opacity-60`}
              >
                <option value="">Select position</option>
                {POSITIONS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass}>Date of Birth</label>
              <input type="date" name="birthDate" value={form.birthDate} onChange={onChange} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Nationality</label>
              <input name="nationality" value={form.nationality} onChange={onChange} maxLength={60} className={inputClass} placeholder="e.g. Turkey" />
            </div>
            <div>
              <label className={labelClass}>Current Club</label>
              <input name="currentClub" value={form.currentClub} onChange={onChange} maxLength={80} className={inputClass} placeholder="e.g. Lefke FC U19" />
            </div>
            <div>
              <label className={labelClass}>Preferred Foot</label>
              <select name="preferredFoot" value={form.preferredFoot} onChange={onChange} className={inputClass}>
                <option value="">Select foot</option>
                {FEET.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Height (cm)</label>
                <input type="number" name="height" value={form.height} onChange={onChange} min={120} max={230} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Weight (kg)</label>
                <input type="number" name="weight" value={form.weight} onChange={onChange} min={30} max={150} className={inputClass} />
              </div>
            </div>
          </div>

          <div>
            <label className={labelClass}>About the Player</label>
            <textarea
              name="bio"
              value={form.bio}
              onChange={onChange}
              maxLength={2000}
              rows={5}
              className={`${inputClass} resize-y`}
              placeholder="Playing style, strengths, career so far..."
            />
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-accent text-black font-black py-4 rounded-2xl hover:bg-accent-hover transition-all shadow-lg cursor-pointer disabled:opacity-60 disabled:cursor-wait"
            >
              {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Add Player'}
            </button>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="px-6 border border-gray-700 text-gray-300 rounded-2xl font-bold hover:border-gray-500 transition-all cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PlayerForm;
