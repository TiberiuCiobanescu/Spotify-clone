import { useEffect, useRef, useState } from "react";
import "./FullPlayer.css";
import type { Track } from "../types";
import { coverUrl } from "../api";
import { BAR_COUNT, getBars, getLevel, watchLevel } from "../audioLevel";
import Cover from "./Cover";
import { CloseIcon, NextIcon, PauseIcon, PlayIcon, PrevIcon } from "./Icons";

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
  const bgRef = useRef<HTMLImageElement>(null);
  const artRef = useRef<HTMLDivElement>(null);
  const barsRef = useRef<HTMLDivElement>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const img = coverUrl(track) ?? undefined;
  const showImg = Boolean(img) && !imgFailed;

  // Dacă piesa următoare are altă poză, încercăm din nou
  useEffect(() => {
    setImgFailed(false);
  }, [track.id, track.coverPath]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Pulsul pe bas: modificăm direct elementele, doar când valoarea s-a schimbat vizibil
  useEffect(() => {
    const barsEl = barsRef.current;
    if (!barsEl) return;
    const unwatch = watchLevel();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const children = Array.from(barsEl.children) as HTMLElement[];
    const lastBars = new Array<number>(children.length).fill(-1);
    let lastPulse = -1;
    let raf = 0;

    const tick = () => {
      const pulse = reduce ? 0 : getLevel();
      if (Math.abs(pulse - lastPulse) > 0.015 || (pulse === 0 && lastPulse !== 0)) {
        lastPulse = pulse;
        // fundalul se mărește pe loviturile de bas; coperta din mijloc, mult mai discret
        if (bgRef.current) bgRef.current.style.scale = String(1.04 + pulse * 0.09);
        if (artRef.current) artRef.current.style.transform = `scale(${1 + pulse * 0.025})`;
      }

      const values = getBars();
      for (let i = 0; i < children.length; i++) {
        const v = reduce ? 0 : Math.pow(values[i] ?? 0, 1.6);
        const h = 0.1 + v * 0.9;
        if (Math.abs(h - lastBars[i]) > 0.02) {
          lastBars[i] = h;
          children[i].style.transform = `scaleY(${h.toFixed(3)})`;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => {
      cancelAnimationFrame(raf);
      unwatch();
    };
  }, []);

  return (
    <div className="fp-overlay" role="dialog" aria-label="Acum cântă">
      {showImg && <img ref={bgRef} className="fp-bg-img" src={img} alt="" />}
      <div className="fp-bg" />

      <button
        className="fp-close"
        onMouseDown={noFocus}
        onClick={onClose}
        title="Închide (Esc)"
        aria-label="Închide"
      >
        <CloseIcon size={22} />
      </button>

      <div className="fp-label">Acum cântă</div>

      <div className={`fp-art ${isPlaying ? "playing" : ""}`}>
        <div ref={artRef} className="fp-art-pulse">
          {showImg ? (
            <img
              key={img}
              className="fp-cover-img"
              src={img}
              alt=""
              onError={() => setImgFailed(true)}
            />
          ) : (
            <Cover key={track.id + (track.coverPath ?? "")} track={track} />
          )}
        </div>
      </div>

      <div className="fp-info">
        <h2 className="fp-title">{track.title}</h2>
        <p className="fp-artist">{track.artist ?? "Artist Necunoscut"}</p>
      </div>

      <div className="fp-controls">
        <button className="fp-btn" onMouseDown={noFocus} onClick={onPrev} title="Anterioara" aria-label="Anterioara">
          <PrevIcon size={28} />
        </button>
        <button
          className="fp-btn main"
          onMouseDown={noFocus}
          onClick={onToggle}
          title={isPlaying ? "Pauză" : "Redă"}
          aria-label={isPlaying ? "Pauză" : "Redă"}
        >
          {isPlaying ? <PauseIcon size={30} /> : <PlayIcon size={30} />}
        </button>
        <button className="fp-btn" onMouseDown={noFocus} onClick={onNext} title="Următoarea" aria-label="Următoarea">
          <NextIcon size={28} />
        </button>
      </div>

      <div ref={barsRef} className="fp-bars" aria-hidden="true">
        {Array.from({ length: BAR_COUNT }, (_, i) => (
          <span key={i} className="fp-bar" />
        ))}
      </div>
    </div>
  );
}