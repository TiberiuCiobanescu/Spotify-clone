import "./Skeleton.css";

export default function TrackListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="skeleton-list" aria-busy="true" aria-label="Se încarcă piesele">
      {Array.from({ length: rows }, (_, i) => (
        <div className="skeleton-row" key={i}>
          <div className="skeleton-box skeleton-index" />
          <div className="skeleton-box skeleton-cover" />
          <div className="skeleton-text">
            <div className="skeleton-box skeleton-line" style={{ width: `${40 + ((i * 13) % 30)}%` }} />
            <div className="skeleton-box skeleton-line" style={{ width: `${20 + ((i * 7) % 20)}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}