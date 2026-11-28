import { useEffect, useState, type FormEvent } from "react";
import "./ProfilePage.css";
import { changePassword, getAccount, type Account } from "../api";
import ArtistClaims from "./ArtistClaims";

type Props = {
  username: string;
  onLogout: () => void;
};

// Culoare stabilă calculată din nume (aceeași logică ca la coperți)
const hue = (text: string) => {
  let h = 0;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
};

const count = (n: number, one: string, many: string) => {
  if (n === 1) return `1 ${one}`;
  const rest = n % 100;
  return rest === 0 || rest >= 20 ? `${n} de ${many}` : `${n} ${many}`;
};

type Message = { type: "ok" | "error"; text: string };

export default function ProfilePage({ username, onLogout }: Props) {
  const [account, setAccount] = useState<Account | null>(null);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

  useEffect(() => {
    getAccount().then(setAccount).catch(() => {});
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);
    if (next.length < 6) {
      setMessage({ type: "error", text: "Parola nouă trebuie să aibă minim 6 caractere." });
      return;
    }
    if (next !== repeat) {
      setMessage({ type: "error", text: "Parolele noi nu coincid." });
      return;
    }
    setBusy(true);
    const error = await changePassword(current, next);
    setBusy(false);
    if (error) {
      setMessage({ type: "error", text: error });
      return;
    }
    setMessage({ type: "ok", text: "Parola a fost schimbată. La următoarea autentificare folosești parola nouă." });
    setCurrent("");
    setNext("");
    setRepeat("");
  };

  const h = hue(username);

  return (
    <div className="profile-page">
      <div className="profile-hero">
        <div
          className="profile-avatar"
          style={{ background: `linear-gradient(135deg, hsl(${h} 65% 45%), hsl(${(h + 45) % 360} 70% 24%))` }}
          aria-hidden="true"
        >
          {username.charAt(0).toUpperCase()}
        </div>
        <div className="profile-hero-info">
          <div className="profile-label">Profil</div>
          <h1 className="profile-name">{username}</h1>
          {account && (
            <div className="profile-meta">
              {count(account.tracks, "piesă încărcată", "piese încărcate")}
              {account.privateTracks > 0 && ` (${account.privateTracks} private)`}
              {" · "}
              {count(account.playlists, "playlist", "playlisturi")}
              {" · "}
              {count(account.likes, "apreciere", "aprecieri")}
            </div>
          )}
        </div>
      </div>

      <section className="profile-card">
        <h2 className="profile-card-title">Schimbă parola</h2>
        <form className="profile-form" onSubmit={submit}>
          <label className="profile-field">
            <span>Parola actuală</span>
            <input
              type="password"
              className="spotify-input"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              disabled={busy}
            />
          </label>
          <label className="profile-field">
            <span>Parola nouă</span>
            <input
              type="password"
              className="spotify-input"
              autoComplete="new-password"
              value={next}
              onChange={(e) => setNext(e.target.value)}
              disabled={busy}
            />
          </label>
          <label className="profile-field">
            <span>Repetă parola nouă</span>
            <input
              type="password"
              className="spotify-input"
              autoComplete="new-password"
              value={repeat}
              onChange={(e) => setRepeat(e.target.value)}
              disabled={busy}
            />
          </label>

          {message && <p className={`profile-message ${message.type}`}>{message.text}</p>}

          <button
            type="submit"
            className="spotify-btn-primary"
            disabled={busy || !current || !next || !repeat}
          >
            {busy ? "Se salvează..." : "Schimbă parola"}
          </button>
        </form>
      </section>

      <ArtistClaims />

      <section className="profile-card">
        <h2 className="profile-card-title">Sesiune</h2>
        <p className="profile-muted">Ești autentificat ca {username} pe acest dispozitiv.</p>
        <button className="profile-logout" onClick={onLogout}>
          Ieși din cont
        </button>
      </section>
    </div>
  );
}