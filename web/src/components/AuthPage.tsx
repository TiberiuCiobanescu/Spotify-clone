import { useEffect, useRef, useState, type FormEvent } from "react";
import "./AuthPage.css";
import { login, register } from "../api";

type Props = {
  onAuthed: (username: string) => void;
};

// Aceeași adresă ca în api.ts
const API = import.meta.env.VITE_API_URL ?? "http://localhost:8080/api";

type ServerState = "checking" | "waking" | "ready" | "down";

export default function AuthPage({ onAuthed }: Props) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [server, setServer] = useState<ServerState>("checking");

  // Promisiunea care se rezolvă când serverul răspunde (folosită și de butonul de login)
  const readyRef = useRef<Promise<boolean> | null>(null);

  const isLogin = mode === "login";

  // Serverul gratuit „adoarme"; îl trezim de cum se deschide pagina, cât timp scrii datele
  useEffect(() => {
    let cancelled = false;
    let slowTimer = 0;

    readyRef.current = (async () => {
      // dacă nu răspunde într-o secundă și jumătate, arătăm că pornește
      slowTimer = window.setTimeout(() => !cancelled && setServer("waking"), 1500);
      for (let attempt = 0; attempt < 30 && !cancelled; attempt++) {
        try {
          // orice răspuns (chiar 401) înseamnă că serverul e treaz
          await fetch(`${API}/tracks`, { method: "GET", cache: "no-store" });
          window.clearTimeout(slowTimer);
          if (!cancelled) setServer("ready");
          return true;
        } catch {
          if (!cancelled) setServer("waking");
          await new Promise((r) => setTimeout(r, 4000));
        }
      }
      window.clearTimeout(slowTimer);
      if (!cancelled) setServer("down");
      return false;
    })();

    return () => {
      cancelled = true;
      window.clearTimeout(slowTimer);
    };
  }, []);

  // Un <form> adevărat: așa iPhone-ul (iCloud Keychain) propune și salvează parola
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!username.trim() || !password) {
      setError("Completează username-ul și parola.");
      return;
    }
    setBusy(true);
    setError("");

    // dacă serverul încă pornește, așteptăm întâi după el
    if (server !== "ready" && readyRef.current) {
      const ok = await readyRef.current;
      if (!ok) {
        setBusy(false);
        setError("Serverul nu răspunde. Încearcă din nou peste un minut.");
        return;
      }
    }

    const result = isLogin
      ? await login(username.trim(), password)
      : await register(username.trim(), password);
    setBusy(false);
    if (result.ok) onAuthed(result.username);
    else setError(result.error);
  };

  const switchMode = () => {
    setMode(isLogin ? "register" : "login");
    setError("");
  };

  const buttonText = busy
    ? server === "ready"
      ? "Se încarcă..."
      : "Se pornește serverul..."
    : isLogin
      ? "Intră"
      : "Creează cont";

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit} noValidate>
        <h1 className="auth-logo">Music App</h1>
        <p className="auth-sub">{isLogin ? "Intră în contul tău" : "Creează un cont nou"}</p>

        {server === "waking" && (
          <div className="server-waking" role="status">
            <span className="server-waking-dot" aria-hidden="true" />
            Se pornește serverul. Prima dată poate dura până la un minut.
          </div>
        )}

        <label className="auth-label" htmlFor="auth-username">
          Username
        </label>
        <input
          id="auth-username"
          name="username"
          className="auth-input"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
        />

        <label className="auth-label" htmlFor="auth-password">
          Parolă
        </label>
        <input
          id="auth-password"
          name="password"
          className="auth-input"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={isLogin ? "current-password" : "new-password"}
          enterKeyHint="go"
        />

        {error && <div className="auth-error">{error}</div>}

        <button type="submit" className="auth-btn" disabled={busy}>
          {buttonText}
        </button>

        <div className="auth-switch">
          {isLogin ? "Nu ai cont?" : "Ai deja cont?"}{" "}
          <button type="button" className="auth-link" onClick={switchMode}>
            {isLogin ? "Înregistrează-te" : "Intră în cont"}
          </button>
        </div>
      </form>
    </div>
  );
}