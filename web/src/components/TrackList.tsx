import { Fragment, useEffect, useState } from "react";
import "./TrackList.css";
import type { Playlist, Track } from "../types";
import Cover from "./Cover";
import { splitArtists } from "../artists";
import { PrivateBadge } from "./VisibilityToggle";
import {
  CheckIcon,
  CloseIcon,
  EditIcon,
  EqualizerIcon,
  MoreIcon,
  PlusIcon,
  QueueIcon,
  TrashIcon,
} from "./Icons";

type Props = {
  tracks: Track[];
  currentId: number | null;
  isPlaying: boolean;
  onSelect: (track: Track) => void;
  currentUser?: string | null; // userul logat: doar piesele lui pot fi editate sau șterse
  onEdit?: (track: Track) => void; // deschide fereastra de editare
  canEditAll?: boolean; // administratorul poate edita orice piesă (nu și șterge)
  onDelete?: (id: number) => void; // șterge piesa definitiv
  onRemove?: (id: number) => void; // scoate piesa dintr-un playlist
  onArtistClick?: (name: string) => void; // deschide pagina artistului
  onAddToQueue?: (track: Track) => void; // adaugă piesa în coada de redare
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
  canEditAll = false,
  onDelete,
  onRemove,
  onArtistClick,
  onAddToQueue,
  playlists,
  onTogglePlaylist,
  likedIds,
  onToggleLike,
  emptyText = "Nu am găsit nicio piesă.",
}: Props) {
  const [openMenu, setOpenMenu] = useState<number | null>(null); // meniul cu plus de pe calculator
  const [sheetId, setSheetId] = useState<number | null>(null); // panoul cu trei puncte de pe telefon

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

  // Panoul de jos se închide la Esc
  useEffect(() => {
    if (sheetId === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSheetId(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [sheetId]);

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

  const isMine = (t: Track) => !!currentUser && t.owner === currentUser; // doar proprietarul poate șterge
  const canEdit = (t: Track) => canEditAll || isMine(t); // editează proprietarul sau administratorul
  const canQueue = (t: Track) => !!onAddToQueue && !!t.filePath;
  const hasPlaylistMenu = !!playlists && !!onTogglePlaylist;
  const sheetTrack = sheetId === null ? null : tracks.find((t) => t.id === sheetId) ?? null;
  const closeSheet = () => setSheetId(null);

  return (
    <>
      <div className="spotify-tracks-list">
        {tracks.map((t, index) => {
          const isSelected = currentId === t.id;
          const liked = likedIds?.has(t.id) ?? false;
          const mine = isMine(t);
          const showPlusMenu = hasPlaylistMenu || canQueue(t);
          const hasMore =
            (!!onEdit && canEdit(t)) || hasPlaylistMenu || canQueue(t) || !!onRemove || (!!onDelete && mine);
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
                <span className="spotify-track-index">
                  {isSelected && isPlaying ? <EqualizerIcon size={16} title="Cântă acum" /> : index + 1}
                </span>
                <Cover track={t} />
                <div className="spotify-track-text">
                  <div className="spotify-track-name">
                    {t.isPublic === false && <PrivateBadge />}
                    {t.title}
                  </div>
                  <div className="spotify-track-artist">{renderArtists(t)}</div>
                </div>
              </div>

              <div className="track-actions" onClick={(e) => e.stopPropagation()}>
                <span className="track-duration">{formatDuration(t.durationSeconds)}</span>

                {onEdit && canEdit(t) && (
                  <button
                    className="track-menu-btn"
                    title="Editează piesa"
                    aria-label="Editează piesa"
                    onClick={() => onEdit(t)}
                  >
                    <EditIcon size={17} />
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

                {showPlusMenu && (
                  <>
                    <button
                      className="track-menu-btn"
                      title={hasPlaylistMenu ? "Adaugă în coadă sau în playlist" : "Adaugă în coadă"}
                      aria-label="Adaugă"
                      onClick={() => setOpenMenu(openMenu === t.id ? null : t.id)}
                    >
                      <PlusIcon size={18} />
                    </button>
                    {openMenu === t.id && (
                      <div className="track-menu">
                        {canQueue(t) && (
                          <button
                            className="track-menu-item"
                            onClick={() => {
                              onAddToQueue!(t);
                              setOpenMenu(null);
                            }}
                          >
                            <span className="check">
                              <QueueIcon size={16} />
                            </span>
                            Adaugă în coadă
                          </button>
                        )}

                        {hasPlaylistMenu && (
                          <>
                            <div className="track-menu-title">Adaugă în playlist</div>
                            {playlists!.length === 0 && (
                              <div className="track-menu-empty">Creează întâi un playlist în Biblioteca ta.</div>
                            )}
                            {playlists!.map((p) => {
                              const inList = p.tracks.some((x) => x.id === t.id);
                              return (
                                <button
                                  key={p.id}
                                  className="track-menu-item"
                                  onClick={() => onTogglePlaylist!(t.id, p)}
                                >
                                  <span className="check">{inList && <CheckIcon size={16} />}</span>
                                  {p.name}
                                </button>
                              );
                            })}
                          </>
                        )}
                      </div>
                    )}
                  </>
                )}

                {onRemove && (
                  <button
                    onClick={() => onRemove(t.id)}
                    title="Scoate din playlist"
                    aria-label="Scoate din playlist"
                    className="spotify-delete-btn"
                  >
                    <CloseIcon size={17} />
                  </button>
                )}

                {onDelete && mine && (
                  <button
                    onClick={() => onDelete(t.id)}
                    title="Șterge piesa"
                    aria-label="Șterge piesa"
                    className="spotify-delete-btn"
                  >
                    <TrashIcon size={17} />
                  </button>
                )}

                {/* Doar pe telefon (vezi TrackList.css): toate acțiunile într-un singur buton */}
                {hasMore && (
                  <button
                    className="track-more-btn"
                    title="Mai multe"
                    aria-label={`Mai multe opțiuni pentru ${t.title}`}
                    onClick={() => setSheetId(t.id)}
                  >
                    <MoreIcon size={20} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {sheetTrack && (
        <div className="track-sheet-backdrop" onClick={closeSheet}>
          <div
            className="track-sheet"
            role="dialog"
            aria-label={`Opțiuni pentru ${sheetTrack.title}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="track-sheet-grip" />

            <div className="track-sheet-head">
              <Cover track={sheetTrack} />
              <div className="spotify-track-text">
                <div className="track-sheet-name">
                  {sheetTrack.isPublic === false && <PrivateBadge />}
                  {sheetTrack.title}
                </div>
                <div className="track-sheet-artist">{sheetTrack.artist ?? "Artist Necunoscut"}</div>
              </div>
            </div>

            {canQueue(sheetTrack) && (
              <button
                className="track-sheet-item"
                onClick={() => {
                  closeSheet();
                  onAddToQueue!(sheetTrack);
                }}
              >
                <span className="track-sheet-icon">
                  <QueueIcon size={20} />
                </span>
                Adaugă în coadă
              </button>
            )}

            {onEdit && canEdit(sheetTrack) && (
              <button
                className="track-sheet-item"
                onClick={() => {
                  closeSheet();
                  onEdit(sheetTrack);
                }}
              >
                <span className="track-sheet-icon">
                  <EditIcon size={20} />
                </span>
                Editează piesa
              </button>
            )}

            {hasPlaylistMenu && (
              <>
                <div className="track-sheet-label">Adaugă în playlist</div>
                {playlists!.length === 0 && (
                  <div className="track-menu-empty">Creează întâi un playlist în Biblioteca ta.</div>
                )}
                {playlists!.map((p) => {
                  const inList = p.tracks.some((x) => x.id === sheetTrack.id);
                  return (
                    <button
                      key={p.id}
                      className="track-sheet-item"
                      onClick={() => onTogglePlaylist!(sheetTrack.id, p)}
                    >
                      <span className="track-sheet-icon check">
                        {inList ? <CheckIcon size={20} /> : <PlusIcon size={20} />}
                      </span>
                      {p.name}
                    </button>
                  );
                })}
              </>
            )}

            {onRemove && (
              <button
                className="track-sheet-item danger"
                onClick={() => {
                  closeSheet();
                  onRemove(sheetTrack.id);
                }}
              >
                <span className="track-sheet-icon">
                  <CloseIcon size={20} />
                </span>
                Scoate din playlist
              </button>
            )}

            {onDelete && isMine(sheetTrack) && (
              <button
                className="track-sheet-item danger"
                onClick={() => {
                  closeSheet();
                  onDelete(sheetTrack.id);
                }}
              >
                <span className="track-sheet-icon">
                  <TrashIcon size={20} />
                </span>
                Șterge piesa
              </button>
            )}

            <button className="track-sheet-cancel" onClick={closeSheet}>
              Închide
            </button>
          </div>
        </div>
      )}
    </>
  );
}