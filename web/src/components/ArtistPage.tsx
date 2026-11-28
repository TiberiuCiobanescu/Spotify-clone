import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import "./ArtistPage.css";
import {
  artistImageUrl,
  claimArtist,
  deleteArtistImage,
  getArtistProfile,
  getPopularTracks,
  notifyArtistUpdated,
  updateArtistBio,
  updateBannerPosition,
  uploadArtistImage,
  type ArtistImageKind,
  type ArtistProfile,
  type PopularTrack,
} from "../api";
import type { Track } from "../types";
import Cover from "./Cover";
import { ArrowLeftIcon, ChevronDownIcon, ChevronUpIcon, CloseIcon, EditIcon, EqualizerIcon, ImageIcon, PlayIcon, TrashIcon, UploadIcon } from "./Icons";

type Props = {
  name: string;
  trackCount: number;
  canPlay: boolean;
  onBack: () => void;
  onPlay: () => void;
  children: ReactNode; // lista de piese
  // pentru „Populare" (dacă lipsesc, secțiunea nu apare)
  tracks?: Track[];
  currentId?: number | null;
  isPlaying?: boolean;
  onPlayTrack?: (track: Track) => void;
};

const MAX_BIO = 1000;

// Culoare stabilă calculată din nume, pentru artiștii fără poză
const hue = (text: string) => {
  let h = 0;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
};

const formatDuration = (s: number | null | undefined) =>
  s == null ? "" : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

// 1 ascultare, 5 ascultări, 20 de ascultări
const countPlays = (n: number) => {
  if (n === 1) return "1 ascultare";
  const rest = n % 100;
  const num = n.toLocaleString("ro-RO");
  return rest === 0 || rest >= 20 ? `${num} de ascultări` : `${num} ascultări`;
};

const countTracks = (n: number) => {
  if (n === 1) return "1 piesă";
  const rest = n % 100;
  return rest === 0 || rest >= 20 ? `${n} de piese` : `${n} piese`;
};

