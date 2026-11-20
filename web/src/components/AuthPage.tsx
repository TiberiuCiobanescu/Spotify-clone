import { useState } from "react";
import "./AuthPage.css";
import { login, register } from "../api";

type Props = {
  onAuthed: (username: string) => void;
};

export default function AuthPage({ onAuthed }: Props) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const isLogin = mode === "login";

  const submit = async () => {
    if (busy) return;
    if (!username.trim() || !password) {
      setError("Completează username-ul și parola.");
      return;
    }
    setBusy(true);
    setError("");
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

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-logo">Music App</h1>
        <p className="auth-sub">{isLogin ? "Intră în contul tău" : "Creează un cont nou"}</p>

        <label className="auth-label">Username</label>
        <input
          autoFocus
          className="auth-input"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          autoComplete="username"
        />

        <label className="auth-label">Parolă</label>
        <input
          className="auth-input"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          autoComplete={isLogin ? "current-password" : "new-password"}
        />

        {error && <div className="auth-error">{error}</div>}

        <button className="auth-btn" onClick={submit} disabled={busy}>
          {busy ? "Se încarcă..." : isLogin ? "Intră" : "Creează cont"}
        </button>

        <div className="auth-switch">
          {isLogin ? "Nu ai cont?" : "Ai deja cont?"}{" "}
          <button className="auth-link" onClick={switchMode}>
            {isLogin ? "Înregistrează-te" : "Intră în cont"}
          </button>
        </div>
      </div>
    </div>
  );
}