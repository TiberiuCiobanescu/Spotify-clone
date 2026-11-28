import { useEffect, useRef, useState, type ReactNode } from "react";
import "./PlaylistsView.css";
import type { Playlist } from "../types";
import PlaylistMosaic from "./PlaylistMosaic";
import { ArrowLeftIcon, EditIcon, TrashIcon } from "./Icons";

type Props = {
  playlists: Playlist[];
  selected: Playlist | null;
  onOpen: (id: number) => void;
  onBack: () => void;
  onCreate: (name: string) => Promise<void>;
  onDeletePlaylist: (id: number) => void;
  onRename?: (id: number, name: string) => Promise<boolean>;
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
  onRename,
  children,
}: Props) {
  const [name, setName] = useState("");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const savingRef = useRef(false); // Enter și ieșirea din câmp nu trebuie să salveze de două ori

  // La alt playlist deschis, ieșim din modul de editare
  useEffect(() => {
    setEditing(false);
  }, [selected?.id]);

  const submit = async () => {
    if (!name.trim()) return;
    await onCreate(name.trim());
    setName("");
  };

  const startRename = () => {
    if (!selected) return;
    setDraft(selected.name);
    setEditing(true);
  };

  const saveRename = async () => {
    if (!selected || !onRename || savingRef.current) return;
    const trimmed = draft.trim();
    if (!trimmed || trimmed === selected.name) {
      setEditing(false);
      return;
    }
    savingRef.current = true;
    const ok = await onRename(selected.id, trimmed);
    savingRef.current = false;
    if (ok) setEditing(false);
  };

  // Un playlist deschis: antet mare + piesele lui
  if (selected) {
    const count = selected.tracks.length;
    const totalSeconds = selected.tracks.reduce((sum, t) => sum + (t.durationSeconds ?? 0), 0);
    return (
      <>
        <button
          className="playlist-back"
          onClick={onBack}
          style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
        >
          <ArrowLeftIcon size={16} />
          Toate playlisturile
        </button>

        <div className="playlist-hero">
          <PlaylistMosaic key={selected.id} playlist={selected} className="playlist-hero-cover" />
          <div className="playlist-hero-info">
            <div className="playlist-hero-label">Playlist</div>

            {editing ? (
              <input
                className="playlist-rename-input"
                autoFocus
                value={draft}
                maxLength={60}
                aria-label="Numele playlistului"
                onChange={(e) => setDraft(e.target.value)}
                onFocus={(e) => e.target.select()}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveRename();
                  if (e.key === "Escape") setEditing(false);
                }}
                onBlur={saveRename}
              />
            ) : (
              <h1 className="playlist-hero-name">
                {selected.name}
                {onRename && (
                  <button
                    className="playlist-rename-btn"
                    onClick={startRename}
                    title="Redenumește playlistul"
                    aria-label="Redenumește playlistul"
                  >
                    <EditIcon size={16} />
                  </button>
                )}
              </h1>
            )}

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
                aria-label={`Șterge playlistul ${p.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onDeletePlaylist(p.id);
                }}
              >
                <TrashIcon size={17} />
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}