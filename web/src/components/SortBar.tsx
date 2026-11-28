import "./SortBar.css";
import type { Track } from "../types";
import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from "./Icons";

export type SortKey = "added" | "title" | "artist" | "duration";
export type SortDir = "asc" | "desc";

export const SORT_KEYS: readonly SortKey[] = ["added", "title", "artist", "duration"];
export const SORT_DIRS: readonly SortDir[] = ["asc", "desc"];

const LABELS: Record<SortKey, string> = {
  added: "Adăugare",
  title: "Titlu",
  artist: "Artist",
  duration: "Durată",
};

// Ordinea în care se deschide fiecare criteriu la primul click
const FIRST_DIR: Record<SortKey, SortDir> = {
  added: "desc", // cele mai noi primele
  title: "asc", // de la A la Z
  artist: "asc",
  duration: "desc", // cele mai lungi primele
};

const collator = new Intl.Collator("ro", { sensitivity: "base", numeric: true });

// Sortează o copie a listei; valorile lipsă (fără artist, fără durată) ajung mereu la final
export function sortTracks(list: Track[], key: SortKey, dir: SortDir): Track[] {
  const sign = dir === "asc" ? 1 : -1;
  return [...list].sort((a, b) => {
    switch (key) {
      case "title":
        return sign * collator.compare(a.title, b.title) || a.id - b.id;
      case "artist": {
        if (!a.artist && !b.artist) return a.id - b.id;
        if (!a.artist) return 1;
        if (!b.artist) return -1;
        return sign * collator.compare(a.artist, b.artist) || collator.compare(a.title, b.title);
      }
      case "duration": {
        if (a.durationSeconds == null && b.durationSeconds == null) return a.id - b.id;
        if (a.durationSeconds == null) return 1;
        if (b.durationSeconds == null) return -1;
        return sign * (a.durationSeconds - b.durationSeconds) || a.id - b.id;
      }
      default:
        return sign * (a.id - b.id); // id-ul crește la fiecare piesă nouă
    }
  });
}

// Preferințe păstrate în browser (pot lipsi, de ex. în modul privat)
export function loadPref<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v !== null && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
  } catch {
    return fallback;
  }
}

export function savePref(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignorăm */
  }
}

type Props = {
  sortKey: SortKey;
  sortDir: SortDir;
  onSort: (key: SortKey, dir: SortDir) => void;
  mineOnly: boolean;
  onMineOnly: (value: boolean) => void;
  count: number;
};

export default function SortBar({ sortKey, sortDir, onSort, mineOnly, onMineOnly, count }: Props) {
  const choose = (key: SortKey) => {
    if (key === sortKey) onSort(key, sortDir === "asc" ? "desc" : "asc");
    else onSort(key, FIRST_DIR[key]);
  };

  const dirTitle = (key: SortKey) => {
    if (key === "added") return sortDir === "desc" ? "Cele mai noi primele" : "Cele mai vechi primele";
    if (key === "duration") return sortDir === "desc" ? "Cele mai lungi primele" : "Cele mai scurte primele";
    return sortDir === "asc" ? "De la A la Z" : "De la Z la A";
  };

  return (
    <div className="sort-bar">
      <div className="sort-group" role="group" aria-label="Sortează după">
        {SORT_KEYS.map((key) => {
          const active = key === sortKey;
          return (
            <button
              key={key}
              className={`sort-chip ${active ? "active" : ""}`}
              style={{ display: "inline-flex", alignItems: "center" }}
              onClick={() => choose(key)}
              aria-pressed={active}
              title={active ? `${dirTitle(key)} · apasă din nou ca să inversezi` : `Sortează după ${LABELS[key].toLowerCase()}`}
            >
              {LABELS[key]}
              {active && (
                <span className="sort-arrow" style={{ display: "inline-flex", marginLeft: 4 }}>
                  {sortDir === "asc" ? <ChevronUpIcon size={14} /> : <ChevronDownIcon size={14} />}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="sort-right">
        <button
          className={`sort-chip ${mineOnly ? "active" : ""}`}
          onClick={() => onMineOnly(!mineOnly)}
          aria-pressed={mineOnly}
          title="Arată doar piesele încărcate de tine"
          style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
        >
          {mineOnly && <CheckIcon size={14} />}
          Doar ale mele
        </button>
        <span className="sort-count">
          {count} {count === 1 ? "piesă" : "piese"}
        </span>
      </div>
    </div>
  );
}