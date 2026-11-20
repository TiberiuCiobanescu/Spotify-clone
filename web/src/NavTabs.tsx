import "./NavTabs.css";

export type Tab = "home" | "search" | "playlists" | "add";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "home", label: "Acasă", icon: "🏠" },
  { id: "search", label: "Caută", icon: "🔍" },
  { id: "playlists", label: "Playlisturi", icon: "🎶" },
  { id: "add", label: "Adaugă", icon: "＋" },
];

type Props = { active: Tab; onChange: (tab: Tab) => void };

export default function NavTabs({ active, onChange }: Props) {
  const index = TABS.findIndex((t) => t.id === active);

  return (
    <nav className="nav-tabs" style={{ ["--i" as string]: index }}>
      <div className="nav-indicator" />
      {TABS.map((t) => (
        <button
          key={t.id}
          className={`nav-tab ${active === t.id ? "active" : ""}`}
          onClick={() => onChange(t.id)}
        >
          <span className="nav-icon">{t.icon}</span>
          <span className="nav-label">{t.label}</span>
        </button>
      ))}
    </nav>
  );
}