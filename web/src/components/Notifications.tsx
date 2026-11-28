import { useEffect, useState } from "react";
import "./Notifications.css";
import {
  subscribeToasts,
  subscribeConfirm,
  type ToastItem,
  type ConfirmRequest,
} from "../notify";
import { CheckIcon } from "./Icons";

const TOAST_MS = 5000;

// Semnul din cerculețul notificării: bifă (reușit), semn de exclamare (eroare), „i" (informație)
function ToastGlyph({ type }: { type: ToastItem["type"] }) {
  if (type === "success") return <CheckIcon size={14} />;
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      className="icon"
      aria-hidden="true"
    >
      {type === "error" ? <path d="M12 5.5v8M12 18.5h.01" /> : <path d="M12 10.5v8M12 5.5h.01" />}
    </svg>
  );
}

export default function Notifications() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [request, setRequest] = useState<ConfirmRequest | null>(null);

  useEffect(() => {
    const offToasts = subscribeToasts((t) => {
      setToasts((prev) => [...prev, t]);
      setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== t.id)), TOAST_MS);
    });
    const offConfirm = subscribeConfirm((r) => setRequest(r));
    return () => {
      offToasts();
      offConfirm();
    };
  }, []);

  const answer = (value: boolean) => {
    request?.resolve(value);
    setRequest(null);
  };

  // Enter confirmă, Esc anulează
  useEffect(() => {
    if (!request) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") answer(false);
      if (e.key === "Enter") answer(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <>
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.type}`}>
            <span
              className="toast-icon"
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}
            >
              <ToastGlyph type={t.type} />
            </span>
            <span>{t.message}</span>
          </div>
        ))}
      </div>

      {request && (
        <div className="confirm-overlay" onClick={() => answer(false)}>
          <div className="confirm-card" onClick={(e) => e.stopPropagation()}>
            <p className="confirm-message">{request.message}</p>
            <div className="confirm-actions">
              <button className="confirm-btn" onClick={() => answer(false)}>
                Anulează
              </button>
              <button className="confirm-btn danger" autoFocus onClick={() => answer(true)}>
                {request.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}