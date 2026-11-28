import { useEffect, useState } from "react";
import "./ArtistClaims.css";
import { approveClaim, getArtistClaims, rejectClaim, type ArtistClaim } from "../api";
import { CheckIcon, CloseIcon } from "./Icons";

// Secțiunea de administrator din profil: cererile „Sunt acest artist" care așteaptă răspuns.
// Pentru cine nu e administrator, serverul răspunde 403 și secțiunea nu apare deloc.
export default function ArtistClaims() {
  const [claims, setClaims] = useState<ArtistClaim[] | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getArtistClaims().then(setClaims);
  }, []);

  if (claims === null) return null;

  const decide = async (claim: ArtistClaim, approve: boolean) => {
    setBusy(claim.id);
    setError(null);
    const ok = approve ? await approveClaim(claim.id) : await rejectClaim(claim.id);
    setBusy(null);
    if (!ok) {
      setError("Nu a mers. Reîncarcă pagina și încearcă din nou.");
      return;
    }
    // la aprobare, serverul respinge singur celelalte cereri pentru același artist
    setClaims((list) =>
      (list ?? []).filter(
        (c) => c.id !== claim.id && !(approve && c.artistName.toLowerCase() === claim.artistName.toLowerCase())
      )
    );
  };

  const date = (iso: string) =>
    new Date(iso).toLocaleDateString("ro-RO", { day: "numeric", month: "short", year: "numeric" });

  return (
    <section className="profile-card">
      <h2 className="profile-card-title">
        Cereri de artist
        {claims.length > 0 && <span className="claims-count">{claims.length}</span>}
      </h2>

      {claims.length === 0 ? (
        <p className="profile-muted">Nicio cerere în așteptare.</p>
      ) : (
        <ul className="claims-list">
          {claims.map((c) => (
            <li key={c.id} className="claim-item">
              <div className="claim-info">
                <div className="claim-artist">{c.artistName}</div>
                <div className="claim-meta">
                  de la <strong>{c.username}</strong> · {date(c.createdAt)}
                </div>
                {c.message && <p className="claim-message">{c.message}</p>}
              </div>
              <div className="claim-actions">
                <button
                  className="claim-btn approve"
                  onClick={() => decide(c, true)}
                  disabled={busy !== null}
                  aria-label={`Aprobă cererea lui ${c.username}`}
                >
                  <CheckIcon size={15} />
                  Aprobă
                </button>
                <button
                  className="claim-btn reject"
                  onClick={() => decide(c, false)}
                  disabled={busy !== null}
                  aria-label={`Respinge cererea lui ${c.username}`}
                >
                  <CloseIcon size={15} />
                  Respinge
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {error && <p className="profile-message error">{error}</p>}
    </section>
  );
}