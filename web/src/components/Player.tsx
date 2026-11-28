import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import "./Player.css";
import "./Progress.css";
import type { Track } from "../types";
import { streamUrl, coverUrl } from "../api";
import { setLevel, isWatched, getBars, resetBars, BAR_COUNT } from "../audioLevel";
import Cover from "./Cover";
import ArtistLinks from "./ArtistLinks";
import { NextIcon, PauseIcon, PlayIcon, PrevIcon } from "./Icons";

export type RepeatMode = "off" | "all" | "one";

type Props = {
  track: Track;
  shuffle: boolean;
  repeat: RepeatMode;
  replayTick: number;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onPlayingChange: (playing: boolean) => void;
  onPrev: () => void;
  onNext: () => void;
  onArtistClick?: (name: string) => void; // deschide pagina artistului
};

const formatTime = (seconds: number) => {
  if (!isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
};

// Iconițe SVG mici (stil linie), colorate cu culoarea textului
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

const ShuffleIcon = () => (
  <Icon>
    <polyline points="16 3 21 3 21 8" />
    <line x1="4" y1="20" x2="21" y2="3" />
    <polyline points="21 16 21 21 16 21" />
    <line x1="15" y1="15" x2="21" y2="21" />
    <line x1="4" y1="4" x2="9" y2="9" />
  </Icon>
);
const RepeatIcon = () => (
  <Icon>
    <polyline points="17 1 21 5 17 9" />
    <path d="M3 11V9a4 4 0 0 1 4-4h14" />
    <polyline points="7 23 3 19 7 15" />
    <path d="M21 13v2a4 4 0 0 1-4 4H3" />
  </Icon>
);

// Trei trepte: mut, încet (o undă), tare (două unde)
const VolumeIcon = ({ level }: { level: number }) => (
  <Icon>
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    {level === 0 ? (
      <>
        <line x1="23" y1="9" x2="17" y2="15" />
        <line x1="17" y1="9" x2="23" y2="15" />
      </>
    ) : (
      <>
        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
        {level >= 0.5 && <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />}
      </>
    )}
  </Icon>
);

const loadVolume = () => {
  try {
    const v = localStorage.getItem("volume");
    return v !== null ? Math.min(1, Math.max(0, Number(v))) : 0.8;
  } catch {
    return 0.8;
  }
};

// Pe iPhone și iPad, sunetul trecut prin Web Audio (analizorul pentru vizualizator) se oprește când
// blochezi telefonul sau treci în altă aplicație. Acolo piesa se aude direct, fără analizor, iar pentru
// vizualizator folosim o a doua copie, mută, care „ascultă" doar cât ecranul mare e deschis.
const IS_IOS =
  typeof navigator !== "undefined" &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

const MEDIA_ACTIONS: MediaSessionAction[] = [
  "play",
  "pause",
  "previoustrack",
  "nexttrack",
  "seekbackward",
  "seekforward",
  "seekto",
];

export default function Player({
  track,
  shuffle,
  repeat,
  replayTick,
  onToggleShuffle,
  onCycleRepeat,
  onPlayingChange,
  onPrev,
  onNext,
  onArtistClick,
}: Props) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  // Doar pe iPhone: copia mută a piesei, legată la analizor (vezi IS_IOS)
  const shadowRef = useRef<HTMLAudioElement | null>(null);
  const trackSrcRef = useRef(streamUrl(track.id));
  trackSrcRef.current = streamUrl(track.id);
  const barRef = useRef<HTMLDivElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(loadVolume);
  const [muted, setMuted] = useState(false);

  // Bara de progres: unde e mouse-ul (pentru balonul cu timpul) și tragerea
  const [hoverFraction, setHoverFraction] = useState<number | null>(null);
  const [scrubFraction, setScrubFraction] = useState<number | null>(null);

  const setPlayState = (value: boolean) => {
    setPlaying(value);
    onPlayingChange(value);
  };

  // Conectează elementul audio la un analizor (o singură dată), ca să putem măsura basul
  const ensureAudioGraph = () => {
    if (IS_IOS) return; // vezi IS_IOS: pe iPhone muzica trebuie să meargă și cu ecranul blocat
    const audio = audioRef.current;
    if (!audio) return;
    if (ctxRef.current) {
      ctxRef.current.resume().catch(() => {});
      return;
    }
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      const source = ctx.createMediaElementSource(audio);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.5;
      source.connect(analyser);
      analyser.connect(ctx.destination);
      ctxRef.current = ctx;
      analyserRef.current = analyser;
      ctx.resume().catch(() => {});
    } catch {
      /* fără analiză audio, muzica merge oricum dacă nu s-a făcut legătura */
    }
  };

  // ---------- Copia mută pentru vizualizator (doar pe iPhone) ----------

  // Creează copia și o leagă la analizor; ce iese din analizor are volumul 0, deci nu se aude
  const ensureShadow = () => {
    if (!IS_IOS) return null;
    if (shadowRef.current) return shadowRef.current;
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      const shadow = new Audio();
      shadow.crossOrigin = "anonymous";
      shadow.preload = "auto";
      const source = ctx.createMediaElementSource(shadow);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.5;
      const silent = ctx.createGain();
      silent.gain.value = 0;
      source.connect(analyser);
      analyser.connect(silent);
      silent.connect(ctx.destination);
      ctxRef.current = ctx;
      analyserRef.current = analyser;
      shadowRef.current = shadow;
      return shadow;
    } catch {
      return null; // fără vizualizator pe iPhone; muzica merge oricum
    }
  };

  const pauseShadow = () => {
    const shadow = shadowRef.current;
    if (shadow && !shadow.paused) shadow.pause();
  };

  // Ține copia mută pornită și sincronizată doar cât: cântă piesa, ecranul mare e deschis, ești în aplicație
  const lastSync = useRef(0);
  const syncShadow = () => {
    const shadow = shadowRef.current;
    const main = audioRef.current;
    if (!shadow || !main) return;
    const wanted = isWatched() && !main.paused && document.visibilityState === "visible";
    if (!wanted) {
      pauseShadow();
      return;
    }
    const now = performance.now();
    if (now - lastSync.current < 400) return; // verificăm de ~2 ori pe secundă, nu la fiecare cadru
    lastSync.current = now;

    if (shadow.dataset.src !== trackSrcRef.current) {
      shadow.dataset.src = trackSrcRef.current;
      shadow.src = trackSrcRef.current;
    }
    if (shadow.readyState >= 1 && Math.abs(shadow.currentTime - main.currentTime) > 0.3) {
      shadow.currentTime = main.currentTime;
    }
    if (shadow.paused) shadow.play().catch(() => {});
    ctxRef.current?.resume().catch(() => {});
  };

  // iPhone-ul lasă o sursă audio să pornească singură doar dacă a fost pornită o dată la o atingere.
  // La prima atingere pe ecran, pornim și oprim copia mută, ca să o putem folosi mai târziu.
  useEffect(() => {
    if (!IS_IOS) return;
    const unlock = () => {
      const shadow = ensureShadow();
      if (!shadow) return;
      ctxRef.current?.resume().catch(() => {});
      if (!shadow.dataset.src) {
        shadow.dataset.src = trackSrcRef.current;
        shadow.src = trackSrcRef.current;
      }
      shadow
        .play()
        .then(() => {
          if (!isWatched()) shadow.pause();
          window.removeEventListener("touchend", unlock);
        })
        .catch(() => {});
    };
    window.addEventListener("touchend", unlock, { passive: true });

    // Când ieși din aplicație sau blochezi telefonul, copia mută se oprește (piesa se aude în continuare)
    const onVisibility = () => {
      if (document.visibilityState !== "visible") pauseShadow();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("touchend", unlock);
      document.removeEventListener("visibilitychange", onVisibility);
      pauseShadow();
    };
  }, []);

  const restart = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    audio.play().catch(() => {});
  };

  const togglePlayPause = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  };

  const handlePrev = () => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0; // ca la Spotify: întâi reia piesa
      return;
    }
    onPrev();
  };

  // Ultimele funcții ale playerului, ca tastele și Media Session să nu folosească versiuni vechi
  const actions = useRef({
    play: () => {},
    pause: () => {},
    toggle: () => {},
    prev: () => {},
    next: () => {},
    seekBy: (_seconds: number) => {},
    seekTo: (_seconds: number) => {},
  });
  useEffect(() => {
    actions.current = {
      play: () => audioRef.current?.play().catch(() => {}),
      pause: () => audioRef.current?.pause(),
      toggle: togglePlayPause,
      prev: handlePrev,
      next: onNext,
      seekBy: (seconds: number) => {
        const audio = audioRef.current;
        if (!audio) return;
        audio.currentTime = Math.min(audio.duration || 0, Math.max(0, audio.currentTime + seconds));
      },
      seekTo: (seconds: number) => {
        if (audioRef.current) audioRef.current.currentTime = Math.max(0, seconds);
      },
    };
  });

  // Măsoară basul și spectrul cât timp cântă piesa și ecranul mare e deschis
  useEffect(() => {
    if (!playing) {
      setLevel(0);
      resetBars();
      pauseShadow();
      return;
    }

    const data = new Uint8Array(256); // fftSize 512 => 256 intervale de frecvență
    const bars = getBars();
    let baseline = 0; // media lentă a basului
    let envelope = 0; // lovitura, cu creștere rapidă și scădere lină
    let raf = 0;

    // Împărțim intervalele de frecvență în BAR_COUNT bare, mai dese spre bas (scară logaritmică)
    const maxBin = Math.min(120, data.length - 1);
    const edges: number[] = [];
    for (let i = 0; i <= BAR_COUNT; i++) {
      edges.push(Math.max(1, Math.round(Math.pow(maxBin, i / BAR_COUNT))));
    }

    const tick = () => {
      if (IS_IOS) syncShadow();
      const analyser = analyserRef.current; // pe iPhone apare abia după prima atingere
      if (isWatched() && analyser) {
        analyser.getByteFrequencyData(data);

        // primele 4 intervale: aproximativ 0-340 Hz (bas)
        const bass = (data[0] + data[1] + data[2] + data[3]) / 4 / 255;
        baseline = baseline * 0.97 + bass * 0.03;
        const hit = Math.max(0, bass - baseline) * 3.2;
        envelope = Math.max(hit, envelope * 0.86);
        setLevel(Math.min(1, envelope));

        for (let i = 0; i < BAR_COUNT; i++) {
          const from = edges[i];
          const to = Math.max(from + 1, edges[i + 1]);
          let sum = 0;
          for (let j = from; j < to; j++) sum += data[j];
          const v = sum / (to - from) / 255;
          bars[i] = Math.max(v, bars[i] * 0.85);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  // La altă piesă, copia mută se resincronizează imediat
  useEffect(() => {
    lastSync.current = 0;
  }, [track.id]);

  // Aplică volumul pe elementul audio (și la schimbarea piesei)
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = muted ? 0 : volume;
  }, [volume, muted, track.id]);

  useEffect(() => {
    try {
      localStorage.setItem("volume", String(volume));
    } catch {
      /* ignorăm */
    }
  }, [volume]);

  // Repetă aceeași piesă (de ex. repeat all cu o singură piesă)
  const lastTick = useRef(replayTick);
  useEffect(() => {
    if (lastTick.current !== replayTick) {
      lastTick.current = replayTick;
      restart();
    }
  }, [replayTick]);

  // Taste rapide: Spațiu, săgeți stânga/dreapta și sus/jos, M, N (următoarea), P (anterioara)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return; // lăsăm scurtăturile browserului în pace
      const t = e.target as HTMLElement;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName) || t.isContentEditable) return;
      if (!audioRef.current) return;

      switch (e.code) {
        case "Space":
          if (t.tagName === "BUTTON") return; // butonul focusat reacționează singur
          e.preventDefault();
          actions.current.toggle();
          break;
        case "ArrowRight":
          actions.current.seekBy(5);
          break;
        case "ArrowLeft":
          actions.current.seekBy(-5);
          break;
        case "ArrowUp":
          e.preventDefault();
          setMuted(false);
          setVolume((v) => Math.min(1, +(v + 0.05).toFixed(2)));
          break;
        case "ArrowDown":
          e.preventDefault();
          setVolume((v) => Math.max(0, +(v - 0.05).toFixed(2)));
          break;
        case "KeyM":
          setMuted((m) => !m);
          break;
        case "KeyN":
          actions.current.next();
          break;
        case "KeyP":
          actions.current.prev();
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Media Session: sistemul de operare afișează piesa care cântă și răspunde la tastele media
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const cover = coverUrl(track);
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist ?? "Artist necunoscut",
      album: "Music App",
      artwork: cover ? [{ src: cover, sizes: "512x512" }] : [],
    });
  }, [track.id, track.title, track.artist, track.coverPath]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    const set = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        /* acțiune nesuportată de acest browser */
      }
    };
    set("play", () => actions.current.play());
    set("pause", () => actions.current.pause());
    set("previoustrack", () => actions.current.prev());
    set("nexttrack", () => actions.current.next());
    // Pe iPhone, dacă oferim „±10 secunde", ecranul de blocare le arată în locul butoanelor
    // anterioara/următoarea. Acolo le lăsăm deoparte; bara de progres se poate trage în continuare.
    if (IS_IOS) {
      set("seekbackward", null);
      set("seekforward", null);
    } else {
      set("seekbackward", (d) => actions.current.seekBy(-(d.seekOffset ?? 10)));
      set("seekforward", (d) => actions.current.seekBy(d.seekOffset ?? 10));
    }
    set("seekto", (d) => {
      if (d.seekTime != null) actions.current.seekTo(d.seekTime);
    });
    return () => {
      MEDIA_ACTIONS.forEach((a) => set(a, null));
      ms.metadata = null;
      ms.playbackState = "none";
    };
  }, []);

  useEffect(() => {
    if ("mediaSession" in navigator) {
      navigator.mediaSession.playbackState = playing ? "playing" : "paused";
    }
  }, [playing]);

  const updatePosition = (audio: HTMLAudioElement) => {
    if (!("mediaSession" in navigator) || !isFinite(audio.duration) || audio.duration <= 0) return;
    try {
      navigator.mediaSession.setPositionState({
        duration: audio.duration,
        position: Math.min(audio.currentTime, audio.duration),
        playbackRate: audio.playbackRate,
      });
    } catch {
      /* ignorăm */
    }
  };

  const handleEnded = () => {
    if (repeat === "one") {
      restart();
      return;
    }
    setPlayState(false);
    onNext();
  };

  // ---------- Bara de progres: hover, click și tragere ----------

  const fractionAt = (clientX: number) => {
    const bar = barRef.current;
    if (!bar) return 0;
    const rect = bar.getBoundingClientRect();
    return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  };

  const onBarPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!duration) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setScrubFraction(fractionAt(e.clientX));
  };

  const onBarPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const f = fractionAt(e.clientX);
    if (e.pointerType === "mouse") setHoverFraction(f);
    if (scrubFraction !== null) setScrubFraction(f);
  };

  const onBarPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (scrubFraction === null) return;
    const f = fractionAt(e.clientX);
    if (audioRef.current && duration) {
      audioRef.current.currentTime = f * duration;
      setCurrentTime(f * duration);
    }
    setScrubFraction(null);
  };

  const onBarKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      e.stopPropagation(); // nu dublăm tastele globale ale playerului
      actions.current.seekBy(e.key === "ArrowRight" ? 5 : -5);
    }
  };

  // Cât timp tragi, bara și timpul arată poziția de sub deget / mouse
  const shownFraction =
    scrubFraction !== null ? scrubFraction : duration ? Math.min(1, currentTime / duration) : 0;
  const shownTime = scrubFraction !== null ? scrubFraction * duration : currentTime;
  const tooltipFraction = scrubFraction ?? hoverFraction;

  const shownVolume = muted ? 0 : volume;

  return (
    <div className="spotify-bottom-player">
      <div className="player-left-info">
        <Cover key={track.id + (track.coverPath ?? "")} track={track} className="player-cover" />
        <div style={{ overflow: "hidden" }}>
          <div style={{ fontWeight: 600, fontSize: 14, color: "var(--text-h)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {track.title}
          </div>
          <div style={{ fontSize: 12, color: "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            <ArtistLinks artist={track.artist} onArtistClick={onArtistClick} />
          </div>
        </div>
      </div>

      <div className="player-center-controls">
        <div className="player-buttons">
          <button
            onClick={onToggleShuffle}
            className={`control-btn ${shuffle ? "active" : ""}`}
            title={shuffle ? "Shuffle: pornit" : "Shuffle: oprit"}
          >
            <ShuffleIcon />
          </button>
          <button onClick={handlePrev} className="control-btn" title="Piesa anterioară (P)" aria-label="Piesa anterioară">
            <PrevIcon size={18} />
          </button>
          <button
            onClick={togglePlayPause}
            className="play-pause-btn"
            title={playing ? "Pauză" : "Play"}
            aria-label={playing ? "Pauză" : "Play"}
          >
            {playing ? <PauseIcon size={20} /> : <PlayIcon size={20} />}
          </button>
          <button onClick={onNext} className="control-btn" title="Piesa următoare (N)" aria-label="Piesa următoare">
            <NextIcon size={18} />
          </button>
          <button
            onClick={onCycleRepeat}
            className={`control-btn ${repeat !== "off" ? "active" : ""}`}
            title={
              repeat === "off" ? "Repeat: oprit" : repeat === "all" ? "Repeat: toată lista" : "Repeat: o piesă"
            }
          >
            <span className="repeat-wrap">
              <RepeatIcon />
              {repeat === "one" && <span className="repeat-badge">1</span>}
            </span>
          </button>
        </div>

        <div className="player-progress-container">
          <span>{formatTime(shownTime)}</span>
          <div
            ref={barRef}
            className={`progress-bar ${scrubFraction !== null ? "scrubbing" : ""}`}
            role="slider"
            tabIndex={0}
            aria-label="Poziția în piesă"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration || 0)}
            aria-valuenow={Math.round(shownTime)}
            aria-valuetext={`${formatTime(shownTime)} din ${formatTime(duration)}`}
            onPointerDown={onBarPointerDown}
            onPointerMove={onBarPointerMove}
            onPointerUp={onBarPointerUp}
            onPointerCancel={() => setScrubFraction(null)}
            onPointerLeave={() => setHoverFraction(null)}
            onKeyDown={onBarKeyDown}
          >
            <div className="progress-filled" style={{ width: `${shownFraction * 100}%` }} />
            <div className="progress-thumb" style={{ left: `${shownFraction * 100}%` }} />
            {tooltipFraction !== null && duration > 0 && (
              <div className="progress-tooltip" style={{ left: `${tooltipFraction * 100}%` }}>
                {formatTime(tooltipFraction * duration)}
              </div>
            )}
          </div>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      <div className="player-right">
        <button
          onClick={() => setMuted((m) => !m)}
          className="control-btn"
          title={muted ? "Activează sunetul (M)" : "Oprește sunetul (M)"}
        >
          <VolumeIcon level={shownVolume} />
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={shownVolume}
          onChange={(e) => {
            setMuted(false);
            setVolume(Number(e.target.value));
          }}
          className="volume-slider"
          style={{ ["--v" as string]: `${shownVolume * 100}%` }}
          title={`Volum: ${Math.round(shownVolume * 100)}%`}
        />
      </div>

      <audio
        id="main-audio"
        ref={audioRef}
        autoPlay
        crossOrigin="anonymous"
        src={streamUrl(track.id)}
        onPlay={() => {
          ensureAudioGraph();
          setPlayState(true);
        }}
        onPause={() => setPlayState(false)}
        onTimeUpdate={() => {
          const audio = audioRef.current;
          if (audio) {
            setCurrentTime(audio.currentTime);
            setDuration(audio.duration);
            updatePosition(audio);
          }
        }}
        onLoadedMetadata={() => {
          const audio = audioRef.current;
          if (audio) setDuration(audio.duration);
        }}
        onEnded={handleEnded}
        style={{ display: "none" }}
      />
    </div>
  );
}