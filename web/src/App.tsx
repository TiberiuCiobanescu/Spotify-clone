import { useCallback, useEffect, useState } from "react";
import "./App.css";
import SplashScreen from "./SplashScreen";
import NavTabs, { type Tab } from "./NavTabs";
import logo from "./assets/logo.png";
import type { Track } from "./types";
import { getTracks, deleteTrack } from "./api";
import TrackList from "./components/TrackList";
import Player, { type RepeatMode } from "./components/Player";
import AddTrackForm from "./components/AddTrackForm";

function App() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [current, setCurrent] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [tab, setTab] = useState<Tab>("home");
  const [searchTerm, setSearchTerm] = useState("");
  const [showSplash, setShowSplash] = useState(true);
  const hideSplash = useCallback(() => setShowSplash(false), []);

  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>("off");
  const [replayTick, setReplayTick] = useState(0);

  const loadTracks = () => {
    getTracks()
      .then(setTracks)
      .catch(() => alert("Nu mă pot conecta la server. Rulează backend-ul?"));
  };

  useEffect(() => {
    loadTracks();
  }, []);

  // Lista afișată (și cea pe care merg anterior/următor)
  const term = searchTerm.toLowerCase();
  const visibleTracks =
    tab === "search"
      ? tracks.filter(
          (t) =>
            t.title.toLowerCase().includes(term) ||
            (t.artist && t.artist.toLowerCase().includes(term))
        )
      : tracks;

  // Doar piesele care au fișier audio pot fi redate
  const playable = visibleTracks.filter((t) => t.filePath);

  // Trece la o piesă; dacă e aceeași, o repornește de la început
  const jumpTo = (target: Track) => {
    if (current && target.id === current.id) setReplayTick((n) => n + 1);
    else setCurrent(target);
  };

  const goNext = () => {
    if (!current || playable.length === 0) return;

    if (shuffle) {
      const others = playable.filter((t) => t.id !== current.id);
      if (others.length === 0) {
        if (repeat !== "off") jumpTo(current);
        return;
      }
      jumpTo(others[Math.floor(Math.random() * others.length)]);
      return;
    }

    const i = playable.findIndex((t) => t.id === current.id);
    if (i + 1 < playable.length) jumpTo(playable[i + 1]);
    else if (repeat === "all") jumpTo(playable[0]);
    // altfel: s-a terminat lista, ne oprim
  };

  const goPrev = () => {
    if (!current || playable.length === 0) return;
    const i = playable.findIndex((t) => t.id === current.id);
    if (i > 0) jumpTo(playable[i - 1]);
    else if (repeat === "all") jumpTo(playable[playable.length - 1]);
    else setReplayTick((n) => n + 1);
  };

  const cycleRepeat = () =>
    setRepeat((r) => (r === "off" ? "all" : r === "all" ? "one" : "off"));

  const handleDelete = async (id: number) => {
    if (!window.confirm("Ești sigur că vrei să ștergi această piesă?")) return;
    if (!(await deleteTrack(id))) {
      alert("Eroare la ștergerea piesei.");
      return;
    }
    if (current?.id === id) {
      setCurrent(null);
      setIsPlaying(false);
    }
    loadTracks();
  };

  return (
    <div className="spotify-app">
      {showSplash && <SplashScreen onDone={hideSplash} />}

      <header className="spotify-header">
        <div className="spotify-logo">
          <img src={logo} alt="Music App" className="spotify-logo-img" />
          <h1>Music App</h1>
        </div>
      </header>

      <NavTabs active={tab} onChange={setTab} />

      <div className="spotify-content">
        {tab === "add" ? (
          <AddTrackForm
            onAdded={() => {
              setTab("home");
              loadTracks();
            }}
          />
        ) : (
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

            <TrackList
              tracks={visibleTracks}
              currentId={current?.id ?? null}
              isPlaying={isPlaying}
              onSelect={jumpTo}
              onDelete={handleDelete}
            />
          </>
        )}
      </div>

      {current && (
        <Player
          track={current}
          shuffle={shuffle}
          repeat={repeat}
          replayTick={replayTick}
          onToggleShuffle={() => setShuffle((s) => !s)}
          onCycleRepeat={cycleRepeat}
          onPlayingChange={setIsPlaying}
          onPrev={goPrev}
          onNext={goNext}
        />
      )}
    </div>
  );
}

export default App;