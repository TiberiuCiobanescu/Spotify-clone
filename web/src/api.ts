import type { Track } from "./types";

const API = "http://localhost:8080/api/tracks";

export const streamUrl = (id: number) => `${API}/${id}/stream`;

export async function getTracks(): Promise<Track[]> {
  const res = await fetch(API);
  if (!res.ok) throw new Error("Nu pot încărca piesele.");
  return res.json();
}

// Creează piesa (fișa), apoi încarcă fișierul MP3 (cartea).
// Returnează un mesaj de eroare, sau null dacă totul a mers.
export async function addTrack(
  title: string,
  artist: string,
  file: File
): Promise<string | null> {
  const createRes = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, artist }),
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

  return null;
}

export async function deleteTrack(id: number): Promise<boolean> {
  const res = await fetch(`${API}/${id}`, { method: "DELETE" });
  return res.ok;
}