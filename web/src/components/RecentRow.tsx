import "./RecentRow.css";
import type { Track } from "../types";
import { coverUrl } from "../api";

type Props = {
  tracks: Track[];
  currentId: number | null;
  onSelect: (track: Track) => void;
};

export default function RecentRow({ tracks, currentId, onSelect }: Props) {
  return (
    <div className="recent-row">
      {tracks.map((t) => {
        const cover = coverUrl(t);
        return (
          <button
            key={t.id}
            className={`recent-card ${t.id === currentId ? "active" : ""}`}
            onClick={() => t.filePath && onSelect(t)}
            title={t.title}
          >
            {cover ? (
              <img className="recent-cover" src={cover} alt="" />
            ) : (
              <div className="recent-cover recent-cover-empty">{t.title.charAt(0).toUpperCase()}</div>
            )}
            <div className="recent-title">{t.title}</div>
            <div className="recent-artist">{t.artist ?? "Artist necunoscut"}</div>
          </button>
        );
      })}
    </div>
  );
}