import { useEffect, useRef, useState } from "react";
import "./FullPlayer.css";
import type { Track } from "../types";
import { coverUrl } from "../api";
import { BAR_COUNT, getBars, getLevel, watchLevel } from "../audioLevel";
import Cover from "./Cover";
import ArtistLinks from "./ArtistLinks";
import type { RepeatMode } from "./Player";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  CloseIcon,
  HeartIcon,
  NextIcon,
  PauseIcon,
  PlayIcon,
  PrevIcon,
  QueueIcon,
  RepeatIcon,
  ShuffleIcon,
} from "./Icons";

type Props = {
  track: Track;
  isPlaying: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onToggle: () => void;

  shuffle: boolean;
  repeat: RepeatMode;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;

  liked: boolean;
  onToggleLike: () => void;

  // Coada și următoarele piese din listă
  queue: Track[];
  upcoming: Track[];
  onPlayFromQueue: (index: number) => void;
  onRemoveFromQueue: (index: number) => void;
  onMoveInQueue: (from: number, to: number) => void;
  onClearQueue: () => void;
  onSelectUpcoming: (track: Track) => void;
  onArtistClick?: (name: string) => void; // închide ecranul mare și deschide pagina artistului
};

// Împiedică butonul să primească focus la click, ca tasta Spațiu să nu fie apăsată de două ori
const noFocus = (e: React.MouseEvent) => e.preventDefault();

const formatTime = (seconds: number) => {
  if (!isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
};

// Timpul piesei, citit direct din playerul principal (elementul <audio id="main-audio"> din Player.tsx)
function useMainAudioTime() {
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const audio = document.getElementById("main-audio") as HTMLAudioElement | null;
    if (!audio) return;
    const update = () => {
      setTime(audio.currentTime);
      setDuration(isFinite(audio.duration) ? audio.duration : 0);
    };
    update();
    audio.addEventListener("timeupdate", update);
    audio.addEventListener("loadedmetadata", update);
    audio.addEventListener("durationchange", update);
    audio.addEventListener("seeked", update);
    return () => {
      audio.removeEventListener("timeupdate", update);
      audio.removeEventListener("loadedmetadata", update);
      audio.removeEventListener("durationchange", update);
      audio.removeEventListener("seeked", update);
    };
  }, []);

  const seek = (seconds: number) => {
    const audio = document.getElementById("main-audio") as HTMLAudioElement | null;
    if (audio) audio.currentTime = seconds;
    setTime(seconds);
  };

  return { time, duration, seek };
}

