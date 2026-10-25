import { useEffect, useState } from "react";

type Track = {
  id: number;
  title: string;
  artist: string | null;
  durationSeconds: number | null;
  filePath: string | null;
};

const API = "http://localhost:8080/api/tracks";

function App() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [current, setCurrent] = useState<Track | null>(null);

  useEffect(() => {
    fetch(API)
      .then((res) => res.json())
      .then((data) => setTracks(data));
  }, []);

  return (
    <div style={{ maxWidth: 600, margin: "40px auto", fontFamily: "sans-serif" }}>
      <h1>Music App</h1>

      <ul style={{ listStyle: "none", padding: 0 }}>
        {tracks.map((t) => (
          <li
            key={t.id}
            onClick={() => t.filePath && setCurrent(t)}
            style={{
              padding: 12,
              borderBottom: "1px solid #ddd",
              cursor: t.filePath ? "pointer" : "not-allowed",
              opacity: t.filePath ? 1 : 0.5,
            }}
          >
            <strong>{t.title}</strong> - {t.artist ?? "Necunoscut"}
          </li>
        ))}
      </ul>

      {current && (
        <div style={{ marginTop: 24 }}>
          <p>Acum cântă: {current.title}</p>
          <audio controls autoPlay src={`${API}/${current.id}/stream`} />
        </div>
      )}
    </div>
  );
}

export default App;