// Insigna albastră de la „Artist verificat"
function VerifiedBadge() {
  return (
    <svg className="artist-verified-badge" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#3d91f4"
        d="M12 1.8l2.4 1.9 3-.3 1 2.9 2.7 1.4-.6 3 1.6 2.6-2.2 2.1-.1 3.1-3 .6-1.7 2.6-2.8-1.2-2.9 1.2-1.7-2.6-3-.6-.1-3.1L1.9 13.3l1.6-2.6-.6-3 2.7-1.4 1-2.9 3 .3z"
      />
      <path d="M8 12.3l2.7 2.7L16.2 9.5" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Fereastră peste pagină: pe telefon urcă de jos, pe calculator e în mijloc
function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // createPortal pune fereastra direct în <body>, nu în zona care se derulează.
  // Altfel fereastra rămâne prinsă în acea zonă și se taie jos.
  return createPortal(
    <div className="artist-modal-backdrop" onClick={onClose}>
      <div className="artist-modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="artist-modal-head">
          <h2>{title}</h2>
          <button className="artist-icon-btn" onClick={onClose} aria-label="Închide">
            <CloseIcon size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}

export default function ArtistPage({
  name,
  trackCount,
  canPlay,
  onBack,
  onPlay,
  children,
  tracks = [],
  currentId = null,
  isPlaying = false,
  onPlayTrack,
}: Props) {
  const [profile, setProfile] = useState<ArtistProfile | null>(null);
  const [popular, setPopular] = useState<PopularTrack[]>([]);
  const [coverLowRes, setCoverLowRes] = useState(false);
  const [editing, setEditing] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [bioOpen, setBioOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setProfile(null);
    setBioOpen(false);
    setEditing(false);
    setPopular([]);
    setCoverLowRes(false);
    setPhotoRetry(0);
    getArtistProfile(name)
      .then((p) => !cancelled && setProfile(p))
      .catch(() => {});
    getPopularTracks(name, 30).then((list) => !cancelled && setPopular(list));
    return () => {
      cancelled = true;
    };
  }, [name]);

  const displayName = profile?.name ?? name;
  const h = hue(displayName.toLowerCase());
  const id = profile?.id ?? null;
  // Dacă poza nu se încarcă (de ex. serverul tocmai repornește), mai încercăm de câteva ori,
  // cu o adresă puțin schimbată, ca telefonul să n-o ia din memoria lui.
  const [photoRetry, setPhotoRetry] = useState(0);
  const photo =
    id !== null && profile?.hasPhoto
      ? artistImageUrl(id, "photo", profile.version) + (photoRetry > 0 ? `&r=${photoRetry}` : "")
      : null;
  const retryPhoto = () => {
    if (photoRetry < 4) window.setTimeout(() => setPhotoRetry((n) => n + 1), 1500 * (photoRetry + 1));
  };

  const fallback = `linear-gradient(135deg, hsl(${h} 55% 38%), hsl(${(h + 50) % 360} 60% 16%))`;

  const showClaim = profile && profile.claimable && !profile.canEdit && profile.claimStatus !== "PENDING";
  const pending = profile?.claimStatus === "PENDING" && profile.claimable;

  // Pe telefon, cât timp ești sus pe pagină, bara de sus devine transparentă și stă peste poză
  // (ca în aplicația Spotify). Când derulezi mai jos, își recapătă fundalul.
  useEffect(() => {
    const shell = document.querySelector(".shell");
    const view = document.querySelector(".main-view");
    if (!shell || !view) return;
    const update = () => shell.classList.toggle("artist-top", view.scrollTop < 220);
    update();
    view.addEventListener("scroll", update, { passive: true });
    return () => {
      view.removeEventListener("scroll", update);
      shell.classList.remove("artist-top");
    };
  }, []);

  // Pe telefon, coperta trebuie să ocupe exact lățimea ecranului, de la o margine la alta.
  // O măsurăm și o potrivim, ca să nu depindem de marginile puse de alte stiluri.
  const heroRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const fit = () => {
      const hero = heroRef.current;
      const view = document.querySelector(".main-view");
      if (!hero || !view) return;
      const ambient = hero.parentElement?.querySelector<HTMLElement>(".artist-ambient");

      // pornim de la ce spune CSS-ul, apoi potrivim
      hero.style.marginLeft = "";
      hero.style.marginTop = "";
      hero.style.width = "";
      hero.style.height = "";
      hero.style.removeProperty("--hero-gutter");
      if (ambient) ambient.style.cssText = "";

      const h = hero.getBoundingClientRect();
      const v = view.getBoundingClientRect();
      const css = getComputedStyle(hero);
      const gutter = h.left - v.left; // cât de departe e coperta de marginea din stânga
      // toată lățimea zonei, inclusiv sub bara de derulare (care e subțire și stă peste conținut)
      const fullWidth = (view as HTMLElement).offsetWidth;
      const rightGap = v.left + fullWidth - h.right;
      const above = h.top - v.top + view.scrollTop; // cât spațiu e deasupra ei (bara de sus)

      // 1. de la o margine la alta a zonei din mijloc
      hero.style.marginLeft = `${(parseFloat(css.marginLeft) || 0) - gutter}px`;
      hero.style.width = `${fullWidth}px`;

      // 2. până sus de tot, sub bara cu contul (care devine transparentă peste poză)
      if (above > 1) {
        hero.style.marginTop = `${(parseFloat(css.marginTop) || 0) - above}px`;
        hero.style.height = `${h.height + above}px`;
      }

      // 3. textul de pe copertă stă aliniat cu restul paginii
      if (window.innerWidth > 860 && gutter > 0) hero.style.setProperty("--hero-gutter", `${gutter}px`);

      // 4. lumina din spate acoperă tot, la fel ca poza
      if (ambient) {
        ambient.style.left = `${-gutter}px`;
        ambient.style.right = `${-rightGap}px`;
        if (above > 1) ambient.style.top = `${-above}px`;
      }
    };
    fit();
    // pagina apare cu o mică animație; măsurăm din nou după ce s-a terminat
    const t1 = window.setTimeout(fit, 120);
    const t2 = window.setTimeout(fit, 600);
    window.addEventListener("resize", fit);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener("resize", fit);
    };
  }, [profile]);

  // toate ascultările pieselor lui în ultimele 30 de zile
  const monthlyPlays = popular.reduce((sum, p) => sum + p.plays, 0);

  const updated = (p: ArtistProfile) => {
    setProfile(p);
    notifyArtistUpdated();
  };

  return (
    <div className="artist-page">
      {/* Lumina din spatele paginii: poza artistului, foarte încețoșată, care se stinge în jos */}
      {photo && (
        <div className="artist-ambient" aria-hidden="true">
          <img src={photo} alt="" />
        </div>
      )}

      {/* ---------- Coperta: poza de profil a artistului, pe toată lățimea ---------- */}
      <header ref={heroRef} className={`artist-hero ${photo ? "has-banner" : ""}`}>
        <div className="artist-hero-bg" style={{ background: fallback }}>
          {photo && coverLowRes && <img src={photo} alt="" className="artist-hero-img blurred" />}
          {photo && (
            <img
              src={photo}
              alt=""
              className={`artist-hero-img ${coverLowRes ? "contained" : ""}`}
              style={coverLowRes ? undefined : { objectPosition: `center ${profile?.bannerPosition ?? 50}%` }}
              onError={retryPhoto}
              onLoad={(e) => {
                // Poza e mai mică decât coperta? Atunci n-o mai întindem (ar ieși pixelată):
                // o punem în dreapta la mărimea ei, iar restul se umple cu aceeași poză, încețoșată.
                const img = e.currentTarget;
                const box = img.closest(".artist-hero");
                if (box) setCoverLowRes(img.naturalWidth < box.clientWidth * 0.85);
              }}
            />
          )}
        </div>
        <div className="artist-hero-shade" />

        <button className="artist-back" onClick={onBack} aria-label="Înapoi">
          <ArrowLeftIcon size={18} />
        </button>

        <div className="artist-hero-content">
          {/* fără poză: cerc colorat cu inițiala (cu poză, poza e chiar coperta) */}
          {!photo && (
            <div className="artist-photo" style={{ background: fallback }}>
              <span>{displayName.charAt(0).toUpperCase()}</span>
            </div>
          )}
          <div className="artist-hero-text">
            {profile?.verified ? (
              <div className="artist-label verified">
                <VerifiedBadge />
                Artist verificat
              </div>
            ) : (
              <div className="artist-label">Artist</div>
            )}
            <h1 className="artist-name">{displayName}</h1>
            <p className="artist-count">
              {countTracks(trackCount)}
              {monthlyPlays > 0 && (
                <>
                  <span className="artist-dot">·</span>
                  {countPlays(monthlyPlays)} luna aceasta
                </>
              )}
            </p>
          </div>
        </div>
      </header>

      {/* ---------- Butoanele ---------- */}
      <div className="artist-actions">
        {canPlay && (
          <button className="artist-play" onClick={onPlay} title="Redă piesele artistului" aria-label="Redă piesele artistului">
            <PlayIcon size={24} />
          </button>
        )}
        {profile?.canEdit && id !== null && (
          <button className="artist-outline-btn" onClick={() => setEditing(true)}>
            <EditIcon size={15} />
            Editează profilul
          </button>
        )}
        {showClaim && (
          <button className="artist-outline-btn" onClick={() => setClaiming(true)}>
            Revendică pagina
          </button>
        )}
        {pending && <span className="artist-pill">Cerere în așteptare</span>}
      </div>

      {showClaim && profile?.claimStatus === "REJECTED" && (
        <p className="artist-note">Cererea ta anterioară a fost respinsă. Poți trimite una nouă, cu mai multe detalii.</p>
      )}

      {/* ---------- Populare: cele mai ascultate în ultimele 30 de zile ---------- */}
      {onPlayTrack && (
        <PopularList popular={popular} tracks={tracks} currentId={currentId} isPlaying={isPlaying} onPlay={onPlayTrack} />
      )}

      <h2 className="artist-section">Toate piesele</h2>
      {children}

      {/* ---------- Despre (sub piese, ca la Spotify) ---------- */}
      {profile && (profile.bio || profile.canEdit) && (
        <section className="artist-about">
          <h2 className="artist-section">Despre</h2>

          {profile.bio ? (
            <button className="artist-about-card" onClick={() => setBioOpen(true)} aria-label={`Despre ${displayName}`}>
              <div className="artist-about-media" style={{ background: fallback }}>
                {photo ? <img src={photo} alt="" loading="lazy" /> : <span>{displayName.charAt(0).toUpperCase()}</span>}
              </div>
              <div className="artist-about-body">
                <div className="artist-about-name">
                  {displayName}
                  {profile.verified && <VerifiedBadge />}
                </div>
                <div className="artist-about-meta">
                  {profile.verified ? "Artist verificat" : "Artist"} · {countTracks(trackCount)}
                </div>
                <p className="artist-bio">{profile.bio.replace(/\s*\n+\s*/g, " ")}</p>
                <span className="artist-more">Citește tot</span>
              </div>
            </button>
          ) : (
            <div className="artist-about-empty">
              <p>Pagina nu are încă o descriere. Câteva rânduri despre artist o fac să arate completă.</p>
              {id !== null && (
                <button className="artist-outline-btn" onClick={() => setEditing(true)}>
                  <EditIcon size={15} />
                  Adaugă o descriere
                </button>
              )}
            </div>
          )}
        </section>
      )}

      {editing && profile && id !== null && (
        <EditDialog profile={profile} id={id} photo={photo} fallback={fallback} onChange={updated} onClose={() => setEditing(false)} />
      )}

      {bioOpen && profile?.bio && (
        <AboutDialog
          name={displayName}
          bio={profile.bio}
          verified={profile.verified}
          photo={photo}
          fallback={fallback}
          trackCount={trackCount}
          onClose={() => setBioOpen(false)}
        />
      )}

      {claiming && profile && (
        <ClaimDialog
          name={displayName}
          onClose={() => setClaiming(false)}
          onSent={() => {
            setClaiming(false);
            setProfile({ ...profile, claimStatus: "PENDING" });
          }}
        />
      )}
    </div>
  );
}

