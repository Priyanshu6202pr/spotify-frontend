import React, { useState, useEffect, useRef } from "react";

const USER_SERVICE = "http://localhost:3000/api/v1";
const SONG_SERVICE = "http://localhost:5001/api/v1";
const ADMIN_SERVICE = "http://localhost:4000/api/v1";

export default function App() {
  // Authentication & User States
  const [token, setToken] = useState(localStorage.getItem("spotify_token") || "");
  const [user, setUser] = useState(null);
  const [authError, setAuthError] = useState("");
  
  // Navigation & UI States
  const [currentView, setCurrentView] = useState("home"); // home | search | library | admin | album | login | register
  const [selectedAlbumId, setSelectedAlbumId] = useState(null);
  const [selectedAlbumData, setSelectedAlbumData] = useState(null);
  const [selectedAlbumSongs, setSelectedAlbumSongs] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");

  // Data States
  const [songs, setSongs] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [adminTab, setAdminTab] = useState("albums"); // albums | songs
  const [showAddAlbumModal, setShowAddAlbumModal] = useState(false);
  const [showAddSongModal, setShowAddSongModal] = useState(false);

  // Audio Player States
  const [playingSong, setPlayingSong] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [activeQueue, setActiveQueue] = useState([]);

  // Form Inputs
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  
  const [registerName, setRegisterName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [registerRole, setRegisterRole] = useState("user");

  const [newAlbumTitle, setNewAlbumTitle] = useState("");
  const [newAlbumDesc, setNewAlbumDesc] = useState("");
  const [newAlbumThumbnail, setNewAlbumThumbnail] = useState(null);

  const [newSongTitle, setNewSongTitle] = useState("");
  const [newSongDesc, setNewSongDesc] = useState("");
  const [newSongAlbumId, setNewSongAlbumId] = useState("");
  const [newSongAudio, setNewSongAudio] = useState(null);
  const [newSongThumbnail, setNewSongThumbnail] = useState(null);

  // Audio Ref
  const audioRef = useRef(null);

  // Fetch current profile on mount if token exists
  useEffect(() => {
    if (token) {
      fetchProfile();
    }
  }, [token]);

  // Load all songs and albums on mount
  useEffect(() => {
    fetchSongs();
    fetchAlbums();
  }, []);

  // Update audio source when playingSong changes
  useEffect(() => {
    if (audioRef.current) {
      if (playingSong) {
        audioRef.current.src = playingSong.audio;
        audioRef.current.load();
        if (isPlaying) {
          audioRef.current.play().catch(e => console.log("Audio play interrupted:", e));
        }
      } else {
        audioRef.current.pause();
        setIsPlaying(false);
      }
    }
  }, [playingSong]);

  // Sync isPlaying with native HTML5 audio play/pause
  useEffect(() => {
    if (audioRef.current && playingSong) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.log("Audio play interrupted:", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying]);

  // Sync native volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  // Data fetching functions
  const fetchProfile = async () => {
    try {
      const res = await fetch(`${USER_SERVICE}/users/profile`, {
        headers: { token },
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data);
      } else {
        // Token expired or invalid
        handleLogout();
      }
    } catch (err) {
      console.error("Profile fetch error:", err);
    }
  };

  const fetchSongs = async () => {
    try {
      const res = await fetch(`${SONG_SERVICE}/songs/all`);
      if (res.ok) {
        const data = await res.json();
        setSongs(data.songs || []);
      }
    } catch (err) {
      console.error("Songs fetch error:", err);
    }
  };

  const fetchAlbums = async () => {
    try {
      const res = await fetch(`${SONG_SERVICE}/albums/all`);
      if (res.ok) {
        const data = await res.json();
        setAlbums(Array.isArray(data) ? data : data.albums || data.album || []);
      }
    } catch (err) {
      console.error("Albums fetch error:", err);
    }
  };

  const fetchAlbumDetails = async (albumId) => {
    try {
      const res = await fetch(`${SONG_SERVICE}/album/${albumId}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedAlbumData(data.album);
        setSelectedAlbumSongs(data.songs || []);
        setCurrentView("album");
      }
    } catch (err) {
      console.error("Album details fetch error:", err);
    }
  };

  // Auth Action Handlers
  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError("");
    try {
      const res = await fetch(`${USER_SERVICE}/users/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("spotify_token", data.token);
        setToken(data.token);
        setUser(data.user);
        setCurrentView("home");
        // Clear forms
        setLoginEmail("");
        setLoginPassword("");
      } else {
        setAuthError(data.message || "Login failed");
      }
    } catch (err) {
      setAuthError("Failed to connect to authentication server.");
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setAuthError("");
    try {
      const res = await fetch(`${USER_SERVICE}/users/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: registerName,
          email: registerEmail,
          password: registerPassword,
          role: registerRole
        }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("spotify_token", data.token);
        setToken(data.token);
        setUser(data.user);
        setCurrentView("home");
        // Clear forms
        setRegisterName("");
        setRegisterEmail("");
        setRegisterPassword("");
        setRegisterRole("user");
      } else {
        setAuthError(data.message || "Registration failed");
      }
    } catch (err) {
      setAuthError("Failed to connect to authentication server.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("spotify_token");
    setToken("");
    setUser(null);
    setCurrentView("home");
    setPlayingSong(null);
    setIsPlaying(false);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
    }
  };

  // Playlist Like/Unlike Actions
  const toggleLikeSong = async (songId, e) => {
    if (e) e.stopPropagation();
    if (!token || !user) {
      setCurrentView("login");
      return;
    }

    const isLiked = user.playlist.includes(Number(songId));
    const endpoint = isLiked ? "remove" : "add";

    try {
      const res = await fetch(`${USER_SERVICE}/users/playlist/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          token: token,
        },
        body: JSON.stringify({ songId }),
      });
      if (res.ok) {
        const data = await res.json();
        setUser({
          ...user,
          playlist: data.playlist,
        });
      }
    } catch (err) {
      console.error("Playlist toggling failed:", err);
    }
  };

  // Audio Playback Controls
  const playSong = (song, queue = []) => {
    if (!token || !user) {
      setCurrentView("login");
      return;
    }
    setPlayingSong(song);
    setIsPlaying(true);
    if (queue && queue.length > 0) {
      setActiveQueue(queue);
    } else {
      setActiveQueue([song]);
    }
  };

  const handlePrevSong = () => {
    if (!playingSong || activeQueue.length <= 1) return;
    const currentIndex = activeQueue.findIndex(s => s.id === playingSong.id);
    if (currentIndex > 0) {
      setPlayingSong(activeQueue[currentIndex - 1]);
    } else {
      setPlayingSong(activeQueue[activeQueue.length - 1]); // Loop back to end
    }
  };

  const handleNextSong = () => {
    if (!playingSong || activeQueue.length <= 1) return;
    const currentIndex = activeQueue.findIndex(s => s.id === playingSong.id);
    if (currentIndex < activeQueue.length - 1) {
      setPlayingSong(activeQueue[currentIndex + 1]);
    } else {
      setPlayingSong(activeQueue[0]); // Loop back to start
    }
  };

  const formatTime = (secs) => {
    if (isNaN(secs)) return "0:00";
    const minutes = Math.floor(secs / 60);
    const seconds = Math.floor(secs % 60);
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  };

  // Admin Actions
  const handleCreateAlbum = async (e) => {
    e.preventDefault();
    if (!newAlbumTitle || !newAlbumDesc || !newAlbumThumbnail) return;

    const formData = new FormData();
    formData.append("title", newAlbumTitle);
    formData.append("description", newAlbumDesc);
    formData.append("thumbnail", newAlbumThumbnail);

    try {
      const res = await fetch(`${ADMIN_SERVICE}/album/new`, {
        method: "POST",
        headers: { token },
        body: formData,
      });
      if (res.ok) {
        setShowAddAlbumModal(false);
        setNewAlbumTitle("");
        setNewAlbumDesc("");
        setNewAlbumThumbnail(null);
        fetchAlbums();
      } else {
        const errData = await res.json();
        alert("Album creation failed: " + errData.message);
      }
    } catch (err) {
      console.error("Error creating album:", err);
    }
  };

  const handleCreateSong = async (e) => {
    e.preventDefault();
    if (!newSongTitle || !newSongDesc || !newSongAlbumId || !newSongAudio) return;

    const formData = new FormData();
    formData.append("title", newSongTitle);
    formData.append("description", newSongDesc);
    formData.append("album_id", newSongAlbumId);
    formData.append("audio", newSongAudio);

    try {
      // 1. Create the song with the audio file
      const res = await fetch(`${ADMIN_SERVICE}/song/new`, {
        method: "POST",
        headers: { token },
        body: formData,
      });
      
      if (res.ok) {
        const data = await res.json();
        
        // 2. If song created and thumbnail exists, upload the thumbnail
        if (newSongThumbnail && data.song && data.song.id) {
          const thumbFormData = new FormData();
          thumbFormData.append("thumbnail", newSongThumbnail);
          
          await fetch(`${ADMIN_SERVICE}/song/${data.song.id}`, {
            method: "POST",
            headers: { token },
            body: thumbFormData,
          });
        }
        
        setShowAddSongModal(false);
        setNewSongTitle("");
        setNewSongDesc("");
        setNewSongAlbumId("");
        setNewSongAudio(null);
        setNewSongThumbnail(null);
        fetchSongs();
      } else {
        const errData = await res.json();
        alert("Song creation failed: " + errData.message);
      }
    } catch (err) {
      console.error("Error creating song:", err);
    }
  };

  const handleDeleteAlbum = async (albumId) => {
    if (!confirm("Are you sure you want to delete this album and all its songs?")) return;
    try {
      const res = await fetch(`${ADMIN_SERVICE}/album/${albumId}`, {
        method: "DELETE",
        headers: { token },
      });
      if (res.ok) {
        fetchAlbums();
        fetchSongs();
      }
    } catch (err) {
      console.error("Error deleting album:", err);
    }
  };

  const handleDeleteSong = async (songId) => {
    if (!confirm("Are you sure you want to delete this song?")) return;
    try {
      const res = await fetch(`${ADMIN_SERVICE}/song/${songId}`, {
        method: "DELETE",
        headers: { token },
      });
      if (res.ok) {
        fetchSongs();
      }
    } catch (err) {
      console.error("Error deleting song:", err);
    }
  };

  // Searching logic
  const filteredSongs = songs.filter(song => {
    const q = searchQuery.toLowerCase();
    const albumName = albums.find(a => a.id === song.album_id)?.title || "";
    return (
      song.title.toLowerCase().includes(q) ||
      song.description.toLowerCase().includes(q) ||
      albumName.toLowerCase().includes(q)
    );
  });

  const progressPercent = duration ? (currentTime / duration) * 100 : 0;
  const volumePercent = volume * 100;
  const currentQueueIndex = playingSong ? activeQueue.findIndex(s => s.id === playingSong.id) : -1;
  const remainingSongsCount = currentQueueIndex !== -1 ? activeQueue.length - 1 - currentQueueIndex : 0;

  return (
    <div className="app-container">
      {/* Hidden Native Audio Element */}
      <audio
        ref={audioRef}
        onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime || 0)}
        onDurationChange={() => setDuration(audioRef.current?.duration || 0)}
        onEnded={handleNextSong}
      />

      <div className="main-layout">
        {/* Sidebar */}
        <aside className="sidebar">
          <div className="sidebar-logo">
            <svg viewBox="0 0 24 24" width="32" height="32" className="logo-icon" fill="currentColor">
              <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm4.586 14.424c-.18.295-.565.387-.86.207-2.377-1.454-5.37-1.783-8.894-.982-.336.076-.67-.135-.746-.47-.077-.337.135-.67.472-.747 3.854-.88 7.15-.505 9.82 1.13.297.18.388.563.208.862zm1.223-2.724c-.226.367-.707.487-1.074.26-2.72-1.672-6.87-2.157-10.082-1.182-.413.125-.85-.107-.975-.52-.125-.413.107-.85.52-.975 3.678-1.117 8.243-.574 11.35 1.34.367.227.488.708.26 1.076zm.105-2.81c-3.26-1.937-8.633-2.116-11.758-1.167-.5.152-1.023-.13-1.175-.63-.152-.5.13-1.02.63-1.175 3.614-1.098 9.537-.892 13.29 1.336.45.268.6.845.33 1.3-.268.452-.843.602-1.298.337z"/>
            </svg>
            <span>Spotify</span>
          </div>

          <nav className="sidebar-nav">
            <div
              className={`nav-link ${currentView === "home" ? "active" : ""}`}
              onClick={() => setCurrentView("home")}
            >
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M10.828 2.828a2 2 0 0 1 2.828 0l7.5 7.5a2 2 0 0 1 .586 1.414V20a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2v-4H9v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8.258a2 2 0 0 1 .586-1.414l7.5-7.5z"/>
              </svg>
              Home
            </div>
            
            <div
              className={`nav-link ${currentView === "search" ? "active" : ""}`}
              onClick={() => setCurrentView("search")}
            >
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M10.25 3.75a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zm-8.5 6.5a8.5 8.5 0 1 1 15.3 5.1l4.95 4.95a1 1 0 0 1-1.414 1.414l-4.95-4.95a8.5 8.5 0 0 1-13.886-6.516z"/>
              </svg>
              Search
            </div>
          </nav>

          <div className="sidebar-library">
            <div
              className={`nav-link ${currentView === "library" ? "active" : ""}`}
              onClick={() => {
                if (!token) setCurrentView("login");
                else setCurrentView("library");
              }}
            >
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
              </svg>
              Liked Songs
            </div>

            {user && user.role === "admin" && (
              <div
                className={`nav-link ${currentView === "admin" ? "active" : ""}`}
                onClick={() => setCurrentView("admin")}
              >
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/>
                </svg>
                Admin Panel
              </div>
            )}
          </div>
        </aside>

        {/* Main Section */}
        <main className="main-view">
          {/* Header Row */}
          <header className="header-nav">
            <div>
              {currentView === "search" && (
                <div className="search-bar-container">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                  </svg>
                  <input
                    type="text"
                    placeholder="What do you want to play?"
                    className="search-input"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              )}
            </div>

            <div className="user-controls">
              {user ? (
                <>
                  <span className="role-badge">{user.role}</span>
                  <span style={{ fontSize: "14px", fontWeight: "700" }}>{user.name}</span>
                  <button className="btn-logout" onClick={handleLogout}>Log Out</button>
                </>
              ) : (
                <>
                  <button className="btn-login" onClick={() => setCurrentView("login")}>Sign up</button>
                  <button className="btn-signup" onClick={() => setCurrentView("login")}>Log in</button>
                </>
              )}
            </div>
          </header>

          {/* View Content Routing */}
          <div className="view-content">
            
            {/* HOME VIEW */}
            {currentView === "home" && (
              <div>
                <h1 className="section-title">Good evening</h1>
                
                <h2 style={{ fontSize: "20px", marginBottom: "16px" }}>Albums</h2>
                <div className="cards-grid">
                  {albums.length > 0 ? (
                    albums.map((album) => (
                      <div
                        key={album.id}
                        className="album-card"
                        onClick={() => fetchAlbumDetails(album.id)}
                      >
                        <div className="card-img-container">
                          <img
                            src={album.thumbnail || "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=300"}
                            alt={album.title}
                            className="card-img"
                          />
                          <button
                            className="play-hover-btn"
                            onClick={async (e) => {
                              e.stopPropagation();
                              // Get album songs and play
                              try {
                                const res = await fetch(`${SONG_SERVICE}/album/${album.id}`);
                                if (res.ok) {
                                  const albumData = await res.json();
                                  if (albumData.songs && albumData.songs.length > 0) {
                                    playSong(albumData.songs[0], albumData.songs);
                                  }
                                }
                              } catch (err) {
                                console.error(err);
                              }
                            }}
                          >
                            <svg viewBox="0 0 24 24">
                              <path d="M8 5v14l11-7z"/>
                            </svg>
                          </button>
                        </div>
                        <div className="card-title">{album.title}</div>
                        <div className="card-desc">{album.description}</div>
                      </div>
                    ))
                  ) : (
                    <div className="card-desc">No albums available. Try creating one as Admin!</div>
                  )}
                </div>

                <h2 style={{ fontSize: "20px", marginBottom: "16px" }}>Featured Songs</h2>
                <div className="songs-list-container">
                  {songs.slice(0, 10).map((song, idx) => {
                    const isLiked = user && user.playlist.includes(song.id);
                    return (
                      <div key={song.id} className="song-row" onClick={() => playSong(song, songs)}>
                        <div className="song-index">
                          <span className="song-index-num">{idx + 1}</span>
                          <svg className="song-row-play" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                            <path d="M8 5v14l11-7z"/>
                          </svg>
                        </div>
                        <div className="song-meta">
                          <img
                            src={song.thumbnail || "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=300"}
                            className="song-row-img"
                            alt={song.title}
                          />
                          <div className="song-details">
                            <div className="song-row-title">{song.title}</div>
                            <div className="song-row-desc">{song.description}</div>
                          </div>
                        </div>
                        <div className="song-album-name">
                          {albums.find(a => a.id === song.album_id)?.title || "Single"}
                        </div>
                        <div className="song-row-actions">
                          <button
                            className={`like-btn ${isLiked ? "liked" : ""}`}
                            onClick={(e) => toggleLikeSong(song.id, e)}
                          >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill={isLiked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
                              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                            </svg>
                          </button>
                          <span className="song-duration">3:14</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ALBUM VIEW */}
            {currentView === "album" && selectedAlbumData && (
              <div>
                <div className="album-banner">
                  <img
                    src={selectedAlbumData.thumbnail || "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=300"}
                    alt={selectedAlbumData.title}
                    className="album-banner-img"
                  />
                  <div className="album-banner-info">
                    <span className="album-type">ALBUM</span>
                    <h1 className="album-title-lg">{selectedAlbumData.title}</h1>
                    <p className="album-banner-desc">{selectedAlbumData.description}</p>
                  </div>
                </div>

                <div className="album-actions-strip">
                  {selectedAlbumSongs.length > 0 && (
                    <button
                      className="play-main-btn"
                      onClick={() => playSong(selectedAlbumSongs[0], selectedAlbumSongs)}
                    >
                      <svg viewBox="0 0 24 24">
                        <path d="M8 5v14l11-7z"/>
                      </svg>
                    </button>
                  )}
                </div>

                <div className="songs-list-container">
                  {selectedAlbumSongs.map((song, idx) => {
                    const isLiked = user && user.playlist.includes(song.id);
                    return (
                      <div key={song.id} className="song-row" onClick={() => playSong(song, selectedAlbumSongs)}>
                        <div className="song-index">
                          <span className="song-index-num">{idx + 1}</span>
                          <svg className="song-row-play" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                            <path d="M8 5v14l11-7z"/>
                          </svg>
                        </div>
                        <div className="song-meta">
                          <div className="song-details" style={{ marginLeft: 0 }}>
                            <div className="song-row-title">{song.title}</div>
                            <div className="song-row-desc">{song.description}</div>
                          </div>
                        </div>
                        <div className="song-row-actions">
                          <button
                            className={`like-btn ${isLiked ? "liked" : ""}`}
                            onClick={(e) => toggleLikeSong(song.id, e)}
                          >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill={isLiked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
                              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                            </svg>
                          </button>
                          <span className="song-duration">3:14</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SEARCH VIEW */}
            {currentView === "search" && (
              <div>
                <h1 className="section-title">Search Results</h1>
                
                {searchQuery ? (
                  <div className="songs-list-container">
                    {filteredSongs.length > 0 ? (
                      filteredSongs.map((song, idx) => {
                        const isLiked = user && user.playlist.includes(song.id);
                        return (
                          <div key={song.id} className="song-row" onClick={() => playSong(song, filteredSongs)}>
                            <div className="song-index">
                              <span className="song-index-num">{idx + 1}</span>
                              <svg className="song-row-play" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                <path d="M8 5v14l11-7z"/>
                              </svg>
                            </div>
                            <div className="song-meta">
                              <img
                                src={song.thumbnail || "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=300"}
                                className="song-row-img"
                                alt={song.title}
                              />
                              <div className="song-details">
                                <div className="song-row-title">{song.title}</div>
                                <div className="song-row-desc">{song.description}</div>
                              </div>
                            </div>
                            <div className="song-album-name">
                              {albums.find(a => a.id === song.album_id)?.title || "Single"}
                            </div>
                            <div className="song-row-actions">
                              <button
                                className={`like-btn ${isLiked ? "liked" : ""}`}
                                onClick={(e) => toggleLikeSong(song.id, e)}
                              >
                                <svg width="18" height="18" viewBox="0 0 24 24" fill={isLiked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
                                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                                </svg>
                              </button>
                              <span className="song-duration">3:14</span>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="empty-state">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="11" cy="11" r="8"></circle>
                          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                        </svg>
                        <div className="empty-state-title">No results found for "{searchQuery}"</div>
                        <p>Please check your spelling or search for another keyword.</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="empty-state">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="11" cy="11" r="8"></circle>
                      <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                    </svg>
                    <div className="empty-state-title">Search for your favorite songs</div>
                    <p>Enter keywords in the search bar above to query by song title, album, or description.</p>
                  </div>
                )}
              </div>
            )}

            {/* LIBRARY (LIKED SONGS) VIEW */}
            {currentView === "library" && user && (
              <div>
                <div className="album-banner" style={{ background: "linear-gradient(to bottom, #5038a0 0%, var(--bg-black) 100%)" }}>
                  <div className="album-banner-img" style={{ display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg, #450ffd 0%, #adc9ff 100%)" }}>
                    <svg viewBox="0 0 24 24" fill="currentColor" width="80" height="80">
                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                    </svg>
                  </div>
                  <div className="album-banner-info">
                    <span className="album-type">PLAYLIST</span>
                    <h1 className="album-title-lg">Liked Songs</h1>
                    <p className="album-banner-desc">{user.name} &bull; {user.playlist.length} songs</p>
                  </div>
                </div>

                <div className="album-actions-strip">
                  {songs.filter(s => user.playlist.includes(s.id)).length > 0 && (
                    <button
                      className="play-main-btn"
                      onClick={() => {
                        const likedSongsList = songs.filter(s => user.playlist.includes(s.id));
                        playSong(likedSongsList[0], likedSongsList);
                      }}
                    >
                      <svg viewBox="0 0 24 24">
                        <path d="M8 5v14l11-7z"/>
                      </svg>
                    </button>
                  )}
                </div>

                <div className="songs-list-container">
                  {songs.filter(s => user.playlist.includes(s.id)).length > 0 ? (
                    songs.filter(s => user.playlist.includes(s.id)).map((song, idx) => {
                      return (
                        <div
                          key={song.id}
                          className="song-row"
                          onClick={() => playSong(song, songs.filter(s => user.playlist.includes(s.id)))}
                        >
                          <div className="song-index">
                            <span className="song-index-num">{idx + 1}</span>
                            <svg className="song-row-play" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                              <path d="M8 5v14l11-7z"/>
                            </svg>
                          </div>
                          <div className="song-meta">
                            <img
                              src={song.thumbnail || "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=300"}
                              className="song-row-img"
                              alt={song.title}
                            />
                            <div className="song-details">
                              <div className="song-row-title">{song.title}</div>
                              <div className="song-row-desc">{song.description}</div>
                            </div>
                          </div>
                          <div className="song-album-name">
                            {albums.find(a => a.id === song.album_id)?.title || "Single"}
                          </div>
                          <div className="song-row-actions">
                            <button
                              className="like-btn liked"
                              onClick={(e) => toggleLikeSong(song.id, e)}
                            >
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2">
                                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                              </svg>
                            </button>
                            <span className="song-duration">3:14</span>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="empty-state">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                      </svg>
                      <div className="empty-state-title">Songs you like will appear here</div>
                      <p>Hover over a song and click the heart icon to save it to your library.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* LOGIN & SIGNUP FORMS */}
            {(currentView === "login" || currentView === "register") && (
              <div className="auth-page">
                <div className="auth-card">
                  <div className="auth-header">
                    {currentView === "login" ? "Log in to Spotify" : "Sign up for Spotify"}
                  </div>

                  {authError && (
                    <div style={{ color: "#ef4444", fontSize: "14px", marginBottom: "20px", fontWeight: "600", width: "100%", textAlign: "center" }}>
                      {authError}
                    </div>
                  )}

                  {currentView === "login" ? (
                    <form className="auth-form" onSubmit={handleLogin}>
                      <div className="form-group">
                        <label className="form-label">Email Address</label>
                        <input
                          type="email"
                          placeholder="Email Address"
                          className="form-input"
                          required
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                        />
                      </div>
                      
                      <div className="form-group">
                        <label className="form-label">Password</label>
                        <input
                          type="password"
                          placeholder="Password"
                          className="form-input"
                          required
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                        />
                      </div>

                      <button type="submit" className="auth-btn">Log In</button>
                      
                      <p className="auth-switch-text">
                        Don't have an account?{" "}
                        <span className="auth-switch-link" onClick={() => setCurrentView("register")}>
                          Sign up for Spotify
                        </span>
                      </p>
                    </form>
                  ) : (
                    <form className="auth-form" onSubmit={handleRegister}>
                      <div className="form-group">
                        <label className="form-label">Name</label>
                        <input
                          type="text"
                          placeholder="What should we call you?"
                          className="form-input"
                          required
                          value={registerName}
                          onChange={(e) => setRegisterName(e.target.value)}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Email Address</label>
                        <input
                          type="email"
                          placeholder="Email Address"
                          className="form-input"
                          required
                          value={registerEmail}
                          onChange={(e) => setRegisterEmail(e.target.value)}
                        />
                      </div>
                      
                      <div className="form-group">
                        <label className="form-label">Password</label>
                        <input
                          type="password"
                          placeholder="Create a password"
                          className="form-input"
                          required
                          value={registerPassword}
                          onChange={(e) => setRegisterPassword(e.target.value)}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Account Role</label>
                        <select
                          className="form-select"
                          value={registerRole}
                          onChange={(e) => setRegisterRole(e.target.value)}
                        >
                          <option value="user">Standard User</option>
                          <option value="admin">Administrator (Admin Panel Access)</option>
                        </select>
                      </div>

                      <button type="submit" className="auth-btn">Sign Up</button>
                      
                      <p className="auth-switch-text">
                        Already have an account?{" "}
                        <span className="auth-switch-link" onClick={() => setCurrentView("login")}>
                          Log in here
                        </span>
                      </p>
                    </form>
                  )}
                </div>
              </div>
            )}

            {/* ADMIN PANEL */}
            {currentView === "admin" && user && user.role === "admin" && (
              <div>
                <h1 className="section-title">Admin Dashboard</h1>

                <div className="admin-tabs">
                  <button
                    className={`admin-tab-btn ${adminTab === "albums" ? "active" : ""}`}
                    onClick={() => setAdminTab("albums")}
                  >
                    Manage Albums
                  </button>
                  
                  <button
                    className={`admin-tab-btn ${adminTab === "songs" ? "active" : ""}`}
                    onClick={() => setAdminTab("songs")}
                  >
                    Manage Songs
                  </button>
                </div>

                {/* ALBUMS TAB */}
                {adminTab === "albums" && (
                  <div>
                    <div className="admin-actions-bar">
                      <p style={{ color: "var(--text-muted)" }}>{albums.length} albums configured</p>
                      <button className="btn-primary" onClick={() => setShowAddAlbumModal(true)}>
                        Create Album
                      </button>
                    </div>

                    <div className="songs-list-container">
                      {albums.map((album) => (
                        <div key={album.id} className="song-row" style={{ cursor: "default" }}>
                          <div className="song-meta">
                            <img
                              src={album.thumbnail || "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=300"}
                              className="song-row-img"
                              alt={album.title}
                            />
                            <div className="song-details">
                              <div className="song-row-title">{album.title}</div>
                              <div className="song-row-desc">{album.description}</div>
                            </div>
                          </div>
                          <div className="song-row-actions">
                            <button
                              className="btn-delete"
                              onClick={() => handleDeleteAlbum(album.id)}
                            >
                              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                              </svg>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* SONGS TAB */}
                {adminTab === "songs" && (
                  <div>
                    <div className="admin-actions-bar">
                      <p style={{ color: "var(--text-muted)" }}>{songs.length} songs configured</p>
                      <button className="btn-primary" onClick={() => setShowAddSongModal(true)}>
                        Upload Song
                      </button>
                    </div>

                    <div className="songs-list-container">
                      {songs.map((song) => (
                        <div key={song.id} className="song-row" style={{ cursor: "default" }}>
                          <div className="song-meta">
                            <img
                              src={song.thumbnail || "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=300"}
                              className="song-row-img"
                              alt={song.title}
                            />
                            <div className="song-details">
                              <div className="song-row-title">{song.title}</div>
                              <div className="song-row-desc">{song.description}</div>
                            </div>
                          </div>
                          <div className="song-album-name">
                            {albums.find(a => a.id === song.album_id)?.title || `Album ID: ${song.album_id}`}
                          </div>
                          <div className="song-row-actions">
                            <button
                              className="btn-delete"
                              onClick={() => handleDeleteSong(song.id)}
                            >
                              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                              </svg>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            {/* Copyright Footer */}
            {currentView !== "login" && currentView !== "register" && (
              <footer className="content-footer">
                <hr className="footer-divider" />
                <div className="footer-copyright-row">
                  <span className="copyright-text">© 2026 Byte Rush Prs. All rights reserved.</span>
                  <span className="credits-text">Created & Directed by Byte Rush Prs</span>
                </div>
              </footer>
            )}
          </div>
        </main>
      </div>

      {/* Footer Play Bar */}
      <footer 
        className="player-bar"
        style={!token ? { 
          background: "linear-gradient(90deg, #af2896 0%, #509bf5 100%)", 
          cursor: "pointer" 
        } : {}}
        onClick={() => { if (!token) setCurrentView("login"); }}
      >
        {!token ? (
          <div className="guest-footer-banner">
            <div className="guest-footer-content">
              <span className="guest-footer-title">Preview of Spotify</span>
              <span className="guest-footer-text">Sign up to play songs and albums. No credit card needed.</span>
            </div>
            <button 
              className="guest-signup-btn"
              onClick={(e) => { 
                e.stopPropagation(); 
                setCurrentView("register"); 
              }}
            >
              Sign up free
            </button>
          </div>
        ) : playingSong ? (
          <>
            <div className="player-song-info">
              <img
                src={playingSong.thumbnail || "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=300"}
                className="player-song-img"
                alt={playingSong.title}
              />
              <div className="player-song-details">
                <div className="player-song-title">{playingSong.title}</div>
                <div className="player-song-artist">{playingSong.description}</div>
              </div>
              
              <button
                className={`like-btn ${user && user.playlist.includes(playingSong.id) ? "liked" : ""}`}
                style={{ marginLeft: "12px" }}
                onClick={(e) => toggleLikeSong(playingSong.id, e)}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill={user && user.playlist.includes(playingSong.id) ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                </svg>
              </button>
            </div>

            <div className="player-controls-container">
              <div className="player-buttons">
                <button className="player-btn" onClick={handlePrevSong}>
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                    <path d="M6 6h2v12H6zm3.5 6L18 6v12z"/>
                  </svg>
                </button>
                
                <button
                  className="player-btn player-btn-main"
                  onClick={() => setIsPlaying(!isPlaying)}
                >
                  {isPlaying ? (
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                      <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" style={{ marginLeft: "2px" }}>
                      <path d="M8 5v14l11-7z"/>
                    </svg>
                  )}
                </button>

                <button className="player-btn" onClick={handleNextSong}>
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                    <path d="M6 18l8.5-6L6 6zm9-12h2v12h-2z"/>
                  </svg>
                </button>
              </div>

              <div className="progress-container">
                <span className="progress-time">{formatTime(currentTime)}</span>
                <input
                  type="range"
                  min="0"
                  max={duration || 0}
                  className="slider"
                  value={currentTime}
                  style={{
                    background: `linear-gradient(to right, #1db954 0%, #1ed760 ${progressPercent}%, #535353 ${progressPercent}%, #535353 100%)`
                  }}
                  onChange={(e) => {
                    const time = Number(e.target.value);
                    setCurrentTime(time);
                    if (audioRef.current) {
                      audioRef.current.currentTime = time;
                    }
                  }}
                />
                <span className="progress-time">
                  {duration ? `-${formatTime(duration - currentTime)}` : "0:00"}
                </span>
              </div>

              {remainingSongsCount > 0 && (
                <div style={{ fontSize: "11px", color: "#1db954", fontWeight: "600", marginTop: "-4px" }}>
                  {remainingSongsCount} {remainingSongsCount === 1 ? "song" : "songs"} remaining in queue
                </div>
              )}
            </div>

            <div className="player-volume-container">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" style={{ color: "#b3b3b3" }}>
                <path d="M18.5 12A4.5 4.5 0 0 0 16 8v8a4.5 4.5 0 0 0 2.5-4zm1.5 0c0-2.88-1.57-5.38-3.9-6.7l-.9 1.55c1.7 1 2.8 2.83 2.8 5.15s-1.1 4.15-2.8 5.15l.9 1.55c2.33-1.32 3.9-3.82 3.9-6.7zM3 9v6h4l5 5V4L7 9H3z"/>
              </svg>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                className="slider volume-slider"
                value={volume}
                style={{
                  background: `linear-gradient(to right, #00f2fe 0%, #4facfe ${volumePercent}%, #535353 ${volumePercent}%, #535353 100%)`
                }}
                onChange={(e) => setVolume(Number(e.target.value))}
              />
            </div>
          </>
        ) : (
          <div style={{ color: "#b3b3b3", fontSize: "14px", margin: "0 auto" }}>
            Select a song to start listening
          </div>
        )}
      </footer>

      {/* CREATE ALBUM MODAL */}
      {showAddAlbumModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>Create Album</h2>
              <button className="btn-close" onClick={() => setShowAddAlbumModal(false)}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            
            <form onSubmit={handleCreateAlbum} className="auth-form">
              <div className="form-group">
                <label className="form-label">Album Title</label>
                <input
                  type="text"
                  placeholder="Album Title"
                  className="form-input"
                  required
                  value={newAlbumTitle}
                  onChange={(e) => setNewAlbumTitle(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <input
                  type="text"
                  placeholder="Album Description"
                  className="form-input"
                  required
                  value={newAlbumDesc}
                  onChange={(e) => setNewAlbumDesc(e.target.value)}
                />
              </div>

              <div className="form-group file-input-wrapper">
                <label className="form-label">Thumbnail Image</label>
                <label className="file-input-btn">
                  {newAlbumThumbnail ? "Change Image" : "Choose Image File"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden-file-input"
                    required
                    onChange={(e) => setNewAlbumThumbnail(e.target.files[0])}
                  />
                </label>
                {newAlbumThumbnail && (
                  <span className="selected-file-name">{newAlbumThumbnail.name}</span>
                )}
              </div>

              <button type="submit" className="auth-btn">Create Album</button>
            </form>
          </div>
        </div>
      )}

      {/* UPLOAD SONG MODAL */}
      {showAddSongModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ width: "550px" }}>
            <div className="modal-header">
              <h2>Upload Song</h2>
              <button className="btn-close" onClick={() => setShowAddSongModal(false)}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            
            <form onSubmit={handleCreateSong} className="auth-form">
              <div className="form-group">
                <label className="form-label">Song Title</label>
                <input
                  type="text"
                  placeholder="Song Title"
                  className="form-input"
                  required
                  value={newSongTitle}
                  onChange={(e) => setNewSongTitle(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Artist Name / Description</label>
                <input
                  type="text"
                  placeholder="Song description or Artist name"
                  className="form-input"
                  required
                  value={newSongDesc}
                  onChange={(e) => setNewSongDesc(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Select Album</label>
                <select
                  className="form-select"
                  required
                  value={newSongAlbumId}
                  onChange={(e) => setNewSongAlbumId(e.target.value)}
                >
                  <option value="">-- Choose Album --</option>
                  {albums.map((album) => (
                    <option key={album.id} value={album.id}>
                      {album.title}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: "flex", gap: "16px" }}>
                <div className="form-group file-input-wrapper" style={{ flex: 1 }}>
                  <label className="form-label">Audio File</label>
                  <label className="file-input-btn">
                    {newSongAudio ? "Change Audio" : "Choose Audio"}
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden-file-input"
                      required
                      onChange={(e) => setNewSongAudio(e.target.files[0])}
                    />
                  </label>
                  {newSongAudio && (
                    <span className="selected-file-name">{newSongAudio.name}</span>
                  )}
                </div>

                <div className="form-group file-input-wrapper" style={{ flex: 1 }}>
                  <label className="form-label">Thumbnail Image (Optional)</label>
                  <label className="file-input-btn">
                    {newSongThumbnail ? "Change Image" : "Choose Image"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden-file-input"
                      onChange={(e) => setNewSongThumbnail(e.target.files[0])}
                    />
                  </label>
                  {newSongThumbnail && (
                    <span className="selected-file-name">{newSongThumbnail.name}</span>
                  )}
                </div>
              </div>

              <button type="submit" className="auth-btn">Upload Song</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
