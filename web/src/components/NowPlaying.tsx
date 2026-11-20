import type { Track } from "../types";
import Cover from "./Cover";

type Props = {
  track: Track | null;
  isPlaying: boolean;
  shuffle: boolean;
  upcoming: Track[];
  onSelect: (track: Track) => void;
  onOpenFullscreen?: () => void;
};

export default function NowPlaying({
  track,
  isPlaying,
  shuffle,
  upcoming,
  onSelect,
  onOpenFullscreen,
}: Props) {
  if (!track) {
    return (
      <aside className="now-playing">
        <div className="np-empty">
          <div className="np-empty-icon">♫</div>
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
      <p className="np-artist">{track.artist ?? "Artist Necunoscut"}</p>

      <div className="np-label">{shuffle ? "Ordine aleatorie" : "Următoarele"}</div>

      {!shuffle && upcoming.length === 0 && <p className="np-muted">Nu mai sunt piese în coadă.</p>}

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