/* ---------- Populare ---------- */

type PopularProps = {
  popular: PopularTrack[];
  tracks: Track[];
  currentId: number | null;
  isPlaying: boolean;
  onPlay: (track: Track) => void;
};

function PopularList({ popular, tracks, currentId, isPlaying, onPlay }: PopularProps) {
  const [showAll, setShowAll] = useState(false);

  // potrivim id-urile de la server cu piesele pe care le are deja aplicația
  const byId = new Map(tracks.map((t) => [t.id, t]));
  const rows = popular
    .map((p) => ({ track: byId.get(p.trackId), plays: p.plays }))
    .filter((r): r is { track: Track; plays: number } => !!r.track && !!r.track.filePath);

  if (rows.length === 0) return null;
  const shown = showAll ? rows.slice(0, 10) : rows.slice(0, 5);

  return (
    <section className="artist-popular">
      <div className="artist-popular-head">
        <h2 className="artist-section">Populare</h2>
        <span className="artist-popular-period">ultimele 30 de zile</span>
      </div>

      <ol className="popular-list">
        {shown.map(({ track, plays }, i) => {
          const active = track.id === currentId;
          return (
            <li key={track.id}>
              <button className={`popular-row ${active ? "active" : ""}`} onClick={() => onPlay(track)} title={`Redă ${track.title}`}>
                <span className="popular-rank">
                  {active && isPlaying ? (
                    <EqualizerIcon size={15} title="Cântă acum" />
                  ) : (
                    <>
                      <span className="popular-num">{i + 1}</span>
                      <span className="popular-play">
                        <PlayIcon size={15} />
                      </span>
                    </>
                  )}
                </span>
                <span className="popular-cover">
                  <Cover track={track} />
                </span>
                <span className="popular-info">
                  <span className="popular-title">{track.title}</span>
                  <span className="popular-plays-mobile">{countPlays(plays)}</span>
                </span>
                <span className="popular-plays" title={countPlays(plays)}>
                  {plays.toLocaleString("ro-RO")}
                </span>
                <span className="popular-duration">{formatDuration(track.durationSeconds)}</span>
              </button>
            </li>
          );
        })}
      </ol>

      {rows.length > 5 && (
        <button className="artist-text-link" onClick={() => setShowAll((v) => !v)}>
          {showAll ? "Arată mai puține" : "Vezi mai multe"}
        </button>
      )}
    </section>
  );
}

