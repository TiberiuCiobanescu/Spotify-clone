import { useState, type ReactNode } from "react";
import "./PlaylistsView.css";
import type { Playlist } from "../types";
import PlaylistMosaic from "./PlaylistMosaic";

type Props = {
  playlists: Playlist[];
  selected: Playlist | null;
  onOpen: (id: number) => void;
  onBack: () => void;
  onCreate: (name: string) => Promise<void>;
  onDeletePlaylist: (id: number) => void;
  children?: ReactNode; // lista de piese a playlistului deschis
};

// Durata totală: „12 min" sau „1 h 5 min"
const formatTotal = (seconds: number) => {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
};

export default function PlaylistsView({
  playlists,
  selected,
  onOpen,
  onBack,
  onCreate,
  onDeletePlaylist,
  children,
}: Props) {
  const [name, setName] = useState("");

  const submit = async () => {
    if (!name.trim()) return;
    await onCreate(name.trim());
    setName("");
  };

  // Un playlist deschis: antet mare + piesele lui
  if (selected) {
    const count = selected.tracks.length;
    const totalSeconds = selected.tracks.reduce((sum, t) => sum + (t.durationSeconds ?? 0), 0);
    return (
      <>
        <button className="playlist-back" onClick={onBack}>
          ← Toate playlisturile
        </button>

        <div className="playlist-hero">
          <PlaylistMosaic key={selected.id} playlist={selected} className="playlist-hero-cover" />
          <div className="playlist-hero-info">
            <div className="playlist-hero-label">Playlist</div>
            <h1 className="playlist-hero-name">{selected.name}</h1>
            <div className="playlist-hero-meta">
              {count} {count === 1 ? "piesă" : "piese"}
              {totalSeconds > 0 && <> · {formatTotal(totalSeconds)}</>}
            </div>
          </div>
        </div>

        {children}
      </>
    );
  }

  return (
    <>
      <h2 style={{ fontSize: "20px", marginBottom: "16px" }}>Playlisturile Tale</h2>

      <div className="playlist-create">
        <input
          placeholder="Numele unui playlist nou..."
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          className="spotify-input"
        />
        <button onClick={submit} className="spotify-btn-primary" style={{ whiteSpace: "nowrap" }}>
          Creează
        </button>
      </div>

      {playlists.length === 0 ? (
        <p style={{ color: "var(--text)" }}>Nu ai niciun playlist încă.</p>
      ) : (
        <div className="playlist-grid">
          {playlists.map((p) => (
            <div key={p.id} className="playlist-card" onClick={() => onOpen(p.id)}>
              <div className="playlist-card-info">
                <PlaylistMosaic playlist={p} className="playlist-cover" />
                <div>
                  <div className="playlist-name">{p.name}</div>
                  <div className="playlist-count">
                    {p.tracks.length} {p.tracks.length === 1 ? "piesă" : "piese"}
                  </div>
                </div>
              </div>
              <button
                className="spotify-delete-btn"
                title="Șterge playlistul"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeletePlaylist(p.id);
                }}
              >
                🗑
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}