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

// Nota muzicală desenată: se scalează după mărimea copertei (mică în meniu, mare în antet)
function NoteGlyph() {
  return (
    <svg
      width="42%"
      height="42%"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ opacity: 0.9 }}
    >
      <path d="M9 18V6.2l10-2.2v11.8" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="16.5" cy="15.8" r="2.5" />
    </svg>
  );
}

// Coperta unui playlist: mozaic 2x2, o singură poză sau gradient cu o notă muzicală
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
      style={{
        background: `linear-gradient(135deg, hsl(${h} 65% 42%), hsl(${(h + 45) % 360} 70% 22%))`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#fff",
      }}
    >
      <NoteGlyph />
    </div>
  );
}