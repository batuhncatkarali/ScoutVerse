import { useState, useEffect, useCallback } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate, useParams, useLocation } from 'react-router-dom'
import API from './api'
import Register from './pages/Register'
import Login from './pages/Login'
import VideoDetail from './pages/VideoDetail'
import UploadVideo from './pages/UploadVideo';
import ScoutChat from './pages/ScoutChat';
import Players from './pages/Players';
import PlayerProfile from './pages/PlayerProfile';
import PlayerForm from './pages/PlayerForm';
import VideoCard from './components/VideoCard';
import ClubLayout from './pages/club/ClubLayout';
import ClubOverview from './pages/club/ClubOverview';
import MyPlayers from './pages/club/MyPlayers';
import MyVideos from './pages/club/MyVideos';
import Shortlist from './pages/Shortlist';

// Old addresses now live in the Club Panel.
const RedirectToClubUpload = () => <Navigate to={`/club/upload${useLocation().search}`} replace />;
const RedirectToClubPlayerEdit = () => <Navigate to={`/club/players/${useParams().id}/edit`} replace />;
import Footer from './components/Footer';
import Header from './components/Header';
import Hero from './components/Hero';

function App() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [slowServer, setSlowServer] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const token = localStorage.getItem('token');
  const userRole = localStorage.getItem('role'); 
  const isLoggedIn = !!token;

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role'); 
    alert("Logged out successfully!");
    window.location.href = "/";
  };

  const loadVideos = useCallback(() => {
    setLoading(true);
    setLoadError('');
    setSlowServer(false);
    // Let the user know if the server is waking up.
    const slowTimer = setTimeout(() => setSlowServer(true), 4000);

    API.get('/videos/all')
      .then(response => {
        setVideos(Array.isArray(response.data) ? response.data : []);
      })
      .catch(error => {
        console.error("Error fetching videos:", error);
        setLoadError("We couldn't reach the server. Please try again.");
      })
      .finally(() => {
        clearTimeout(slowTimer);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadVideos();
  }, [loadVideos]);

  const term = searchTerm.trim().toLowerCase();
  const filteredVideos = videos.filter((video) => {
    if (!term) return true;
    const player = video.player ? video.player.toLowerCase() : "";
    const title = video.title ? video.title.toLowerCase() : "";
    const category = video.category ? video.category.toLowerCase() : "";
    return player.includes(term) || title.includes(term) || category.includes(term);
  });

  return (
    <Router>
      <div className="min-h-screen bg-ink text-white flex flex-col">
        <Header isLoggedIn={isLoggedIn} userRole={userRole} onLogout={handleLogout} />

        <div className="flex-grow w-full max-w-7xl mx-auto px-4 md:px-8 py-8 md:py-12">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/upload" element={<RedirectToClubUpload />} />
            <Route path="/chat" element={<ScoutChat />} />
            <Route path="/shortlist" element={<Shortlist />} />
            <Route path="/players" element={<Navigate to="/" replace />} />
            <Route path="/players/new" element={<Navigate to="/club/players/new" replace />} />
            <Route path="/players/:id" element={<PlayerProfile />} />
            <Route path="/players/:id/edit" element={<RedirectToClubPlayerEdit />} />

            <Route path="/club" element={<ClubLayout />}>
              <Route index element={<ClubOverview />} />
              <Route path="players" element={<MyPlayers />} />
              <Route path="players/new" element={<PlayerForm />} />
              <Route path="players/:id/edit" element={<PlayerForm />} />
              <Route path="upload" element={<UploadVideo />} />
              <Route path="videos" element={<MyVideos />} />
            </Route>

            <Route path="/" element={
              <>
                {!isLoggedIn && <Hero videoCount={loading ? null : videos.length} />}
                <Players />
              </>
            } />

            <Route path="/videos" element={
              <main>
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
                  <div>
                    <h2 className="text-4xl md:text-5xl text-white">Video Feed</h2>
                    <p className="text-gray-500 mt-1">Discover the future stars of football.</p>
                  </div>
                  <div className="relative w-full md:w-80">
                    <input
                      type="text"
                      placeholder="Search player, title or position"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full bg-ink-2 border border-gray-800 p-3 pl-11 rounded-sm text-white outline-none focus:border-accent transition-all text-sm"
                    />
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 opacity-40">🔍</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {loading ? (
                    <>
                      {[0, 1, 2].map((i) => (
                        <div key={i} className="bg-gray-900/40 border border-gray-800 rounded-2xl p-1 animate-pulse">
                          <div className="aspect-video bg-gray-800/60 rounded-xl mb-4"></div>
                          <div className="px-3 pb-3 space-y-3">
                            <div className="h-4 bg-gray-800 rounded w-2/3"></div>
                            <div className="h-3 bg-gray-800 rounded w-1/2"></div>
                          </div>
                        </div>
                      ))}
                      {slowServer && (
                        <p className="col-span-full text-center text-gray-500 text-sm">
                          Waking up the server, this can take up to a minute…
                        </p>
                      )}
                    </>
                  ) : loadError ? (
                    <div className="col-span-full border-2 border-dashed border-red-900/60 rounded-xl flex flex-col items-center justify-center h-[350px] text-gray-500 bg-gray-900/10 gap-4">
                      <p className="text-xl font-bold text-gray-400">{loadError}</p>
                      <button
                        onClick={loadVideos}
                        className="bg-accent text-black px-6 py-2 rounded-sm font-bold hover:bg-accent-hover transition-all cursor-pointer"
                      >
                        Try again
                      </button>
                    </div>
                  ) : filteredVideos.length > 0 ? (
                    filteredVideos.map((video) => (
                      <VideoCard key={video._id} video={video} isLoggedIn={isLoggedIn} />
                    ))
                  ) : (
                    <div className="col-span-full border-2 border-dashed border-gray-800 rounded-xl flex flex-col items-center justify-center h-[350px] text-gray-600 bg-gray-900/10">
                      <p className="text-xl font-bold text-gray-500">
                        {videos.length > 0 ? `No results for "${searchTerm}"` : "No videos found yet"}
                      </p>
                    </div>
                  )}
                </div>
              </main>
            } />

            <Route path="/video/:id" element={<VideoDetail />} />
          </Routes>
        </div>

        <Footer />
      </div>
    </Router>
  )
}

export default App;