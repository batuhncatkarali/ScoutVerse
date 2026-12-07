import axios from 'axios';

// The API address can be overridden with the VITE_API_URL environment variable on Vercel.
// To use a local backend, put this in frontend/.env.local:
//   VITE_API_URL=http://localhost:5000/api
// Works whether or not the address ends with "/api".
const rawUrl = (import.meta.env.VITE_API_URL || 'https://scoutverse-zkbd.onrender.com').replace(/\/+$/, '');
const baseURL = rawUrl.endsWith('/api') ? rawUrl : `${rawUrl}/api`;

const API = axios.create({
  baseURL,
  timeout: 90000, // The first request can take 30-60s while Render wakes up
});

// Attach the token to every request when logged in.
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Treat the user as logged out when the session has expired (401).
API.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && localStorage.getItem('token')) {
      localStorage.removeItem('token');
      localStorage.removeItem('role');
    }
    return Promise.reject(err);
  }
);

// Server address without "/api", used for the Socket.IO chat connection.
export const API_ORIGIN = baseURL.replace(/\/api$/, '');

export default API;
