import { useState, type ReactNode } from "react";
import logo from "../assets/logo.png";
import type { Playlist } from "../types";

export type Tab = "home" | "search" | "liked" | "stats" | "playlists" | "add";

type Props = {
  tab: Tab;
  onChange: (tab: Tab) => void;
  playlists: Playlist[];
  selectedPlaylistId: number | null;
  onOpenPlaylist: (id: number) => void;
  onCreatePlaylist: (name: string) => Promise<void>;
  likedCount: number;
};

// Culoare stabilă calculată din nume (aceeași logică ca la coperți)
const hue = (text: string) => {
  let h = 0;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
};

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

const NAV: { id: Tab; label: string; icon: ReactNode }[] = [
  {
    id: "home",
    label: "Acasă",
    icon: (
      <Icon>
        <path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
      </Icon>
    ),
  },
  {
    id: "search",
    label: "Caută",
    icon: (
      <Icon>
        <circle cx="11" cy="11" r="7" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </Icon>
    ),
  },
  {
    id: "liked",
    label: "Piese apreciate",
    icon: (
      <Icon>
        <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" />
      </Icon>
    ),
  },
  {
    id: "stats",
    label: "Statistici",
    icon: (
      <Icon>
        <line x1="6" y1="20" x2="6" y2="12" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="18" y1="20" x2="18" y2="9" />
      </Icon>
    ),
  },
  {
    id: "add",
    label: "Adaugă piesă",
    icon: (
      <Icon>
        <line x1="12" y1="5" x2="12" y2="19" />
        <line x1="5" y1="12" x2="19" y2="12" />
      </Icon>
    ),
  },
];

export default function Sidebar({
  tab,
  onChange,
  playlists,
  selectedPlaylistId,
  onOpenPlaylist,
  onCreatePlaylist,
  likedCount,
}: Props) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");

  const submit = async () => {
    const n = name.trim();
    if (n) await onCreatePlaylist(n);
    setName("");
    setCreating(false);
  };

  return (
    <aside className="sidebar">
      <div className="side-card">
        <div className="side-brand">
          <img src={logo} alt="" />
          <span>Music App</span>
        </div>
        <nav className="side-nav">
          {NAV.map((item) => (
            <button
              key={item.id}
              className={`side-nav-item ${tab === item.id ? "active" : ""}`}
              onClick={() => onChange(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.id === "liked" && likedCount > 0 && <span className="side-badge">{likedCount}</span>}
            </button>
          ))}
        </nav>
      </div>

      <div className="side-card library">
        <div className="library-head">
          <button
            className={`side-nav-item library-title ${
              tab === "playlists" && selectedPlaylistId === null ? "active" : ""
            }`}
            onClick={() => onChange("playlists")}
          >
            <Icon>
              <rect x="3" y="4" width="4" height="16" rx="1" />
              <rect x="9" y="4" width="4" height="16" rx="1" />
              <path d="M15 6l4-1 3 15-4 1z" />
            </Icon>
            <span>Biblioteca ta</span>
          </button>
          <button className="library-add" title="Creează playlist" onClick={() => setCreating((c) => !c)}>
            ＋
          </button>
        </div>

        {creating && (
          <input
            autoFocus
            className="library-input"
            placeholder="Numele playlistului..."
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submit();
              if (e.key === "Escape") {
                setName("");
                setCreating(false);
              }
            }}
          />
        )}

        <div className="library-list">
          {playlists.length === 0 && !creating && (
            <p className="library-empty">Creează primul tău playlist cu butonul ＋.</p>
          )}
          {playlists.map((p) => {
            const h = hue(p.name);
            const active = tab === "playlists" && selectedPlaylistId === p.id;
            return (
              <button
                key={p.id}
                className={`library-item ${active ? "active" : ""}`}
                onClick={() => onOpenPlaylist(p.id)}
              >
                <div
                  className="library-cover"
                  style={{ background: `linear-gradient(135deg, hsl(${h} 65% 42%), hsl(${(h + 45) % 360} 70% 22%))` }}
                >
                  ♫
                </div>
                <div className="library-meta">
                  <div className="library-name">{p.name}</div>
                  <div className="library-sub">
                    Playlist • {p.tracks.length} {p.tracks.length === 1 ? "piesă" : "piese"}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}