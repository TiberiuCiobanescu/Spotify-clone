import { useEffect, useState } from "react";
import type { Playlist, Track } from "../types";
import { splitArtists } from "../artists";
import { ARTIST_UPDATED_EVENT, artistImageUrl, artistKey, getArtistPhotos, type ArtistPhoto } from "../api";
import Cover from "./Cover";
import PlaylistMosaic from "./PlaylistMosaic";
import "./HomeShelves.css";

type Props = {
  playlists: Playlist[];
  tracks: Track[];
  onOpenPlaylist: (id: number) => void;
  onArtistClick: (name: string) => void;
};

type ArtistInfo = {
  name: string;
  count: number;
  coverTrack: Track; // o piesă a artistului, de preferat cu copertă, pentru poza din cerc
};

// Artiștii cu cele mai multe piese, cel mult 12
function topArtists(tracks: Track[]): ArtistInfo[] {
  const map = new Map<string, ArtistInfo>();
  for (const t of tracks) {
    for (const name of splitArtists(t.artist)) {
      const key = name.toLowerCase();
      const found = map.get(key);
      if (!found) {
        map.set(key, { name, count: 1, coverTrack: t });
      } else {
        found.count++;
        if (!found.coverTrack.coverPath && t.coverPath) found.coverTrack = t;
      }
    }
  }
  return [...map.values()]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "ro"))
    .slice(0, 12);
}

// Pozele de profil ale artiștilor (cheie = numele cu litere mici → adresa pozei).
// Se reîncarcă singure când cineva schimbă o poză pe pagina artistului.
function useArtistPhotos(): Map<string, string> {
  const [photos, setPhotos] = useState<Map<string, string>>(new Map());

  useEffect(() => {
    const load = () =>
      getArtistPhotos().then((list: ArtistPhoto[]) =>
        setPhotos(new Map(list.map((p) => [p.key, artistImageUrl(p.id, "photo", p.version)])))
      );
    load();
    window.addEventListener(ARTIST_UPDATED_EVENT, load);
    return () => window.removeEventListener(ARTIST_UPDATED_EVENT, load);
  }, []);

  return photos;
}

// Rândurile care se derulează în lateral pe pagina Acasă: playlisturile tale și artiștii tăi
export default function HomeShelves({ playlists, tracks, onOpenPlaylist, onArtistClick }: Props) {
  const artists = topArtists(tracks);
  const photos = useArtistPhotos();

  return (
    <>
      {playlists.length > 0 && (
        <section className="shelf">
          <h2 className="section-title">Playlisturile tale</h2>
          <div className="shelf-row" role="list">
            {playlists.map((p) => (
              <button
                key={p.id}
                className="shelf-card"
                role="listitem"
                onClick={() => onOpenPlaylist(p.id)}
                title={p.name}
              >
                <PlaylistMosaic playlist={p} className="shelf-cover" />
                <span className="shelf-name">{p.name}</span>
                <span className="shelf-sub">
                  {p.tracks.length} {p.tracks.length === 1 ? "piesă" : "piese"}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {artists.length > 0 && (
        <section className="shelf">
          <h2 className="section-title">Artiștii tăi</h2>
          <div className="shelf-row" role="list">
            {artists.map((a) => (
              <button
                key={a.name}
                className="shelf-card artist"
                role="listitem"
                onClick={() => onArtistClick(a.name)}
                title={a.name}
              >
                <div className="shelf-artist-img">
                  {photos.has(artistKey(a.name)) ? (
                    <img src={photos.get(artistKey(a.name))} alt="" loading="lazy" />
                  ) : (
                    <Cover track={a.coverTrack} />
                  )}
                </div>
                <span className="shelf-name">{a.name}</span>
                <span className="shelf-sub">Artist</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </>
  );
}