import { useState } from "react";
import type { Track } from "../types";
import Cover from "./Cover";
import ArtistLinks from "./ArtistLinks";
import { CloseIcon, GripIcon, MusicIcon } from "./Icons";
import "./Queue.css";

type Props = {
  track: Track | null;
  isPlaying: boolean;
  shuffle: boolean;
  upcoming: Track[];
  onSelect: (track: Track) => void;
  onOpenFullscreen?: () => void;
  queue: Track[];
  onPlayFromQueue: (index: number) => void;
  onRemoveFromQueue: (index: number) => void;
  onMoveInQueue: (from: number, to: number) => void;
  onClearQueue: () => void;
  onArtistClick?: (name: string) => void; // deschide pagina artistului
};

export default function NowPlaying({
  track,
  isPlaying,
  shuffle,
  upcoming,
  onSelect,
  onOpenFullscreen,
  queue,
  onPlayFromQueue,
  onRemoveFromQueue,
  onMoveInQueue,
  onClearQueue,
  onArtistClick,
}: Props) {
  // Tragerea pieselor în coadă (drag & drop)
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const endDrag = () => {
    setDragIndex(null);
    setOverIndex(null);
  };

  if (!track) {
    return (
      <aside className="now-playing">
        <div className="np-empty">
          <div className="np-empty-icon">
            <MusicIcon size={40} />
          </div>
          <p>Alege o piesă și o vei vedea aici.</p>
        </div>
      </aside>
    );
  }

  return (
    <aside className="now-playing">
      <div className="np-label">Acum cântă</div>

      <div
        className={`np-art ${isPlaying ? "playing" : ""} ${onOpenFullscreen ? "clickable" : ""}`}
        onClick={onOpenFullscreen}
        onKeyDown={(e) => {
          if (e.key === "Enter") onOpenFullscreen?.();
        }}
        role={onOpenFullscreen ? "button" : undefined}
        tabIndex={onOpenFullscreen ? 0 : undefined}
        title={onOpenFullscreen ? "Deschide pe tot ecranul" : undefined}
      >
        <Cover key={track.id + (track.coverPath ?? "")} track={track} />
      </div>

      <h2 className="np-title">{track.title}</h2>
      <p className="np-artist">
        <ArtistLinks artist={track.artist} onArtistClick={onArtistClick} />
      </p>

      {queue.length > 0 && (
        <>
          <div className="np-queue-head">
            <div className="np-label">Urmează în coadă</div>
            <button className="np-queue-clear" onClick={onClearQueue} title="Scoate toate piesele din coadă">
              Golește
            </button>
          </div>

          <div className="np-queue">
            {queue.map((t, i) => (
              <div
                key={`${t.id}-${i}`}
                className={`np-queue-item ${dragIndex === i ? "dragging" : ""} ${
                  overIndex === i && dragIndex !== null && dragIndex !== i ? "drop-target" : ""
                }`}
                draggable
                onDragStart={(e) => {
                  setDragIndex(i);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", String(i));
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (overIndex !== i) setOverIndex(i);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIndex !== null && dragIndex !== i) onMoveInQueue(dragIndex, i);
                  endDrag();
                }}
                onDragEnd={endDrag}
              >
                <span className="np-queue-handle" title="Trage ca să schimbi ordinea">
                  <GripIcon size={16} />
                </span>
                <button className="np-queue-main" onClick={() => onPlayFromQueue(i)} title={`Redă acum „${t.title}"`}>
                  <Cover track={t} />
                  <div className="np-up-text">
                    <div className="np-up-title">{t.title}</div>
                    <div className="np-up-artist">{t.artist ?? "Artist Necunoscut"}</div>
                  </div>
                </button>
                <button
                  className="np-queue-remove"
                  onClick={() => onRemoveFromQueue(i)}
                  title="Scoate din coadă"
                  aria-label="Scoate din coadă"
                >
                  <CloseIcon size={15} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="np-label">
        {shuffle ? "Ordine aleatorie" : queue.length > 0 ? "Apoi, din listă" : "Următoarele"}
      </div>

      {!shuffle && upcoming.length === 0 && <p className="np-muted">Nu mai sunt piese în listă.</p>}

      {!shuffle &&
        upcoming.map((t) => (
          <button key={t.id} className="np-up" onClick={() => onSelect(t)}>
            <Cover track={t} />
            <div className="np-up-text">
              <div className="np-up-title">{t.title}</div>
              <div className="np-up-artist">{t.artist ?? "Artist Necunoscut"}</div>
            </div>
          </button>
        ))}
    </aside>
  );
}