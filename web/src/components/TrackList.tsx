import { Fragment, useEffect, useState } from "react";
import "./TrackList.css";
import type { Playlist, Track } from "../types";
import Cover from "./Cover";
import { splitArtists } from "../artists";

type Props = {
  tracks: Track[];
  currentId: number | null;
  isPlaying: boolean;
  onSelect: (track: Track) => void;
  currentUser?: string | null; // userul logat: doar piesele lui pot fi editate sau șterse
  onEdit?: (track: Track) => void; // deschide fereastra de editare
  onDelete?: (id: number) => void; // șterge piesa definitiv
  onRemove?: (id: number) => void; // scoate piesa dintr-un playlist
  onArtistClick?: (name: string) => void; // deschide pagina artistului
  playlists?: Playlist[];
  onTogglePlaylist?: (trackId: number, playlist: Playlist) => void;
  likedIds?: Set<number>;
  onToggleLike?: (track: Track) => void;
  emptyText?: string;
};

const formatDuration = (s: number | null) =>
  s == null ? "" : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function Heart({ filled }: { filled: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" />
    </svg>
  );
}

export default function TrackList({
  tracks,
  currentId,
  isPlaying,
  onSelect,
  currentUser,
  onEdit,
  onDelete,
  onRemove,
  onArtistClick,
  playlists,
  onTogglePlaylist,
  likedIds,
  onToggleLike,
  emptyText = "Nu am găsit nicio piesă.",
}: Props) {
  const [openMenu, setOpenMenu] = useState<number | null>(null);

  // Meniul se închide la click în afara lui sau la Esc
  useEffect(() => {
    if (openMenu === null) return;
    const onDown = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest(".track-actions")) setOpenMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [openMenu]);

  if (tracks.length === 0) {
    return <p style={{ color: "var(--text)" }}>{emptyText}</p>;
  }

  // Numele artiștilor; sunt link-uri doar dacă primim onArtistClick
  const renderArtists = (t: Track) => {
    const names = splitArtists(t.artist);
    if (names.length === 0) return "Artist Necunoscut";
    if (!onArtistClick) return t.artist;
    return names.map((name, i) => (
      <Fragment key={name}>
        {i > 0 && ", "}
        <span
          className="artist-link"
          onClick={(e) => {
            e.stopPropagation(); // nu pornim piesa
            onArtistClick(name);
          }}
        >
          {name}
        </span>
      </Fragment>
    ));
  };

  return (
    <div className="spotify-tracks-list">
      {tracks.map((t, index) => {
        const isSelected = currentId === t.id;
        const liked = likedIds?.has(t.id) ?? false;
        const mine = !!currentUser && t.owner === currentUser; // doar proprietarul poate edita/șterge
        return (
          <div
            key={t.id}
            onClick={() => t.filePath && onSelect(t)}
            className={`spotify-track-item ${isSelected ? "selected" : ""} ${
              openMenu === t.id ? "menu-open" : ""
            }`}
            style={{ opacity: t.filePath ? 1 : 0.5, cursor: t.filePath ? "pointer" : "not-allowed" }}
          >
            <div className="spotify-track-info">
              <span className="spotify-track-index">{isSelected && isPlaying ? "▶" : index + 1}</span>
              <Cover track={t} />
              <div>
                <div className="spotify-track-name">{t.title}</div>
                <div className="spotify-track-artist">{renderArtists(t)}</div>
              </div>
            </div>

            <div className="track-actions" onClick={(e) => e.stopPropagation()}>
              <span className="track-duration">{formatDuration(t.durationSeconds)}</span>

              {onEdit && mine && (
                <button className="track-menu-btn" title="Editează piesa" onClick={() => onEdit(t)}>
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
                  </svg>
                </button>
              )}

              {onToggleLike && (
                <button
                  className={`track-like-btn ${liked ? "liked" : ""}`}
                  title={liked ? "Elimină din Piese apreciate" : "Adaugă la Piese apreciate"}
                  onClick={() => onToggleLike(t)}
                >
                  <Heart filled={liked} />
                </button>
              )}

              {playlists && onTogglePlaylist && (
                <>
                  <button
                    className="track-menu-btn"
                    title="Adaugă în playlist"
                    onClick={() => setOpenMenu(openMenu === t.id ? null : t.id)}
                  >
                    ＋
                  </button>
                  {openMenu === t.id && (
                    <div className="track-menu">
                      <div className="track-menu-title">Adaugă în playlist</div>
                      {playlists.length === 0 && (
                        <div className="track-menu-empty">Creează întâi un playlist în Biblioteca ta.</div>
                      )}
                      {playlists.map((p) => {
                        const inList = p.tracks.some((x) => x.id === t.id);
                        return (
                          <button
                            key={p.id}
                            className="track-menu-item"
                            onClick={() => onTogglePlaylist(t.id, p)}
                          >
                            <span className="check">{inList ? "✓" : ""}</span>
                            {p.name}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {onRemove && (
                <button
                  onClick={() => onRemove(t.id)}
                  title="Scoate din playlist"
                  className="spotify-delete-btn"
                >
                  ✕
                </button>
              )}

              {onDelete && mine && (
                <button
                  onClick={() => onDelete(t.id)}
                  title="Șterge piesa"
                  className="spotify-delete-btn"
                >
                  🗑
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}