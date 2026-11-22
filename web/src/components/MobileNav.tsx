import type { ReactNode } from "react";
import type { Tab } from "./Sidebar";

type Props = {
  tab: Tab;
  onChange: (tab: Tab) => void;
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

const ITEMS: { id: Tab; label: string; icon: ReactNode }[] = [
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
    label: "Apreciate",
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
    id: "playlists",
    label: "Biblioteca",
    icon: (
      <Icon>
        <rect x="3" y="4" width="4" height="16" rx="1" />
        <rect x="9" y="4" width="4" height="16" rx="1" />
        <path d="M15 6l4-1 3 15-4 1z" />
      </Icon>
    ),
  },
];

// Bara de navigare de jos, vizibilă doar pe telefon (vezi mobile.css)
export default function MobileNav({ tab, onChange }: Props) {
  return (
    <nav className="mobile-nav" aria-label="Navigare">
      {ITEMS.map((item) => (
        <button
          key={item.id}
          className={`mobile-nav-item ${tab === item.id ? "active" : ""}`}
          aria-current={tab === item.id ? "page" : undefined}
          onClick={() => onChange(item.id)}
        >
          {item.icon}
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}