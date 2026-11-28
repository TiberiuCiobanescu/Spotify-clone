import { useState, type ReactNode } from "react";
import logo from "../assets/logo.png";
import type { Playlist } from "../types";
import PlaylistMosaic from "./PlaylistMosaic";
import { PlusIcon } from "./Icons";

export type Tab = "home" | "search" | "liked" | "stats" | "playlists" | "add" | "profile";

type Props = {
  tab: Tab;
  onChange: (tab: Tab) => void;
  playlists: Playlist[];
  selectedPlaylistId: number | null;
  onOpenPlaylist: (id: number) => void;
  onCreatePlaylist: (name: string) => Promise<void>;
  likedCount: number;
};

// Aceleași iconițe ca în bara de jos de pe telefon (MobileNav).
// Formele cu clasa "nav-fill" se umplu la pagina curentă (vezi Icons.css).
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const LibraryIcon = () => (
  <Icon>
    <path d="M5 4v16" />
    <path d="M10 4v16" />
    <path className="nav-fill" d="M14.5 5.2l3.2-.9 3.6 14.9-3.2.8z" />
  </Icon>
);

const NAV: { id: Tab; label: string; icon: ReactNode }[] = [
  {
    id: "home",
    label: "Acasă",
    icon: (
      <Icon>
        <path
          className="nav-fill"
          d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"
        />
      </Icon>
    ),
  },
  {
    id: "search",
    label: "Caută",
    icon: (
      <Icon>
        <circle cx="11" cy="11" r="6.5" />
        <path d="M20 20l-4.2-4.2" />
      </Icon>
    ),
  },
  {
    id: "liked",
    label: "Piese apreciate",
    icon: (
      <Icon>
        <path
          className="nav-fill"
          d="M12 20s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.2a4.4 4.4 0 0 1 7.5 2.7C19.5 15.4 12 20 12 20z"
        />
      </Icon>
    ),
  },
  {
    id: "stats",
    label: "Statistici",
    icon: (
      <Icon>
        <rect className="nav-fill" x="4" y="12" width="4" height="8" rx="1.2" />
        <rect className="nav-fill" x="10" y="5" width="4" height="15" rx="1.2" />
        <rect className="nav-fill" x="16" y="9" width="4" height="11" rx="1.2" />
      </Icon>
    ),
  },
  {
    id: "add",
    label: "Adaugă piesă",
    icon: (
      <Icon>
        <path d="M12 5v14M5 12h14" />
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
            <LibraryIcon />
            <span>Biblioteca ta</span>
          </button>
          <button
            className="library-add"
            title="Creează playlist"
            aria-label="Creează playlist"
            onClick={() => setCreating((c) => !c)}
          >
            <PlusIcon size={18} />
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
            <p className="library-empty">Creează primul tău playlist cu butonul de lângă „Biblioteca ta".</p>
          )}
          {playlists.map((p) => {
            const active = tab === "playlists" && selectedPlaylistId === p.id;
            return (
              <button
                key={p.id}
                className={`library-item ${active ? "active" : ""}`}
                onClick={() => onOpenPlaylist(p.id)}
              >
                <PlaylistMosaic playlist={p} className="library-cover" />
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