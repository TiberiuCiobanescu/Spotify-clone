import { useState } from "react";
import "./RecentRow.css";
import type { Track } from "../types";
import { coverUrl } from "../api";

type Props = {
  tracks: Track[];
  currentId: number | null;
  onSelect: (track: Track) => void;
};

export default function RecentRow({ tracks, currentId, onSelect }: Props) {
  // Id-urile pieselor a căror poză nu s-a putut încărca (404)
  const [failed, setFailed] = useState<Set<number>>(new Set());

  const markFailed = (id: number) =>
    setFailed((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });

  return (
    <div className="recent-row">
      {tracks.map((t) => {
        const cover = coverUrl(t);
        const showImage = Boolean(cover) && !failed.has(t.id);
        return (
          <button
            key={t.id}
            className={`recent-card ${t.id === currentId ? "active" : ""}`}
            onClick={() => t.filePath && onSelect(t)}
            title={t.title}
          >
            {showImage ? (
              <img
                className="recent-cover"
                src={cover ?? ""}
                alt=""
                onError={() => markFailed(t.id)}
              />
            ) : (
              <div className="recent-cover recent-cover-empty">
                {t.title.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="recent-title">{t.title}</div>
            <div className="recent-artist">{t.artist ?? "Artist necunoscut"}</div>
          </button>
        );
      })}
    </div>
  );
}