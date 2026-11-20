import { useEffect, useRef, useState, type ReactNode } from "react";
import "./Player.css";
import type { Track } from "../types";
import { streamUrl } from "../api";
import Cover from "./Cover";

export type RepeatMode = "off" | "all" | "one";

type Props = {
  track: Track;
  shuffle: boolean;
  repeat: RepeatMode;
  replayTick: number;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onPlayingChange: (playing: boolean) => void;
  onPrev: () => void;
  onNext: () => void;
};

const formatTime = (seconds: number) => {
  if (isNaN(seconds)) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
};

// Iconițe SVG mici (stil linie), colorate cu culoarea textului
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

const ShuffleIcon = () => (
  <Icon>
    <polyline points="16 3 21 3 21 8" />
    <line x1="4" y1="20" x2="21" y2="3" />
    <polyline points="21 16 21 21 16 21" />
    <line x1="15" y1="15" x2="21" y2="21" />
    <line x1="4" y1="4" x2="9" y2="9" />
  </Icon>
);
const RepeatIcon = () => (
  <Icon>
    <polyline points="17 1 21 5 17 9" />
    <path d="M3 11V9a4 4 0 0 1 4-4h14" />
    <polyline points="7 23 3 19 7 15" />
    <path d="M21 13v2a4 4 0 0 1-4 4H3" />
  </Icon>
);
const VolumeIcon = ({ muted }: { muted: boolean }) => (
  <Icon>
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    {muted ? (
      <>
        <line x1="23" y1="9" x2="17" y2="15" />
        <line x1="17" y1="9" x2="23" y2="15" />
      </>
    ) : (
      <>
        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
        <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
      </>
    )}
  </Icon>
);

const loadVolume = () => {
  try {
    const v = localStorage.getItem("volume");
    return v !== null ? Math.min(1, Math.max(0, Number(v))) : 0.8;
  } catch {
    return 0.8;
  }
};

export default function Player({
  track,
  shuffle,
  repeat,
  replayTick,
  onToggleShuffle,
  onCycleRepeat,
  onPlayingChange,
  onPrev,
  onNext,
}: Props) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(loadVolume);
  const [muted, setMuted] = useState(false);

  const setPlayState = (value: boolean) => {
    setPlaying(value);
    onPlayingChange(value);
  };

  const restart = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    audio.play().catch(() => {});
  };

  const togglePlayPause = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  };

  // Aplică volumul pe elementul audio (și la schimbarea piesei)
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = muted ? 0 : volume;
  }, [volume, muted, track.id]);

  useEffect(() => {
    try {
      localStorage.setItem("volume", String(volume));
    } catch {
      /* ignorăm */
    }
  }, [volume]);

  // Repetă aceeași piesă (de ex. repeat all cu o singură piesă)
  const lastTick = useRef(replayTick);
  useEffect(() => {
    if (lastTick.current !== replayTick) {
      lastTick.current = replayTick;
      restart();
    }
  }, [replayTick]);

  // Taste rapide: Spațiu, ←/→, ↑/↓, M
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName) || t.isContentEditable) return;
      const audio = audioRef.current;
      if (!audio) return;

      switch (e.code) {
        case "Space":
          if (t.tagName === "BUTTON") return; // butonul focusat reacționează singur
          e.preventDefault();
          if (audio.paused) audio.play().catch(() => {});
          else audio.pause();
          break;
        case "ArrowRight":
          audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 5);
          break;
        case "ArrowLeft":
          audio.currentTime = Math.max(0, audio.currentTime - 5);
          break;
        case "ArrowUp":
          e.preventDefault();
          setMuted(false);
          setVolume((v) => Math.min(1, +(v + 0.05).toFixed(2)));
          break;
        case "ArrowDown":
          e.preventDefault();
          setVolume((v) => Math.max(0, +(v - 0.05).toFixed(2)));
          break;
        case "KeyM":
          setMuted((m) => !m);
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handlePrev = () => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0; // ca la Spotify: întâi reia piesa
      return;
    }
    onPrev();
  };

  const handleEnded = () => {
    if (repeat === "one") {
      restart();
      return;
    }
    setPlayState(false);
    onNext();
  };

  const seek = (clientX: number, bar: HTMLElement) => {
    const rect = bar.getBoundingClientRect();
    if (audioRef.current && duration) {
      audioRef.current.currentTime = ((clientX - rect.left) / rect.width) * duration;
    }
  };

  const shownVolume = muted ? 0 : volume;

  return (
    <div className="spotify-bottom-player">
      <div className="player-left-info">
        <Cover key={track.id + (track.coverPath ?? "")} track={track} className="player-cover" />
        <div style={{ overflow: "hidden" }}>
          <div style={{ fontWeight: 600, fontSize: 14, color: "var(--text-h)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {track.title}
          </div>
          <div style={{ fontSize: 12, color: "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {track.artist ?? "Artist Necunoscut"}
          </div>
        </div>
      </div>

      <div className="player-center-controls">
        <div className="player-buttons">
          <button
            onClick={onToggleShuffle}
            className={`control-btn ${shuffle ? "active" : ""}`}
            title={shuffle ? "Shuffle: pornit" : "Shuffle: oprit"}
          >
            <ShuffleIcon />
          </button>
          <button onClick={handlePrev} className="control-btn" title="Piesa anterioară">⏮</button>
          <button onClick={togglePlayPause} className="play-pause-btn" title={playing ? "Pauză" : "Play"}>
            {playing ? "❚❚" : "▶"}
          </button>
          <button onClick={onNext} className="control-btn" title="Piesa următoare">⏭</button>
          <button
            onClick={onCycleRepeat}
            className={`control-btn ${repeat !== "off" ? "active" : ""}`}
            title={
              repeat === "off" ? "Repeat: oprit" : repeat === "all" ? "Repeat: toată lista" : "Repeat: o piesă"
            }
          >
            <span className="repeat-wrap">
              <RepeatIcon />
              {repeat === "one" && <span className="repeat-badge">1</span>}
            </span>
          </button>
        </div>

        <div className="player-progress-container">
          <span>{formatTime(currentTime)}</span>
          <div className="progress-bar" onClick={(e) => seek(e.clientX, e.currentTarget)}>
            <div className="progress-filled" style={{ width: `${(currentTime / (duration || 1)) * 100}%` }} />
          </div>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      <div className="player-right">
        <button
          onClick={() => setMuted((m) => !m)}
          className="control-btn"
          title={muted ? "Activează sunetul (M)" : "Oprește sunetul (M)"}
        >
          <VolumeIcon muted={muted || volume === 0} />
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={shownVolume}
          onChange={(e) => {
            setMuted(false);
            setVolume(Number(e.target.value));
          }}
          className="volume-slider"
          style={{ ["--v" as string]: `${shownVolume * 100}%` }}
          title="Volum"
        />
      </div>

      <audio
        ref={audioRef}
        autoPlay
        src={streamUrl(track.id)}
        onPlay={() => setPlayState(true)}
        onPause={() => setPlayState(false)}
        onTimeUpdate={() => {
          if (audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
            setDuration(audioRef.current.duration);
          }
        }}
        onEnded={handleEnded}
        style={{ display: "none" }}
      />
    </div>
  );
}