export default function FullPlayer({
  track,
  isPlaying,
  onClose,
  onPrev,
  onNext,
  onToggle,
  shuffle,
  repeat,
  onToggleShuffle,
  onCycleRepeat,
  liked,
  onToggleLike,
  queue,
  upcoming,
  onPlayFromQueue,
  onRemoveFromQueue,
  onMoveInQueue,
  onClearQueue,
  onSelectUpcoming,
  onArtistClick,
}: Props) {
  const bgRef = useRef<HTMLImageElement>(null);
  const artRef = useRef<HTMLDivElement>(null);
  const barsRef = useRef<HTMLDivElement>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [showQueue, setShowQueue] = useState(false);
  const [scrub, setScrub] = useState<number | null>(null); // poziția cât timp tragi de bară
  const { time, duration, seek } = useMainAudioTime();
  const img = coverUrl(track) ?? undefined;
  const showImg = Boolean(img) && !imgFailed;

  // Dacă piesa următoare are altă poză, încercăm din nou
  useEffect(() => {
    setImgFailed(false);
  }, [track.id, track.coverPath]);

  // Esc închide întâi coada, apoi ecranul mare
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (showQueue) setShowQueue(false);
      else onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, showQueue]);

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

  const shownTime = scrub ?? time;
  const fraction = duration > 0 ? Math.min(1, shownTime / duration) : 0;
  const commitScrub = () => {
    if (scrub !== null) seek(scrub);
    setScrub(null);
  };

  const repeatTitle =
    repeat === "off" ? "Repeat: oprit" : repeat === "all" ? "Repeat: toată lista" : "Repeat: o piesă";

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

      <div className="fp-panel">
        {/* Titlu și artist în stânga, inimioara în dreapta */}
        <div className="fp-info-row">
          <div className="fp-info">
            <h2 className="fp-title">{track.title}</h2>
            <p className="fp-artist">
              <ArtistLinks artist={track.artist} onArtistClick={onArtistClick} />
            </p>
          </div>
          <button
            className={`fp-like ${liked ? "liked" : ""}`}
            onMouseDown={noFocus}
            onClick={onToggleLike}
            title={liked ? "Elimină din Piese apreciate" : "Adaugă la Piese apreciate"}
            aria-label={liked ? "Elimină din Piese apreciate" : "Adaugă la Piese apreciate"}
            aria-pressed={liked}
          >
            <HeartIcon size={26} filled={liked} />
          </button>
        </div>

        {/* Bara de progres: se poate trage */}
        <div className="fp-progress">
          <input
            type="range"
            className="fp-range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={Math.min(shownTime, duration || 0)}
            style={{ ["--p" as string]: `${fraction * 100}%` }}
            aria-label="Poziția în piesă"
            aria-valuetext={`${formatTime(shownTime)} din ${formatTime(duration)}`}
            onChange={(e) => setScrub(Number(e.target.value))}
            onPointerUp={commitScrub}
            onTouchEnd={commitScrub}
            onKeyUp={commitScrub}
            onBlur={commitScrub}
          />
          <div className="fp-times">
            <span>{formatTime(shownTime)}</span>
            <span>-{formatTime(Math.max(0, duration - shownTime))}</span>
          </div>
        </div>

        {/* Shuffle · anterioara · play · următoarea · repeat */}
        <div className="fp-controls">
          <button
            className={`fp-btn small ${shuffle ? "active" : ""}`}
            onMouseDown={noFocus}
            onClick={onToggleShuffle}
            title={shuffle ? "Shuffle: pornit" : "Shuffle: oprit"}
            aria-label="Shuffle"
            aria-pressed={shuffle}
          >
            <ShuffleIcon size={22} />
          </button>
          <button className="fp-btn" onMouseDown={noFocus} onClick={onPrev} title="Anterioara" aria-label="Anterioara">
            <PrevIcon size={30} />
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
            <NextIcon size={30} />
          </button>
          <button
            className={`fp-btn small ${repeat !== "off" ? "active" : ""}`}
            onMouseDown={noFocus}
            onClick={onCycleRepeat}
            title={repeatTitle}
            aria-label={repeatTitle}
          >
            <span className="fp-repeat">
              <RepeatIcon size={22} />
              {repeat === "one" && <span className="fp-repeat-badge">1</span>}
            </span>
          </button>
        </div>

        {/* Rândul de jos: coada */}
        <div className="fp-bottom">
          <div ref={barsRef} className="fp-bars" aria-hidden="true">
            {Array.from({ length: BAR_COUNT }, (_, i) => (
              <span key={i} className="fp-bar" />
            ))}
          </div>
          <button
            className={`fp-queue-btn ${queue.length > 0 ? "has-items" : ""}`}
            onMouseDown={noFocus}
            onClick={() => setShowQueue(true)}
            title="Coada de redare"
            aria-label="Coada de redare"
          >
            <QueueIcon size={22} />
            {queue.length > 0 && <span className="fp-queue-count">{queue.length}</span>}
          </button>
        </div>
      </div>

      {/* Panoul cu coada, care urcă de jos */}
      {showQueue && (
        <div className="fp-sheet-backdrop" onClick={() => setShowQueue(false)}>
          <div
            className="fp-sheet"
            role="dialog"
            aria-label="Coada de redare"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="fp-sheet-grip" />
            <div className="fp-sheet-head">
              <h3>Coada de redare</h3>
              <button className="fp-sheet-close" onClick={() => setShowQueue(false)} aria-label="Închide">
                <CloseIcon size={20} />
              </button>
            </div>

            <div className="fp-sheet-scroll">
              <div className="fp-sheet-label">Acum cântă</div>
              <div className="fp-q-row current">
                <Cover track={track} />
                <div className="fp-q-text">
                  <div className="fp-q-title">{track.title}</div>
                  <div className="fp-q-artist">{track.artist ?? "Artist Necunoscut"}</div>
                </div>
              </div>

              {queue.length > 0 && (
                <>
                  <div className="fp-sheet-label row">
                    <span>Urmează în coadă</span>
                    <button className="fp-sheet-clear" onClick={onClearQueue}>
                      Golește
                    </button>
                  </div>
                  {queue.map((t, i) => (
                    <div key={`${t.id}-${i}`} className="fp-q-row">
                      <button className="fp-q-main" onClick={() => onPlayFromQueue(i)} aria-label={`Redă acum ${t.title}`}>
                        <Cover track={t} />
                        <div className="fp-q-text">
                          <div className="fp-q-title">{t.title}</div>
                          <div className="fp-q-artist">{t.artist ?? "Artist Necunoscut"}</div>
                        </div>
                      </button>
                      <div className="fp-q-actions">
                        <button
                          className="fp-q-btn"
                          onClick={() => onMoveInQueue(i, i - 1)}
                          disabled={i === 0}
                          aria-label="Mută mai sus"
                        >
                          <ChevronUpIcon size={18} />
                        </button>
                        <button
                          className="fp-q-btn"
                          onClick={() => onMoveInQueue(i, i + 1)}
                          disabled={i === queue.length - 1}
                          aria-label="Mută mai jos"
                        >
                          <ChevronDownIcon size={18} />
                        </button>
                        <button className="fp-q-btn" onClick={() => onRemoveFromQueue(i)} aria-label="Scoate din coadă">
                          <CloseIcon size={17} />
                        </button>
                      </div>
                    </div>
                  ))}
                </>
              )}

              <div className="fp-sheet-label">{shuffle ? "Ordine aleatorie" : "Apoi, din listă"}</div>
              {!shuffle && upcoming.length === 0 && <p className="fp-sheet-empty">Nu mai sunt piese în listă.</p>}
              {!shuffle &&
                upcoming.map((t) => (
                  <div key={t.id} className="fp-q-row">
                    <button className="fp-q-main" onClick={() => onSelectUpcoming(t)} aria-label={`Redă ${t.title}`}>
                      <Cover track={t} />
                      <div className="fp-q-text">
                        <div className="fp-q-title">{t.title}</div>
                        <div className="fp-q-artist">{t.artist ?? "Artist Necunoscut"}</div>
                      </div>
                    </button>
                  </div>
                ))}

              {queue.length === 0 && (
                <p className="fp-sheet-hint">
                  Adaugă piese în coadă din meniul „Mai multe" al unei piese.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}