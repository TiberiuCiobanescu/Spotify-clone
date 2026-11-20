import { useEffect, useRef, useState } from "react";
import "./FullPlayer.css";
import type { Track } from "../types";
import { coverUrl } from "../api";
import { getLevel, watchLevel } from "../audioLevel";
import Cover from "./Cover";

type Props = {
  track: Track;
  isPlaying: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onToggle: () => void;
};

// Împiedică butonul să primească focus la click, ca tasta Spațiu să nu fie apăsată de două ori
const noFocus = (e: React.MouseEvent) => e.preventDefault();

export default function FullPlayer({ track, isPlaying, onClose, onPrev, onNext, onToggle }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [bgFailed, setBgFailed] = useState(false);
  const bg = coverUrl(track);

  // Dacă piesa următoare are altă poză, încercăm din nou
  useEffect(() => {
    setBgFailed(false);
  }, [track.id, track.coverPath]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Pulsul pe bas: citim nivelul și îl punem ca variabilă CSS (fără re-randări React)
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const unwatch = watchLevel();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const tick = () => {
      el.style.setProperty("--fp-pulse", reduce ? "0" : getLevel().toFixed(3));
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => {
      cancelAnimationFrame(raf);
      unwatch();
    };
  }, []);

  return (
    <div ref={rootRef} className="fp-overlay" role="dialog" aria-label="Acum cântă">
      {bg && !bgFailed && (
        <img
          key={bg}
          className="fp-bg-img"
          src={bg}
          alt=""
          onError={() => setBgFailed(true)}
        />
      )}
      <div className="fp-bg" />

      <button className="fp-close" onMouseDown={noFocus} onClick={onClose} title="Închide (Esc)">
        ✕
      </button>

      <div className="fp-label">Acum cântă</div>

      <div className={`fp-art ${isPlaying ? "playing" : ""}`}>
        <div className="fp-art-pulse">
          <Cover key={track.id + (track.coverPath ?? "")} track={track} />
        </div>
      </div>

      <div className="fp-info">
        <h2 className="fp-title">{track.title}</h2>
        <p className="fp-artist">{track.artist ?? "Artist Necunoscut"}</p>
      </div>

      <div className="fp-controls">
        <button className="fp-btn" onMouseDown={noFocus} onClick={onPrev} title="Anterioara">
          ⏮
        </button>
        <button
          className="fp-btn main"
          onMouseDown={noFocus}
          onClick={onToggle}
          title={isPlaying ? "Pauză" : "Redă"}
        >
          {isPlaying ? "⏸" : "▶"}
        </button>
        <button className="fp-btn" onMouseDown={noFocus} onClick={onNext} title="Următoarea">
          ⏭
        </button>
      </div>

      <div className="fp-hint">Esc pentru a închide · Spațiu pentru pauză</div>
    </div>
  );
}