import React, { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import API from '../api';

const Register = () => {
  const [searchParams] = useSearchParams();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    // "Join as club / scout" buttons on the home page preselect the account type.
    role: searchParams.get('role') === 'club' ? 'club' : 'scout'
  });
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  
  const navigate = useNavigate();
  const { username, email, password, role } = formData;

  const onChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const onFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (password.length < 6) {
      alert('Password must be at least 6 characters.');
      return;
    }
    if (!file) {
      alert('Please upload a verification document.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('Document must be smaller than 5 MB.');
      return;
    }

    setSubmitting(true);
    const data = new FormData();
    data.append('username', username);
    data.append('email', email);
    data.append('password', password);
    data.append('role', role);
    data.append('document', file);
    try {
      await API.post('/auth/register', data);

      alert('Registration Successful! Your document is being reviewed.');
      navigate('/login');
    } catch (err) {
      console.error(err.response?.data);
      alert(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-10">
      <div className="bg-ink-2 border border-gray-800 p-10 rounded-xl shadow-2xl w-full max-w-lg">
        <h2 className="text-3xl font-black text-white text-center mb-2">Create Account</h2>
        <p className="text-gray-500 text-center mb-8 font-medium">Join the ScoutVerse network</p>
        
        <form onSubmit={onSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-bold text-gray-400 mb-2 ml-1">Full Name / Club Name</label>
            <input type="text" name="username" value={username} onChange={onChange} className="w-full bg-ink border border-gray-800 rounded-2xl px-5 py-4 text-white focus:border-accent outline-none transition-all" placeholder="Enter name" required />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-400 mb-2 ml-1">Email Address</label>
            <input type="email" name="email" value={email} onChange={onChange} className="w-full bg-ink border border-gray-800 rounded-2xl px-5 py-4 text-white focus:border-accent outline-none transition-all" placeholder="example@mail.com" required />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-400 mb-2 ml-1">Account Type</label>
            <select name="role" value={role} onChange={onChange} className="w-full bg-ink border border-gray-800 rounded-2xl px-5 py-4 text-white focus:border-accent outline-none transition-all">
              <option value="scout">🔍 Scout (Talent Hunter)</option>
              <option value="club">⚽ Club Personnel (Uploader)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-400 mb-2 ml-1">Verification Document (License/ID)</label>
            <input 
              type="file" 
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              onChange={onFileChange} 
              className="w-full bg-ink border-2 border-dashed border-gray-800 rounded-2xl px-5 py-6 text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-accent file:text-black hover:file:bg-accent-hover cursor-pointer" 
              required 
            />
            <p className="text-[10px] text-gray-600 mt-2 ml-1">* Upload a PDF or image (max 5 MB) to verify your professional status. It is stored privately.</p>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-400 mb-2 ml-1">Password</label>
            <input type="password" name="password" value={password} onChange={onChange} className="w-full bg-ink border border-gray-800 rounded-2xl px-5 py-4 text-white focus:border-accent outline-none transition-all" placeholder="At least 6 characters" minLength={6} required />
          </div>

          <button type="submit" disabled={submitting} className="w-full bg-accent text-black font-black py-4 rounded-2xl hover:bg-accent-hover transition-all shadow-lg mt-4 cursor-pointer disabled:opacity-60 disabled:cursor-wait">
            {submitting ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-gray-500 mt-8 text-sm">
          Already have an account? 
          <Link to="/login" className="text-accent font-bold hover:underline ml-1">Login</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;