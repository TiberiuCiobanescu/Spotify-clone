import { useState } from "react";
import { addTrack } from "../api";

type Props = { onAdded: () => void };

export default function AddTrackForm({ onAdded }: Props) {
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [message, setMessage] = useState("");

  const handleSubmit = async () => {
    if (!title.trim()) {
      setMessage("Titlul este obligatoriu.");
      return;
    }
    if (!file) {
      setMessage("Alege un fișier MP3.");
      return;
    }
    setMessage("Se încarcă...");

    const error = await addTrack(title, artist, file, cover);
    if (error) {
      setMessage(error);
      return;
    }

    setTitle("");
    setArtist("");
    setFile(null);
    setCover(null);
    setMessage("");
    onAdded();
  };

  const label = { display: "block", fontSize: 13, color: "var(--text)", marginBottom: 6 } as const;

  return (
    <div className="spotify-form-card">
      <h2 style={{ fontSize: "20px", marginBottom: "16px" }}>Încărcare Piesă Nouă</h2>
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

      <label style={label}>Fișier audio (MP3)</label>
      <input
        type="file"
        accept=".mp3,audio/mpeg"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        style={{ marginBottom: "16px", color: "var(--text)" }}
      />

      <label style={label}>Poză de copertă (opțional, JPG, PNG sau WebP)</label>
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => setCover(e.target.files?.[0] ?? null)}
        style={{ marginBottom: "16px", color: "var(--text)" }}
      />

      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        <button onClick={handleSubmit} className="spotify-btn-primary">
          Încarcă în Librărie
        </button>
        {message && <span style={{ fontSize: "14px", color: "var(--text)" }}>{message}</span>}
      </div>
    </div>
  );
}