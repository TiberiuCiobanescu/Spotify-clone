import { useState, type ReactNode } from "react";
import "./PlaylistsView.css";
import type { Playlist } from "../types";

type Props = {
  playlists: Playlist[];
  selected: Playlist | null;
  onOpen: (id: number) => void;
  onBack: () => void;
  onCreate: (name: string) => Promise<void>;
  onDeletePlaylist: (id: number) => void;
  children?: ReactNode; // lista de piese a playlistului deschis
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

  // Un playlist deschis: titlu + piesele lui
  if (selected) {
    return (
      <>
        <button className="playlist-back" onClick={onBack}>
          ← Toate playlisturile
        </button>
        <h2 style={{ fontSize: "20px", marginBottom: "4px" }}>{selected.name}</h2>
        <p style={{ color: "var(--text)", marginTop: 0, marginBottom: "16px" }}>
          {selected.tracks.length} {selected.tracks.length === 1 ? "piesă" : "piese"}
        </p>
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
                <div className="playlist-cover">🎶</div>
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