import "./PlaylistMosaic.css";
import type { Playlist, Track } from "../types";
import Cover from "./Cover";

type Props = {
  playlist: Playlist;
  className?: string;
};

// Culoare stabilă calculată din nume (aceeași logică ca la coperți)
const hue = (text: string) => {
  let h = 0;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
};

// Piesele cu poză, fără poze repetate
const withUniqueCovers = (tracks: Track[]) => {
  const seen = new Set<string>();
  return tracks.filter((t) => {
    if (!t.coverPath || seen.has(t.coverPath)) return false;
    seen.add(t.coverPath);
    return true;
  });
};

// Coperta unui playlist: mozaic 2×2, o singură poză sau gradient cu ♫
export default function PlaylistMosaic({ playlist, className = "" }: Props) {
  const covers = withUniqueCovers(playlist.tracks);

  if (covers.length >= 4) {
    return (
      <div className={`mosaic grid ${className}`} aria-hidden="true">
        {covers.slice(0, 4).map((t) => (
          <Cover key={t.id} track={t} />
        ))}
      </div>
    );
  }

  if (covers.length >= 1) {
    return (
      <div className={`mosaic single ${className}`} aria-hidden="true">
        <Cover track={covers[0]} />
      </div>
    );
  }

  const h = hue(playlist.name);
  return (
    <div
      className={`mosaic empty ${className}`}
      aria-hidden="true"
      style={{ background: `linear-gradient(135deg, hsl(${h} 65% 42%), hsl(${(h + 45) % 360} 70% 22%))` }}
    >
      ♫
    </div>
  );
}