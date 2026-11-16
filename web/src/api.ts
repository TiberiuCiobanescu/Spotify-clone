import type { Playlist, Track } from "./types";

const BASE = "http://localhost:8080/api";
const API = `${BASE}/tracks`;
const PLAYLISTS = `${BASE}/playlists`;

export const streamUrl = (id: number) => `${API}/${id}/stream`;

// Adresa pozei de copertă (sau null dacă piesa nu are). ?v= forțează reîncărcarea când se schimbă poza.
export const coverUrl = (t: Track) =>
  t.coverPath ? `${API}/${t.id}/cover?v=${encodeURIComponent(t.coverPath)}` : null;

/* ---------- Piese ---------- */

export async function getTracks(): Promise<Track[]> {
  const res = await fetch(API);
  if (!res.ok) throw new Error("Nu pot încărca piesele.");
  return res.json();
}

export type Mp3Info = {
  title: string | null;
  artist: string | null;
  durationSeconds: number | null;
  hasCover: boolean;
};

// Citește titlul, artistul și durata din fișierul MP3, înainte de încărcare
export async function analyzeMp3(file: File): Promise<Mp3Info | null> {
  try {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`${API}/analyze`, { method: "POST", body: formData });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

// Creează piesa (fișa), apoi încarcă fișierul MP3 (cartea) și, opțional, poza.
// Returnează un mesaj de eroare, sau null dacă totul a mers.
export async function addTrack(
  title: string,
  artist: string,
  file: File,
  cover?: File | null,
  durationSeconds?: number | null
): Promise<string | null> {
  const createRes = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, artist, durationSeconds: durationSeconds ?? null }),
  });
  if (!createRes.ok) return "Eroare la crearea piesei.";

  const created: Track = await createRes.json();
  const formData = new FormData();
  formData.append("file", file);

  const uploadRes = await fetch(`${API}/${created.id}/upload`, {
    method: "POST",
    body: formData,
  });
  if (!uploadRes.ok) return "Piesa a fost creată, dar upload-ul a eșuat.";

  if (cover) {
    const coverData = new FormData();
    coverData.append("file", cover);
    const coverRes = await fetch(`${API}/${created.id}/cover`, {
      method: "POST",
      body: coverData,
    });
    if (!coverRes.ok) return "Piesa a fost adăugată, dar poza nu s-a încărcat.";
  }

  return null;
}

export async function deleteTrack(id: number): Promise<boolean> {
  const res = await fetch(`${API}/${id}`, { method: "DELETE" });
  return res.ok;
}

// Marchează sau demarchează o piesă ca apreciată; întoarce piesa actualizată
export async function setLiked(id: number, liked: boolean): Promise<Track | null> {
  const res = await fetch(`${API}/${id}/like?liked=${liked}`, { method: "PUT" });
  return res.ok ? res.json() : null;
}

/* ---------- Playlisturi ---------- */

export async function getPlaylists(): Promise<Playlist[]> {
  const res = await fetch(PLAYLISTS);
  if (!res.ok) throw new Error("Nu pot încărca playlisturile.");
  return res.json();
}

export async function createPlaylist(name: string): Promise<boolean> {
  const res = await fetch(PLAYLISTS, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  return res.ok;
}

export async function deletePlaylist(id: number): Promise<boolean> {
  const res = await fetch(`${PLAYLISTS}/${id}`, { method: "DELETE" });
  return res.ok;
}

export async function addToPlaylist(playlistId: number, trackId: number): Promise<boolean> {
  const res = await fetch(`${PLAYLISTS}/${playlistId}/tracks/${trackId}`, { method: "POST" });
  return res.ok;
}

export async function removeFromPlaylist(playlistId: number, trackId: number): Promise<boolean> {
  const res = await fetch(`${PLAYLISTS}/${playlistId}/tracks/${trackId}`, { method: "DELETE" });
  return res.ok;
}

/* ---------- Editare ---------- */

// Schimbă titlul și artistul; întoarce piesa actualizată
export async function updateTrack(id: number, title: string, artist: string): Promise<Track | null> {
  const res = await fetch(`${API}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, artist }),
  });
  return res.ok ? res.json() : null;
}

// Înlocuiește poza de copertă; întoarce piesa actualizată
export async function uploadCover(id: number, file: File): Promise<Track | null> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${API}/${id}/cover`, { method: "POST", body: formData });
  return res.ok ? res.json() : null;
}