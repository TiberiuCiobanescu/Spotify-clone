import { useEffect, useMemo, useState } from "react";
import "./EditTrackModal.css";
import type { Track } from "../types";
import { setVisibility } from "../api";
import Cover from "./Cover";
import VisibilityToggle from "./VisibilityToggle";

type Props = {
  track: Track;
  onClose: () => void;
  onSave: (title: string, artist: string, cover: File | null) => Promise<boolean>;
};

export default function EditTrackModal({ track, onClose, onSave }: Props) {
  const [title, setTitle] = useState(track.title);
  const [artist, setArtist] = useState(track.artist ?? "");
  const [cover, setCover] = useState<File | null>(null);
  const [isPublic, setIsPublic] = useState(track.isPublic !== false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Previzualizare pentru poza nouă aleasă
  const preview = useMemo(() => (cover ? URL.createObjectURL(cover) : null), [cover]);
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const save = async () => {
    if (!title.trim() || saving) return;
    setSaving(true);
    setError("");

    // Întâi vizibilitatea, ca piesa întoarsă de onSave să aibă deja valoarea nouă
    if (isPublic !== (track.isPublic !== false)) {
      const updated = await setVisibility(track.id, isPublic);
      if (!updated) {
        setSaving(false);
        setError("Nu am putut schimba vizibilitatea piesei.");
        return;
      }
    }

    const ok = await onSave(title.trim(), artist.trim(), cover);
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">Editează piesa</h2>

        <div className="modal-cover-row">
          {preview ? (
            <img src={preview} alt="" className="edit-cover" />
          ) : (
            <Cover key={track.id + (track.coverPath ?? "")} track={track} className="edit-cover" />
          )}
          <label className="modal-file-btn">
            Schimbă poza
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={(e) => setCover(e.target.files?.[0] ?? null)}
            />
          </label>
        </div>

        <label className="modal-label">Titlu</label>
        <input
          autoFocus
          className="spotify-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && save()}
        />

        <label className="modal-label">Artist</label>
        <input
          className="spotify-input"
          value={artist}
          onChange={(e) => setArtist(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && save()}
        />

        <label className="modal-label">Cine o poate asculta</label>
        <VisibilityToggle value={isPublic} onChange={setIsPublic} disabled={saving} />

        {error && <p style={{ color: "#ff6b6b", fontSize: 13, margin: "0 0 8px" }}>{error}</p>}

        <div className="modal-actions">
          <button className="modal-btn" onClick={onClose}>
            Anulează
          </button>
          <button className="modal-btn primary" onClick={save} disabled={saving || !title.trim()}>
            {saving ? "Se salvează..." : "Salvează"}
          </button>
        </div>
      </div>
    </div>
  );
}