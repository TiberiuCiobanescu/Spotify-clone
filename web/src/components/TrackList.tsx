import type { MouseEvent } from "react";
import type { Track } from "../types";

type Props = {
  tracks: Track[];
  currentId: number | null;
  isPlaying: boolean;
  onSelect: (track: Track) => void;
  onDelete: (id: number) => void;
};

export default function TrackList({ tracks, currentId, isPlaying, onSelect, onDelete }: Props) {
  if (tracks.length === 0) {
    return <p style={{ color: "var(--text)" }}>Nu am găsit nicio piesă.</p>;
  }

  return (
    <div className="spotify-tracks-list">
      {tracks.map((t, index) => {
        const isSelected = currentId === t.id;
        return (
          <div
            key={t.id}
            onClick={() => t.filePath && onSelect(t)}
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
              onClick={(e: MouseEvent) => {
                e.stopPropagation();
                onDelete(t.id);
              }}
              title="Șterge piesa"
              className="spotify-delete-btn"
            >
              🗑
            </button>
          </div>
        );
      })}
    </div>
  );
}