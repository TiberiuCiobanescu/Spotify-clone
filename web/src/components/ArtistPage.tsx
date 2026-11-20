import type { ReactNode } from "react";
import "./ArtistPage.css";

type Props = {
  name: string;
  trackCount: number;
  canPlay: boolean;
  onBack: () => void;
  onPlay: () => void;
  children: ReactNode; // lista de piese
};

export default function ArtistPage({ name, trackCount, canPlay, onBack, onPlay, children }: Props) {
  return (
    <div className="artist-page">
      <button className="artist-back" onClick={onBack}>
        ← Înapoi
      </button>

      <div className="artist-header">
        <div className="artist-avatar">{name.charAt(0).toUpperCase()}</div>
        <div>
          <div className="artist-label">Artist</div>
          <h1 className="artist-name">{name}</h1>
          <p className="artist-count">
            {trackCount} {trackCount === 1 ? "piesă" : "piese"}
          </p>
        </div>
      </div>

      {canPlay && (
        <button className="artist-play" onClick={onPlay} title="Redă piesele artistului">
          ▶
        </button>
      )}

      <h2 className="artist-section">Piese</h2>
      {children}
    </div>
  );
}