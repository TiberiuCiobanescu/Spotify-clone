import "./VisibilityToggle.css";

type Props = {
  value: boolean; // true = publică
  onChange: (isPublic: boolean) => void;
  disabled?: boolean;
};

const GlobeIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18" />
    <path d="M12 3a14 14 0 0 1 0 18" />
    <path d="M12 3a14 14 0 0 0 0 18" />
  </svg>
);

export const LockIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="5" y="11" width="14" height="10" rx="2.5" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
);

// Lăcățelul mic de lângă titlul pieselor private
export function PrivateBadge() {
  return (
    <span className="private-badge" title="Piesă privată: doar tu o vezi">
      <LockIcon size={12} />
    </span>
  );
}

export default function VisibilityToggle({ value, onChange, disabled }: Props) {
  return (
    <div className={`visibility ${disabled ? "disabled" : ""}`}>
      <div
        className={`visibility-switch ${value ? "is-public" : "is-private"}`}
        role="radiogroup"
        aria-label="Cine poate asculta piesa"
      >
        <span className="visibility-thumb" aria-hidden="true" />
        <button
          type="button"
          role="radio"
          aria-checked={value}
          className={`visibility-option ${value ? "active" : ""}`}
          onClick={() => onChange(true)}
          disabled={disabled}
        >
          <GlobeIcon />
          Publică
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={!value}
          className={`visibility-option ${!value ? "active" : ""}`}
          onClick={() => onChange(false)}
          disabled={disabled}
        >
          <LockIcon />
          Privată
        </button>
      </div>

      <p key={String(value)} className="visibility-hint">
        {value
          ? "Oricine are cont o poate asculta și adăuga în playlisturi."
          : "Doar tu o vezi și o poți asculta."}
      </p>
    </div>
  );
}