import { useCallback, useEffect, useRef, useState } from "react";
import "./App.css";
import SplashScreen from "./SplashScreen";
import NavTabs, { type Tab } from "./NavTabs";
import logo from "./assets/logo.png";

type Track = {
  id: number;
  title: string;
  artist: string | null;
  durationSeconds: number | null;
  filePath: string | null;
};

const API = "http://localhost:8080/api/tracks";

function App() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [current, setCurrent] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState<Tab>("home");
  const [showSplash, setShowSplash] = useState(true);
  const hideSplash = useCallback(() => setShowSplash(false), []);
  const [searchTerm, setSearchTerm] = useState("");

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const loadTracks = () => {
    fetch(API)
      .then((res) => res.json())
      .then((data) => setTracks(data));
  };

  useEffect(() => {
    loadTracks();
  }, []);

  // Funcții de control media
  const playNext = () => {
    if (!current) return;
    const currentIndex = tracks.findIndex((t) => t.id === current.id);
    if (currentIndex !== -1 && currentIndex < tracks.length - 1) {
      setCurrent(tracks[currentIndex + 1]);
    }
  };

  const playPrevious = () => {
    if (!current) return;
    const currentIndex = tracks.findIndex((t) => t.id === current.id);
    if (currentIndex > 0) {
      setCurrent(tracks[currentIndex - 1]);
    }
  };

  const togglePlayPause = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      setMessage("Titlul este obligatoriu.");
      return;
    }
    if (!file) {
      setMessage("Alege un fișier MP3.");
      return;
    }
    setMessage("Se încarcă...");

    const createRes = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, artist }),
    });

    if (!createRes.ok) {
      setMessage("Eroare la crearea piesei.");
      return;
    }

    const created: Track = await createRes.json();
    const formData = new FormData();
    formData.append("file", file);

    const uploadRes = await fetch(`${API}/${created.id}/upload`, {
      method: "POST",
      body: formData,
    });

    if (!uploadRes.ok) {
      setMessage("Piesa a fost creată, dar upload-ul a eșuat.");
      return;
    }

    setMessage("Piesă adăugată cu succes!");
    setTitle("");
    setArtist("");
    setFile(null);
    setTab("home");
    loadTracks();
  };

  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm("Ești sigur că vrei să ștergi această piesă?")) return;

    const res = await fetch(`${API}/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setMessage("Eroare la ștergerea piesei.");
      return;
    }

    if (current?.id === id) {
      setCurrent(null);
      setIsPlaying(false);
    }

    setMessage("Piesă ștersă!");
    loadTracks();
  };

  const filteredTracks = tracks.filter(
    (t) =>
      t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.artist && t.artist.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const visibleTracks = tab === "search" ? filteredTracks : tracks;

  const formatTime = (timeInSeconds: number) => {
    if (isNaN(timeInSeconds)) return "0:00";
    const minutes = Math.floor(timeInSeconds / 60);
    const seconds = Math.floor(timeInSeconds % 60);
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  };

  return (
    <div className="spotify-app">
      {showSplash && <SplashScreen onDone={hideSplash} />}

      {/* Header */}
      <header className="spotify-header">
        <div className="spotify-logo">
          <img src={logo} alt="Music App" className="spotify-logo-img" />
          <h1>Music App</h1>
        </div>
      </header>

      <NavTabs active={tab} onChange={setTab} />

      <div className="spotify-content">
        {tab === "add" && (
          <div className="spotify-form-card">
            <h2 style={{ fontSize: "20px", marginBottom: "16px" }}>Încărcare Piesă Nouă</h2>
            <input
              placeholder="Titlul piesei..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="spotify-input"
            />
            <input
              placeholder="Numele artistului..."
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              className="spotify-input"
            />
            <input
              type="file"
              accept=".mp3,audio/mpeg"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              style={{ marginBottom: "16px", color: "var(--text)" }}
            />
            <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
              <button onClick={handleSubmit} className="spotify-btn-primary">
                Încarcă în Librărie
              </button>
              {message && <span style={{ fontSize: "14px", color: "var(--text)" }}>{message}</span>}
            </div>
          </div>
        )}

        {tab !== "add" && (
          <>
            <h2 style={{ fontSize: "20px", marginBottom: "16px" }}>
              {tab === "search" ? "Caută" : "Piesele Tale"}
            </h2>

            {tab === "search" && (
              <input
                placeholder="🔍 Caută o piesă sau un artist..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="spotify-input"
                style={{ marginBottom: "20px" }}
              />
            )}

            {visibleTracks.length === 0 ? (
              <p style={{ color: "var(--text)" }}>Nu am găsit nicio piesă.</p>
            ) : (
              <div className="spotify-tracks-list">
                {visibleTracks.map((t, index) => {
                  const isSelected = current?.id === t.id;
                  return (
                    <div
                      key={t.id}
                      onClick={() => {
                        if (t.filePath) {
                          setCurrent(t);
                          setIsPlaying(true);
                        }
                      }}
                      className={`spotify-track-item ${isSelected ? "selected" : ""}`}
                      style={{ opacity: t.filePath ? 1 : 0.5, cursor: t.filePath ? "pointer" : "not-allowed" }}
                    >
                      <div className="spotify-track-info">
                        <span className="spotify-track-index">{isSelected && isPlaying ? "▶" : index + 1}</span>
                        <div>
                          <div className="spotify-track-name">{t.title}</div>
                          <div className="spotify-track-artist">{t.artist ?? "Artist Necunoscut"}</div>
                        </div>
                      </div>

                      <button
                        onClick={(e) => handleDelete(t.id, e)}
                        title="Șterge piesa"
                        className="spotify-delete-btn"
                      >
                        🗑
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Player Fix Jos cu Controale Simetrice */}
      {current && (
        <div className="spotify-bottom-player">
          {/* Stânga: Detalii Piesă */}
          <div className="player-left-info">
            <div className="player-cover">🎵</div>
            <div style={{ overflow: "hidden" }}>
              <div style={{ fontWeight: "600", fontSize: "14px", color: "var(--text-h)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {current.title}
              </div>
              <div style={{ fontSize: "12px", color: "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {current.artist ?? "Artist Necunoscut"}
              </div>
            </div>
          </div>

          {/* Centru: Butoane sus, Bara de progres lungă dedesubt */}
          <div className="player-center-controls">
            <div className="player-buttons">
              <button onClick={playPrevious} className="control-btn" title="Piesa anterioară">
                ⏮
              </button>
              <button onClick={togglePlayPause} className="play-pause-btn" title={isPlaying ? "Pauză" : "Play"}>
                {isPlaying ? "❚❚" : "▶"}
              </button>
              <button onClick={playNext} className="control-btn" title="Piesa următoare">
                ⏭
              </button>
            </div>

            <div className="player-progress-container">
              <span>{formatTime(currentTime)}</span>
              <div
                className="progress-bar"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const clickX = e.clientX - rect.left;
                  const width = rect.width;
                  if (audioRef.current && duration) {
                    audioRef.current.currentTime = (clickX / width) * duration;
                  }
                }}
              >
                <div
                  className="progress-filled"
                  style={{ width: `${(currentTime / (duration || 1)) * 100}%` }}
                />
              </div>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Dreapta: Bloc gol pentru simetrie */}
          <div></div>

          {/* Elementul audio ascuns */}
          <audio
            ref={audioRef}
            autoPlay
            src={`${API}/${current.id}/stream`}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onTimeUpdate={() => {
              if (audioRef.current) {
                setCurrentTime(audioRef.current.currentTime);
                setDuration(audioRef.current.duration);
              }
            }}
            onEnded={playNext}
            style={{ display: "none" }}
          />
        </div>
      )}
    </div>
  );
}

export default App;