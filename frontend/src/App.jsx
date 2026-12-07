import { useState, useEffect, useCallback } from 'react'
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom'
import API from './api'
import Register from './pages/Register'
import Login from './pages/Login'
import VideoDetail from './pages/VideoDetail'
import UploadVideo from './pages/UploadVideo';
import ScoutChat from './pages/ScoutChat';
import Footer from './components/Footer';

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
      {}
      <div className="min-h-screen bg-[#030712] text-white flex flex-col p-4 md:p-8">
        
        {}
        <div className="p-8 flex-grow">
          <header className="flex justify-between items-center pb-8 border-b border-gray-800 mb-10 max-w-7xl mx-auto gap-8">
            <Link to="/">
              <h1 className="text-4xl font-black text-[#34d399] tracking-tighter italic cursor-pointer shrink-0">
                ScoutVerse
              </h1>
            </Link>

            <div className="flex-grow max-w-xl relative">
              <input 
                type="text"
                placeholder="Search for a player or position..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-gray-900/40 border border-gray-800 p-3 pl-12 rounded-2xl text-white outline-none focus:border-[#34d399] transition-all text-sm"
              />
              <span className="absolute left-4 top-1/2 -translate-y-1/2 opacity-40">🔍</span>
            </div>

            <div className="flex gap-4 shrink-0">
              {isLoggedIn ? (
                <>
                  {userRole === 'scout' && (
                    <Link
                      to="/chat"
                      className="border border-[#34d399] text-[#34d399] px-5 py-2 rounded-full font-bold hover:bg-[#34d399] hover:text-black transition-all cursor-pointer"
                    >
                      Scout Chat
                    </Link>
                  )}
                  <span className="text-gray-400 self-center font-medium italic capitalize hidden md:block">
                    Welcome Back, {userRole}!
                  </span>
                  <button 
                    onClick={handleLogout}
                    className="bg-red-600 px-6 py-2 rounded-full font-bold hover:bg-red-700 transition-all cursor-pointer"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="bg-[#059669] px-6 py-2 rounded-full font-bold hover:bg-[#10b981] transition-all cursor-pointer">
                    Login
                  </Link>
                  <Link to="/register" className="text-gray-400 hover:text-white font-medium transition-all cursor-pointer self-center">
                    Register
                  </Link>
                </>
              )}
            </div>
          </header>

          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/upload" element={<UploadVideo />} />
            <Route path="/chat" element={<ScoutChat />} />

            <Route path="/" element={
              <main className="max-w-6xl mx-auto">
                <div className="flex justify-between items-end mb-10">
                  <div>
                    <h2 className="text-3xl font-bold tracking-tight text-gray-100">Video Feed</h2>
                    <p className="text-gray-500 mt-2 text-lg">Discover the future stars of football.</p>
                  </div>

                  {isLoggedIn && userRole === 'club' && (
                    <Link to="/upload">
                      <button className="bg-white text-black px-6 py-3 rounded-xl font-bold hover:bg-[#34d399] hover:text-white transition-all shadow-lg cursor-pointer">
                        Upload Video (+)
                      </button>
                    </Link>
                  )}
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
                    <div className="col-span-full border-2 border-dashed border-red-900/60 rounded-[2rem] flex flex-col items-center justify-center h-[350px] text-gray-500 bg-gray-900/10 gap-4">
                      <p className="text-xl font-bold text-gray-400">{loadError}</p>
                      <button
                        onClick={loadVideos}
                        className="bg-[#059669] text-white px-6 py-2 rounded-full font-bold hover:bg-[#10b981] transition-all cursor-pointer"
                      >
                        Try again
                      </button>
                    </div>
                  ) : filteredVideos.length > 0 ? (
                    filteredVideos.map((video) => (
                      <Link 
                        to={isLoggedIn ? `/video/${video._id}` : "/login"} 
                        key={video._id} 
                        className={`block group ${!isLoggedIn ? 'cursor-not-allowed' : ''}`}
                        onClick={(e) => {
                          if(!isLoggedIn) {
                            alert("Access Denied: Please login to watch player performances!");
                          }
                        }}
                      >
                        <div className={`bg-gray-900/40 border border-gray-800 rounded-2xl overflow-hidden p-1 h-full transition-all 
                          ${isLoggedIn ? 'hover:border-[#34d399]' : 'opacity-80'}`}>
                          
                          <div className="aspect-video bg-black rounded-xl relative mb-4 overflow-hidden">
                            {video.thumbnail ? (
                              <img 
                                src={video.thumbnail} 
                                alt={video.title || video.player} 
                                loading="lazy" 
                                className={`w-full h-full object-cover transition-transform duration-300 ${isLoggedIn ? 'group-hover:scale-105' : 'blur-md scale-110'}`} 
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
                            {video.title && (
                              <p className="text-gray-400 text-sm mb-1">{video.player}</p>
                            )}
                            <p className="text-gray-500 text-sm mb-4 line-clamp-1">
                              {isLoggedIn ? video.description : "Login to view scout notes and analysis..."}
                            </p>
                            
                            <div className="flex justify-between items-center border-t border-gray-800 pt-3">
                              <span className="text-[#34d399] text-xs font-bold uppercase tracking-wider">
                                {video.category}
                              </span>
                              <span className="text-gray-600 text-[10px]">
                                {new Date(video.uploadDate).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <div className="col-span-full border-2 border-dashed border-gray-800 rounded-[2rem] flex flex-col items-center justify-center h-[350px] text-gray-600 bg-gray-900/10">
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

        {}
        <Footer />
      </div>
    </Router>
  )
}

export default App;