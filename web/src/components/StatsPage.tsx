import { useEffect, useState } from "react";
import "./StatsPage.css";
import type { Track } from "../types";
import { getStats, type Stats } from "../api";
import Cover from "./Cover";
import TrackListSkeleton from "./TrackListSkeleton";

type Props = {
  currentId: number | null;
  refreshKey: number | null;
  onSelect: (track: Track) => void;
  onArtistClick: (name: string) => void;
};

const PERIODS = [
  { days: 7, label: "7 zile" },
  { days: 30, label: "30 de zile" },
  { days: 0, label: "Tot timpul" },
];

// Culoare stabilă calculată din nume (aceeași logică ca la coperți)
const hue = (text: string) => {
  let h = 0;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
};

// Română: 1 ascultare, 5 ascultări, 20 de ascultări
const count = (n: number, one: string, many: string) => {
  if (n === 1) return `1 ${one}`;
  const rest = n % 100;
  return rest === 0 || rest >= 20 ? `${n} de ${many}` : `${n} ${many}`;
};

const formatMinutes = (m: number) => {
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest === 0 ? `${h} h` : `${h} h ${rest} min`;
};

const dayLabel = (date: string, days: number) => {
  const d = new Date(`${date}T00:00:00`);
  return days <= 7 ? d.toLocaleDateString("ro-RO", { weekday: "short" }) : String(d.getDate());
};

const fullDate = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("ro-RO", { day: "numeric", month: "long" });

export default function StatsPage({ currentId, refreshKey, onSelect, onArtistClick }: Props) {
  const [days, setDays] = useState(30);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // La schimbarea perioadei arătăm skeleton-ul; la o piesă nouă reîmprospătăm în liniște
  useEffect(() => {
    setLoading(true);
  }, [days]);

  useEffect(() => {
    let cancelled = false;
    getStats(days)
      .then((s) => {
        if (cancelled) return;
        setStats(s);
        setError(false);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [days, refreshKey]);

  const maxTrack = stats?.topTracks[0]?.plays ?? 1;
  const maxArtist = stats?.topArtists[0]?.plays ?? 1;
  const maxDay = Math.max(1, ...(stats?.perDay.map((d) => d.plays) ?? [0]));

  return (
    <div className="stats-page">
      <div className="stats-head">
        <h1 className="greeting">Statisticile tale</h1>
        <div className="stats-periods" role="tablist">
          {PERIODS.map((p) => (
            <button
              key={p.days}
              role="tab"
              aria-selected={days === p.days}
              className={`stats-period ${days === p.days ? "active" : ""}`}
              onClick={() => setDays(p.days)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {loading && <TrackListSkeleton rows={5} />}

      {!loading && error && (
        <p className="stats-empty">Nu am putut încărca statisticile. Rulează backend-ul?</p>
      )}

      {!loading && !error && stats && stats.plays === 0 && (
        <p className="stats-empty">
          Încă nu ai ascultat nimic în perioada asta. Pornește o piesă și revino aici.
        </p>
      )}

      {!loading && !error && stats && stats.plays > 0 && (
        <>
          <div className="stats-cards">
            <div className="stats-card">
              <div className="stats-card-value">{stats.plays}</div>
              <div className="stats-card-label">{stats.plays === 1 ? "ascultare" : "ascultări"}</div>
            </div>
            <div className="stats-card">
              <div className="stats-card-value">{formatMinutes(stats.minutes)}</div>
              <div className="stats-card-label">de muzică</div>
            </div>
            <div className="stats-card">
              <div className="stats-card-value">{stats.distinctTracks}</div>
              <div className="stats-card-label">{stats.distinctTracks === 1 ? "piesă" : "piese diferite"}</div>
            </div>
            <div className="stats-card">
              <div className="stats-card-value">{stats.distinctArtists}</div>
              <div className="stats-card-label">{stats.distinctArtists === 1 ? "artist" : "artiști diferiți"}</div>
            </div>
          </div>

          {stats.perDay.length > 0 && (
            <>
              <h2 className="section-title">Activitate</h2>
              <div className="stats-activity">
                {stats.perDay.map((d, i) => {
                  const showLabel =
                    stats.perDay.length <= 7 || i % 5 === 0 || i === stats.perDay.length - 1;
                  return (
                    <div
                      key={d.date}
                      className="stats-day"
                      title={`${fullDate(d.date)}: ${count(d.plays, "ascultare", "ascultări")}`}
                    >
                      <div
                        className={`stats-day-bar ${d.plays === 0 ? "empty" : ""}`}
                        style={{ height: `${(d.plays / maxDay) * 100}%` }}
                      />
                      <span className="stats-day-label">{showLabel ? dayLabel(d.date, stats.days) : " "}</span>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          <div className="stats-columns">
            <section>
              <h2 className="section-title">Top piese</h2>
              <div className="stats-list">
                {stats.topTracks.map(({ track, plays }, i) => (
                  <button
                    key={track.id}
                    className={`stats-row ${track.id === currentId ? "active" : ""}`}
                    onClick={() => track.filePath && onSelect(track)}
                    title={track.filePath ? `Redă „${track.title}"` : track.title}
                  >
                    <span className="stats-rank">{i + 1}</span>
                    <Cover key={track.id + (track.coverPath ?? "")} track={track} />
                    <div className="stats-row-main">
                      <div className="stats-row-title">{track.title}</div>
                      <div className="stats-row-sub">{track.artist ?? "Artist necunoscut"}</div>
                      <div className="stats-meter">
                        <div className="stats-meter-fill" style={{ width: `${(plays / maxTrack) * 100}%` }} />
                      </div>
                    </div>
                    <span className="stats-count">{count(plays, "ascultare", "ascultări")}</span>
                  </button>
                ))}
              </div>
            </section>

            <section>
              <h2 className="section-title">Top artiști</h2>
              <div className="stats-list">
                {stats.topArtists.map(({ name, plays }, i) => {
                  const h = hue(name);
                  return (
                    <button
                      key={name}
                      className="stats-row"
                      onClick={() => onArtistClick(name)}
                      title={`Deschide pagina lui ${name}`}
                    >
                      <span className="stats-rank">{i + 1}</span>
                      <div
                        className="stats-avatar"
                        style={{
                          background: `linear-gradient(135deg, hsl(${h} 65% 42%), hsl(${(h + 45) % 360} 70% 22%))`,
                        }}
                      >
                        {name.charAt(0).toUpperCase()}
                      </div>
                      <div className="stats-row-main">
                        <div className="stats-row-title">{name}</div>
                        <div className="stats-meter">
                          <div className="stats-meter-fill" style={{ width: `${(plays / maxArtist) * 100}%` }} />
                        </div>
                      </div>
                      <span className="stats-count">{count(plays, "ascultare", "ascultări")}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          <p className="stats-note">
            Minutele sunt estimate din durata pieselor pornite. O piesă pe care o schimbi repede se numără tot întreagă.
          </p>
        </>
      )}
    </div>
  );
}