/* ---------- Textul întreg de la „Despre" ---------- */

type AboutProps = {
  name: string;
  bio: string;
  verified: boolean;
  photo: string | null;
  fallback: string;
  trackCount: number;
  onClose: () => void;
};

// Poza ocupă toată partea de sus, numele stă peste ea, iar textul vine dedesubt, pe paragrafe
function AboutDialog({ name, bio, verified, photo, fallback, trackCount, onClose }: AboutProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const paragraphs = bio.split(/\n\s*\n|\n/).map((p) => p.trim()).filter(Boolean);

  return createPortal(
    <div className="artist-modal-backdrop about" onClick={onClose}>
      <div className="about-dialog" role="dialog" aria-modal="true" aria-label={`Despre ${name}`} onClick={(e) => e.stopPropagation()}>
        <div className="about-dialog-hero" style={{ background: fallback }}>
          {photo ? <img src={photo} alt="" /> : <span className="about-dialog-initial">{name.charAt(0).toUpperCase()}</span>}
          <div className="about-dialog-shade" />
          <button className="about-dialog-close" onClick={onClose} aria-label="Închide">
            <CloseIcon size={18} />
          </button>
          <div className="about-dialog-title">
            <div className="about-dialog-label">
              {verified && <VerifiedBadge />}
              {verified ? "Artist verificat" : "Artist"}
            </div>
            <h2>{name}</h2>
          </div>
        </div>

        <div className="about-dialog-body">
          <div className="about-dialog-stats">
            <div>
              <strong>{trackCount}</strong>
              <span>{trackCount === 1 ? "piesă" : "piese"} în aplicație</span>
            </div>
          </div>
          {paragraphs.map((p, i) => (
            <p key={i} className={i === 0 ? "lead" : undefined}>
              {p}
            </p>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ---------- Poziția bannerului ---------- */

// Previzualizarea bannerului: tragi poza în sus sau în jos (cu mouse-ul sau cu degetul)
// și alegi ce parte se vede. Când dai drumul, poziția se salvează.
function BannerPositioner({
  src,
  position,
  onSave,
  loading,
}: {
  src: string;
  position: number;
  onSave: (pos: number) => void;
  loading: boolean;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [pos, setPos] = useState(position);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ startY: number; startPos: number; overflow: number } | null>(null);

  useEffect(() => setPos(position), [position, src]);

  // câți pixeli din poză rămân ascunși (sus + jos) în chenarul de previzualizare
  const hiddenHeight = () => {
    const box = boxRef.current;
    const img = imgRef.current;
    if (!box || !img || !img.naturalWidth) return 0;
    const { width, height } = box.getBoundingClientRect();
    const shownHeight = (width / img.naturalWidth) * img.naturalHeight;
    return Math.max(0, shownHeight - height);
  };

  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const overflow = hiddenHeight();
    if (overflow < 2 || loading) return; // poza încape toată, nu avem ce muta
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { startY: e.clientY, startPos: pos, overflow };
    setDragging(true);
  };

  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    // tragi în jos → vezi mai mult din partea de sus a pozei
    const next = d.startPos - ((e.clientY - d.startY) / d.overflow) * 100;
    setPos(Math.max(0, Math.min(100, next)));
  };

  const onUp = () => {
    if (!drag.current) return;
    const changed = Math.round(drag.current.startPos) !== Math.round(pos);
    drag.current = null;
    setDragging(false);
    if (changed) onSave(pos);
  };

  return (
    <div
      ref={boxRef}
      className={`artist-edit-banner positioner ${dragging ? "dragging" : ""}`}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <img ref={imgRef} src={src} alt="" draggable={false} style={{ objectPosition: `center ${pos}%` }} />
      <span className="positioner-hint" aria-hidden="true">
        <ChevronUpIcon size={14} />
        Trage
        <ChevronDownIcon size={14} />
      </span>
      {loading && <div className="artist-edit-loading">Se încarcă...</div>}
    </div>
  );
}

/* ---------- Revendicare ---------- */

function ClaimDialog({ name, onClose, onSent }: { name: string; onClose: () => void; onSent: () => void }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    setBusy(true);
    setError(null);
    const err = await claimArtist(name, message);
    setBusy(false);
    if (err) setError(err);
    else onSent();
  };

  return (
    <Modal title={`Ești ${name}?`} onClose={onClose}>
      <p className="artist-modal-text">
        Trimite o cerere și, după ce e aprobată, pagina va avea insigna de artist verificat. Vei putea schimba poza de
        profil, bannerul și descrierea.
      </p>
      <label className="artist-field">
        <span>Cum putem verifica că ești tu? (opțional)</span>
        <textarea
          className="spotify-input artist-textarea"
          rows={4}
          maxLength={500}
          placeholder="De exemplu un link spre Instagram sau YouTube"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          disabled={busy}
        />
      </label>
      {error && <p className="artist-error">{error}</p>}
      <div className="artist-modal-actions">
        <button className="artist-text-btn" onClick={onClose} disabled={busy}>
          Anulează
        </button>
        <button className="spotify-btn-primary" onClick={send} disabled={busy}>
          {busy ? "Se trimite..." : "Trimite cererea"}
        </button>
      </div>
    </Modal>
  );
}

/* ---------- Editare profil ---------- */

type EditProps = {
  profile: ArtistProfile;
  id: number;
  photo: string | null;
  fallback: string;
  onChange: (p: ArtistProfile) => void;
  onClose: () => void;
};

function EditDialog({ profile, id, photo, fallback, onChange, onClose }: EditProps) {
  const [bio, setBio] = useState(profile.bio ?? "");
  const [busy, setBusy] = useState<string | null>(null); // ce se încarcă acum
  const [error, setError] = useState<string | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);

  const pick = async (kind: ArtistImageKind, file: File | undefined) => {
    if (!file) return;
    setError(null);
    setBusy(kind);
    const result = await uploadArtistImage(id, kind, file);
    setBusy(null);
    if (typeof result === "string") setError(result);
    else onChange(result);
  };

  const remove = async (kind: ArtistImageKind) => {
    setError(null);
    setBusy(kind);
    const result = await deleteArtistImage(id, kind);
    setBusy(null);
    if (result) onChange(result);
    else setError("Nu am putut șterge poza.");
  };

  const bioChanged = bio.trim() !== (profile.bio ?? "");

  // Salvează descrierea (dacă s-a schimbat) și închide fereastra.
  // Pozele se salvează deja în momentul în care le alegi.
  const saveAndClose = async () => {
    if (!bioChanged) {
      onClose();
      return;
    }
    setError(null);
    setBusy("bio");
    const result = await updateArtistBio(id, bio);
    setBusy(null);
    if (!result) {
      setError("Nu am putut salva descrierea.");
      return;
    }
    onChange(result);
    onClose();
  };

  const fileInput = (kind: ArtistImageKind, ref: RefObject<HTMLInputElement | null>) => (
    <input
      ref={ref}
      type="file"
      accept="image/jpeg,image/png,image/webp"
      hidden
      onChange={(e) => {
        pick(kind, e.target.files?.[0]);
        e.target.value = "";
      }}
    />
  );

  return (
    <Modal title="Editează profilul" onClose={onClose}>
      {/* Poza artistului (e și coperta paginii) */}
      <div className="artist-edit-block">
        <div className="artist-edit-label">Poza artistului</div>
        {photo ? (
          <BannerPositioner
            src={photo}
            position={profile.bannerPosition ?? 50}
            onSave={async (pos) => {
              const result = await updateBannerPosition(id, pos);
              if (result) onChange(result);
              else setError("Nu am putut salva poziția pozei.");
            }}
            loading={busy === "photo"}
          />
        ) : (
          <div className="artist-edit-banner" style={{ background: fallback }}>
            <ImageIcon size={26} />
            {busy === "photo" && <div className="artist-edit-loading">Se încarcă...</div>}
          </div>
        )}
        <div className="artist-edit-row">
          <button className="artist-outline-btn small" onClick={() => photoInput.current?.click()} disabled={busy !== null}>
            <UploadIcon size={15} />
            {photo ? "Schimbă poza" : "Adaugă poză"}
          </button>
          {photo && (
            <button className="artist-icon-btn" onClick={() => remove("photo")} disabled={busy !== null} aria-label="Șterge poza" title="Șterge poza">
              <TrashIcon size={16} />
            </button>
          )}
        </div>
        <p className="artist-hint">
          {photo
            ? "Apare sus, pe toată lățimea paginii, și în cercurile de pe Acasă. Trage poza în sus sau în jos ca să alegi ce se vede."
            : "Apare sus, pe toată lățimea paginii, și în cercurile de pe Acasă. Cel mai bine arată o poză mare, de cel puțin 1500 px lățime. Maxim 8 MB."}
        </p>
        {fileInput("photo", photoInput)}
      </div>

      {/* Descriere */}
      <div className="artist-edit-block">
        <label className="artist-field">
          <span className="artist-edit-label">Despre</span>
          <textarea
            className="spotify-input artist-textarea"
            rows={5}
            maxLength={MAX_BIO}
            placeholder="Câteva rânduri despre tine și muzica ta"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            disabled={busy === "bio"}
          />
        </label>
        <div className="artist-edit-row between">
          <span className="artist-hint">
            {bio.length} / {MAX_BIO}
          </span>
          <button className="spotify-btn-primary" onClick={saveAndClose} disabled={busy !== null}>
            {busy === "bio" ? "Se salvează..." : bioChanged ? "Salvează" : "Gata"}
          </button>
        </div>
      </div>

      {error && <p className="artist-error">{error}</p>}
    </Modal>
  );
}