import axios from 'axios';

// Adres Vercel'de VITE_API_URL ortam değişkeniyle değiştirilebilir.
// Yerelde backend'i denemek için frontend/.env.local içine:
//   VITE_API_URL=http://localhost:5000/api
// Adres "/api" ile bitse de bitmese de doğru çalışır.
const rawUrl = (import.meta.env.VITE_API_URL || 'https://scoutverse-zkbd.onrender.com').replace(/\/+$/, '');
const baseURL = rawUrl.endsWith('/api') ? rawUrl : `${rawUrl}/api`;

const API = axios.create({
  baseURL,
  timeout: 90000, // Render uykudan uyanırken ilk istek 30-60 sn sürebilir
});

// Giriş yapılmışsa her isteğe token otomatik eklenir.
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Oturum süresi dolduysa (401) kullanıcıyı çıkış yapmış say.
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

export default API;
