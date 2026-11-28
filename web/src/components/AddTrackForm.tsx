import { useRef, useState } from "react";
import "./AddTrackForm.css";
import { addTrackWithProgress, analyzeMp3 } from "../api";
import { CheckIcon, CloseIcon, ImageIcon, UploadIcon } from "./Icons";

type Props = { onAdded: () => void };

type Status = "analyzing" | "ready" | "uploading" | "done" | "error";

type Item = {
  key: string;
  file: File;
  title: string;
  artist: string;
  duration: number | null;
  hasEmbeddedCover: boolean;
  cover: File | null;
  status: Status;
  progress: number; // 0..1
  note: string | null; // eroare sau avertisment
};

const COVER_WARNING = "Piesa a fost adăugată, dar poza nu s-a încărcat.";

const formatDuration = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

const formatSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

const isMp3 = (f: File) => /\.mp3$/i.test(f.name) || f.type === "audio/mpeg";

const baseName = (f: File) => f.name.replace(/\.mp3$/i, "");

let nextKey = 0;

export default function AddTrackForm({ onAdded }: Props) {
  const [items, setItems] = useState<Item[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0); // dragenter/dragleave se declanșează și pe elementele din interior

  const update = (key: string, patch: Partial<Item>) =>
    setItems((list) => list.map((it) => (it.key === key ? { ...it, ...patch } : it)));

  const remove = (key: string) => setItems((list) => list.filter((it) => it.key !== key));

  // Adaugă fișierele în listă și citește din fiecare titlul, artistul, durata și coperta
  const addFiles = (files: FileList | File[]) => {
    const all = Array.from(files);
    const mp3s = all.filter(isMp3);
    const skipped = all.length - mp3s.length;
    setMessage(
      skipped > 0
        ? `Am sărit peste ${skipped} ${skipped === 1 ? "fișier care nu e MP3" : "fișiere care nu sunt MP3"}.`
        : ""
    );

    const fresh: Item[] = mp3s.map((file) => ({
      key: `f${nextKey++}`,
      file,
      title: baseName(file),
      artist: "",
      duration: null,
      hasEmbeddedCover: false,
      cover: null,
      status: "analyzing",
      progress: 0,
      note: null,
    }));
    setItems((list) => [...list, ...fresh]);

    fresh.forEach(async (it) => {
      const info = await analyzeMp3(it.file);
      setItems((list) =>
        list.map((x) => {
          if (x.key !== it.key) return x;
          return {
            ...x,
            // nu suprascriem ce a scris deja utilizatorul
            title: x.title === baseName(x.file) ? info?.title?.trim() || x.title : x.title,
            artist: x.artist.trim() ? x.artist : info?.artist?.trim() ?? "",
            duration: info?.durationSeconds ?? null,
            hasEmbeddedCover: info?.hasCover ?? false,
            status: x.status === "analyzing" ? "ready" : x.status,
          };
        })
      );
    });
  };

  const pending = items.filter((it) => it.status === "ready" || it.status === "error");
  const analyzing = items.some((it) => it.status === "analyzing");

  // Încarcă piesele una câte una, fiecare cu bara ei de progres
  const uploadAll = async () => {
    if (pending.length === 0) return;
    if (pending.some((it) => !it.title.trim())) {
      setMessage("Fiecare piesă trebuie să aibă un titlu.");
      return;
    }

    setBusy(true);
    setMessage("");
    let failed = 0;

    for (const it of pending) {
      update(it.key, { status: "uploading", progress: 0, note: null });
      const error = await addTrackWithProgress(
        it.title.trim(),
        it.artist.trim(),
        it.file,
        it.cover,
        it.duration,
        (p) => update(it.key, { progress: p })
      );
      if (error && error !== COVER_WARNING) {
        failed++;
        update(it.key, { status: "error", note: error });
      } else {
        update(it.key, { status: "done", progress: 1, note: error });
      }
    }

    setBusy(false);
    if (failed === 0) {
      setMessage(
        pending.length === 1 ? "Piesa a fost adăugată." : `Toate cele ${pending.length} piese au fost adăugate.`
      );
      setTimeout(onAdded, 900); // lăsăm o clipă să se vadă bifa, apoi mergem la Acasă
    } else {
      setMessage(`${failed} ${failed === 1 ? "piesă nu s-a" : "piese nu s-au"} încărcat. Poți încerca din nou.`);
    }
  };

  const openPicker = () => {
    if (!busy) inputRef.current?.click();
  };

  return (
    <div className="spotify-form-card upload-card">
      <h2 className="upload-heading">Încarcă piese noi</h2>

      <div
        className={`dropzone ${dragOver ? "over" : ""} ${busy ? "disabled" : ""}`}
        role="button"
        tabIndex={0}
        aria-label="Alege sau trage fișiere MP3"
        onClick={openPicker}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openPicker();
          }
        }}
        onDragEnter={(e) => {
          e.preventDefault();
          dragDepth.current++;
          setDragOver(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = busy ? "none" : "copy";
        }}
        onDragLeave={() => {
          dragDepth.current--;
          if (dragDepth.current <= 0) {
            dragDepth.current = 0;
            setDragOver(false);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          dragDepth.current = 0;
          setDragOver(false);
          if (!busy && e.dataTransfer.files.length > 0) addFiles(e.dataTransfer.files);
        }}
      >
        <div className="dropzone-icon">
          <UploadIcon size={36} />
        </div>
        <div className="dropzone-title">{dragOver ? "Dă drumul aici" : "Trage fișierele MP3 aici"}</div>
        <div className="dropzone-sub">sau apasă ca să le alegi · poți alege mai multe odată</div>
        <input
          ref={inputRef}
          type="file"
          accept=".mp3,audio/mpeg"
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = ""; // ca să poți alege din nou același fișier
          }}
        />
      </div>

      {items.length > 0 && (
        <div className="upload-list">
          {items.map((it) => {
            const percent = Math.round(it.progress * 100);
            const editable = it.status === "ready" || it.status === "error";
            return (
              <div key={it.key} className={`upload-item ${it.status}`}>
                <div className="upload-item-head">
                  <div className="upload-file">
                    <span className="upload-file-name">{it.file.name}</span>
                    <span className="upload-file-meta">
                      {formatSize(it.file.size)}
                      {it.duration !== null && ` · ${formatDuration(it.duration)}`}
                      {it.hasEmbeddedCover && " · are copertă"}
                    </span>
                  </div>
                  {it.status === "done" ? (
                    <span className="upload-done" aria-label="Încărcată">
                      <CheckIcon size={18} />
                    </span>
                  ) : (
                    it.status !== "uploading" && (
                      <button
                        className="upload-remove"
                        onClick={() => remove(it.key)}
                        disabled={busy}
                        title="Scoate din listă"
                        aria-label="Scoate din listă"
                      >
                        <CloseIcon size={16} />
                      </button>
                    )
                  )}
                </div>

                {it.status === "analyzing" && <div className="upload-note">Citesc informațiile din fișier...</div>}

                {editable && (
                  <div className="upload-fields">
                    <input
                      className="spotify-input"
                      placeholder="Titlul piesei..."
                      value={it.title}
                      onChange={(e) => update(it.key, { title: e.target.value })}
                      disabled={busy}
                    />
                    <input
                      className="spotify-input"
                      placeholder="Numele artistului..."
                      value={it.artist}
                      onChange={(e) => update(it.key, { artist: e.target.value })}
                      disabled={busy}
                    />
                    <label
                      className={`upload-cover-btn ${busy ? "disabled" : ""}`}
                      style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
                    >
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        hidden
                        disabled={busy}
                        onChange={(e) => update(it.key, { cover: e.target.files?.[0] ?? null })}
                      />
                      <ImageIcon size={16} />
                      <span>
                        {it.cover
                          ? it.cover.name
                          : it.hasEmbeddedCover
                            ? "Schimbă coperta (opțional)"
                            : "Adaugă copertă (opțional)"}
                      </span>
                    </label>
                  </div>
                )}

                {(it.status === "uploading" || it.status === "done") && (
                  <div className="upload-progress">
                    <div className="upload-progress-bar">
                      <div className="upload-progress-fill" style={{ width: `${percent}%` }} />
                    </div>
                    <span className="upload-progress-text">
                      {it.status === "done" ? "Gata" : percent >= 100 ? "Se procesează..." : `${percent}%`}
                    </span>
                  </div>
                )}

                {it.note && <div className={`upload-note ${it.status === "error" ? "error" : "warning"}`}>{it.note}</div>}
              </div>
            );
          })}
        </div>
      )}

      <div className="upload-actions">
        <button
          onClick={uploadAll}
          disabled={busy || analyzing || pending.length === 0}
          className="spotify-btn-primary"
        >
          {busy
            ? "Se încarcă..."
            : pending.length > 1
              ? `Încarcă ${pending.length} piese`
              : "Încarcă în Librărie"}
        </button>
        {message && <span className="upload-message">{message}</span>}
      </div>
    </div>
  );
}