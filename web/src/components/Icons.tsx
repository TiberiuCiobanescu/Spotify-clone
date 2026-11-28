import type { ReactNode } from "react";
import "./Icons.css";

// Iconițele aplicației, desenate în SVG, toate pe aceeași grilă (24x24) și cu aceeași grosime de linie.
// Iau culoarea textului din jur (currentColor), deci merg singure pe tema luminoasă și pe cea întunecată.

type IconProps = {
  size?: number;
  className?: string;
  title?: string;
};

type BaseProps = IconProps & {
  children: ReactNode;
  filled?: boolean;
  strokeWidth?: number;
};

function Base({ size = 18, className, title, children, filled = false, strokeWidth = 1.9 }: BaseProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke={filled ? "none" : "currentColor"}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`icon ${className ?? ""}`}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
    >
      {children}
    </svg>
  );
}

// ---------- Player ----------

export function PlayIcon(p: IconProps) {
  return (
    <Base {...p} filled>
      <path d="M8 5.6v12.8a1 1 0 0 0 1.5.86l10.2-6.4a1 1 0 0 0 0-1.72L9.5 4.74A1 1 0 0 0 8 5.6z" />
    </Base>
  );
}

export function PauseIcon(p: IconProps) {
  return (
    <Base {...p} filled>
      <rect x="6" y="5" width="4.2" height="14" rx="1.2" />
      <rect x="13.8" y="5" width="4.2" height="14" rx="1.2" />
    </Base>
  );
}

export function PrevIcon(p: IconProps) {
  return (
    <Base {...p} filled>
      <rect x="5" y="5" width="2.4" height="14" rx="1.1" />
      <path d="M19 6.3v11.4a1 1 0 0 1-1.55.83L9.3 13.1a1.3 1.3 0 0 1 0-2.2l8.15-5.43A1 1 0 0 1 19 6.3z" />
    </Base>
  );
}

export function NextIcon(p: IconProps) {
  return (
    <Base {...p} filled>
      <rect x="16.6" y="5" width="2.4" height="14" rx="1.1" />
      <path d="M5 6.3v11.4a1 1 0 0 0 1.55.83l8.15-5.43a1.3 1.3 0 0 0 0-2.2L6.55 5.47A1 1 0 0 0 5 6.3z" />
    </Base>
  );
}

// Bare verticale care sar, pentru piesa care cântă acum
export function EqualizerIcon(p: IconProps) {
  return (
    <Base {...p} filled>
      <rect className="eq-bar eq-bar-1" x="4" y="9" width="3.2" height="11" rx="1" />
      <rect className="eq-bar eq-bar-2" x="10.4" y="4" width="3.2" height="16" rx="1" />
      <rect className="eq-bar eq-bar-3" x="16.8" y="12" width="3.2" height="8" rx="1" />
    </Base>
  );
}

// ---------- Acțiuni ----------

export function CloseIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M6 6l12 12M18 6L6 18" />
    </Base>
  );
}

export function PlusIcon(p: IconProps) {
  return (
    <Base {...p} strokeWidth={2.1}>
      <path d="M12 5v14M5 12h14" />
    </Base>
  );
}

export function CheckIcon(p: IconProps) {
  return (
    <Base {...p} strokeWidth={2.2}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </Base>
  );
}

export function TrashIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M4 7h16" />
      <path d="M9.5 7V5.2c0-.66.54-1.2 1.2-1.2h2.6c.66 0 1.2.54 1.2 1.2V7" />
      <path d="M6.5 7l.8 11.3A2 2 0 0 0 9.3 20h5.4a2 2 0 0 0 2-1.7L17.5 7" />
      <path d="M10.2 11v5M13.8 11v5" />
    </Base>
  );
}

export function EditIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M4 20h4.2L19 9.2a2.1 2.1 0 0 0 0-3L17.8 5a2.1 2.1 0 0 0-3 0L4 15.8z" />
      <path d="M13.5 6.5l4 4" />
    </Base>
  );
}

export function MoreIcon(p: IconProps) {
  return (
    <Base {...p} filled>
      <circle cx="5.5" cy="12" r="1.8" />
      <circle cx="12" cy="12" r="1.8" />
      <circle cx="18.5" cy="12" r="1.8" />
    </Base>
  );
}

// „Adaugă în coadă": o listă cu un plus
export function QueueIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M4 6.5h12M4 11.5h12M4 16.5h7" />
      <path d="M18 14v6M15 17h6" />
    </Base>
  );
}

// Mânerul de tras, pentru reordonarea cozii
export function GripIcon(p: IconProps) {
  return (
    <Base {...p} filled>
      <circle cx="9" cy="6" r="1.5" />
      <circle cx="15" cy="6" r="1.5" />
      <circle cx="9" cy="12" r="1.5" />
      <circle cx="15" cy="12" r="1.5" />
      <circle cx="9" cy="18" r="1.5" />
      <circle cx="15" cy="18" r="1.5" />
    </Base>
  );
}

// ---------- Navigare ----------

export function ArrowLeftIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </Base>
  );
}

export function ChevronUpIcon(p: IconProps) {
  return (
    <Base {...p} strokeWidth={2.2}>
      <path d="M6 15l6-6 6 6" />
    </Base>
  );
}

export function ChevronDownIcon(p: IconProps) {
  return (
    <Base {...p} strokeWidth={2.2}>
      <path d="M6 9l6 6 6-6" />
    </Base>
  );
}

// ---------- Conținut ----------

export function MusicIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M9 18V6.2l10-2.2v11.8" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="16.5" cy="15.8" r="2.5" />
    </Base>
  );
}

export function ImageIcon(p: IconProps) {
  return (
    <Base {...p}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <circle cx="9" cy="10" r="1.7" />
      <path d="M20.5 16l-4.6-4.6a1.2 1.2 0 0 0-1.7 0L6 19.5" />
    </Base>
  );
}

export function UploadIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M12 15V4M7.5 8.5L12 4l4.5 4.5" />
      <path d="M4.5 14.5v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3" />
    </Base>
  );
}

export function InfoIcon(p: IconProps) {
  return (
    <Base {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5M12 8h.01" />
    </Base>
  );
}

export function AlertIcon(p: IconProps) {
  return (
    <Base {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5v5.5M12 16.2h.01" />
    </Base>
  );
}

// ---------- Redare (ecranul mare) ----------

export function ShuffleIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M16 4h4v4" />
      <path d="M4 19.5L20 4" />
      <path d="M20 16v4h-4" />
      <path d="M14.5 14.5L20 20" />
      <path d="M4 4.5l5 5" />
    </Base>
  );
}

export function RepeatIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M17 2.5l3 3-3 3" />
      <path d="M4 11.5v-1a5 5 0 0 1 5-5h11" />
      <path d="M7 21.5l-3-3 3-3" />
      <path d="M20 12.5v1a5 5 0 0 1-5 5H4" />
    </Base>
  );
}

export function HeartIcon({ filled = false, ...p }: IconProps & { filled?: boolean }) {
  return (
    <svg
      width={p.size ?? 18}
      height={p.size ?? 18}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`icon ${p.className ?? ""}`}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 20s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.2a4.4 4.4 0 0 1 7.5 2.7C19.5 15.4 12 20 12 20z" />
    </svg>
  );
}