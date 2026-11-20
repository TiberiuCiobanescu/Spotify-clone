import { useState } from "react";
import { addTrack, analyzeMp3 } from "../api";

type Props = { onAdded: () => void };

const formatDuration = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export default function AddTrackForm({ onAdded }: Props) {
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [hasEmbeddedCover, setHasEmbeddedCover] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  // Când alegi MP3-ul, completăm singuri titlul, artistul și durata
  const handleFile = async (f: File | null) => {
    setFile(f);
    setDuration(null);
    setHasEmbeddedCover(false);
    if (!f) return;

    setMessage("Citesc informațiile din fișier...");
    const info = await analyzeMp3(f);
    setMessage("");

    // dacă nu există etichetă de titlu, folosim numele fișierului
    const fallbackTitle = f.name.replace(/\.mp3$/i, "");
    setTitle((current) => (current.trim() ? current : info?.title ?? fallbackTitle));
    if (info?.artist) setArtist((current) => (current.trim() ? current : info.artist ?? ""));
    setDuration(info?.durationSeconds ?? null);
    setHasEmbeddedCover(info?.hasCover ?? false);
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      setMessage("Titlul este obligatoriu.");
      return;
    }
    if (!file) {
      setMessage("Alege un fișier MP3.");
      return;
    }
    setBusy(true);
    setMessage("Se încarcă...");

    const error = await addTrack(title, artist, file, cover, duration);
    setBusy(false);
    if (error) {
      setMessage(error);
      return;
    }

    setTitle("");
    setArtist("");
    setFile(null);
    setCover(null);
    setDuration(null);
    setHasEmbeddedCover(false);
    setMessage("");
    onAdded();
  };

  const label = { display: "block", fontSize: 13, color: "var(--text)", marginBottom: 6 } as const;

  return (
    <div className="spotify-form-card">
      <h2 style={{ fontSize: "20px", marginBottom: "16px" }}>Încărcare Piesă Nouă</h2>

      <label style={label}>Fișier audio (MP3)</label>
      <input
        type="file"
        accept=".mp3,audio/mpeg"
        onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
        style={{ marginBottom: "6px", color: "var(--text)" }}
      />
      {file && (
        <p style={{ margin: "0 0 16px", fontSize: 13, color: "var(--text)" }}>
          {duration !== null && <>Durată: {formatDuration(duration)}</>}
          {hasEmbeddedCover && <> • Poza de copertă a fost găsită în fișier</>}
        </p>
      )}

      <input
        placeholder="Titlul piesei..."
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="spotify-input"
      />
      <input
        placeholder="Numele artistului..."
        value={artist}
        onChange={(e) => setArtist(e.target.value)}
        className="spotify-input"
      />

      <label style={label}>
        Poză de copertă (opțional, JPG, PNG sau WebP)
        {hasEmbeddedCover && " — fișierul are deja una; o folosim dacă nu alegi alta"}
      </label>
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => setCover(e.target.files?.[0] ?? null)}
        style={{ marginBottom: "16px", color: "var(--text)" }}
      />

      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        <button onClick={handleSubmit} disabled={busy} className="spotify-btn-primary">
          Încarcă în Librărie
        </button>
        {message && <span style={{ fontSize: "14px", color: "var(--text)" }}>{message}</span>}
      </div>
    </div>
  );
}