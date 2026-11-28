import type { ReactNode } from "react";
import type { Tab } from "./Sidebar";

type Props = {
  tab: Tab;
  onChange: (tab: Tab) => void;
};

// Toate iconițele au aceeași grosime de linie și aceeași grilă (24x24).
// Formele cu clasa "nav-fill" se umplu când pagina e cea curentă (vezi mobile.css).
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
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

const ITEMS: { id: Tab; label: string; icon: ReactNode }[] = [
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
    label: "Apreciate",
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
    id: "playlists",
    label: "Biblioteca",
    icon: (
      <Icon>
        <path d="M5 4v16" />
        <path d="M10 4v16" />
        <path className="nav-fill" d="M14.5 5.2l3.2-.9 3.6 14.9-3.2.8z" />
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