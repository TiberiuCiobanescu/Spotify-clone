import { useState } from "react";
import { addTrack } from "../api";

type Props = { onAdded: () => void };

export default function AddTrackForm({ onAdded }: Props) {
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [file, setFile] = useState<File | null>(null);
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

    const error = await addTrack(title, artist, file);
    if (error) {
      setMessage(error);
      return;
    }

    setTitle("");
    setArtist("");
    setFile(null);
    setMessage("");
    onAdded();
  };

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
      <input
        type="file"
        accept=".mp3,audio/mpeg"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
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