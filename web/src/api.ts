import type { Playlist, Track } from "./types";

// Adresa backendului: online vine din setarea VITE_API_URL, local rămâne localhost
const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8080/api";
const API = `${BASE}/tracks`;
const PLAYLISTS = `${BASE}/playlists`;

/* ---------- Sesiunea (token + username, păstrate în browser) ---------- */

const TOKEN_KEY = "musicapp_token";
const USER_KEY = "musicapp_user";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const getUsername = () => localStorage.getItem(USER_KEY);

export function saveSession(token: string, username: string) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, username);
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

// Ca fetch, dar adaugă tokenul. Dacă serverul răspunde 401, ieșim din cont.
async function authFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const res = await fetch(url, { ...init, headers });
  if (res.status === 401) {
    clearSession();
    window.dispatchEvent(new Event("auth-expired"));
  }
  return res;
}

/* ---------- Login și înregistrare ---------- */

export type AuthResult = { ok: true; username: string } | { ok: false; error: string };

async function authRequest(path: "login" | "register", username: string, password: string): Promise<AuthResult> {
  try {
    const res = await fetch(`${BASE}/auth/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data.error ?? "Ceva nu a mers. Încearcă din nou." };
    saveSession(data.token, data.username);
    return { ok: true, username: data.username };
  } catch {
    return { ok: false, error: "Nu mă pot conecta la server. Rulează backend-ul?" };
  }
}

export const login = (username: string, password: string) => authRequest("login", username, password);
export const register = (username: string, password: string) => authRequest("register", username, password);

/* ---------- Piese ---------- */

// Stream-ul și coperta: pentru piesele private serverul cere tokenul în adresă
// (<audio> și <img> nu pot trimite antetul Authorization)
const tokenParam = (first: boolean) => {
  const token = getToken();
  return token ? `${first ? "?" : "&"}token=${encodeURIComponent(token)}` : "";
};

export const streamUrl = (id: number) => `${API}/${id}/stream${tokenParam(true)}`;

// Adresa pozei de copertă (sau null dacă piesa nu are). ?v= forțează reîncărcarea când se schimbă poza.
export const coverUrl = (t: Track) =>
  t.coverPath
    ? `${API}/${t.id}/cover?v=${encodeURIComponent(t.coverPath)}${t.isPublic === false ? tokenParam(false) : ""}`
    : null;

export async function getTracks(): Promise<Track[]> {
  const res = await authFetch(API);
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
    const res = await authFetch(`${API}/analyze`, { method: "POST", body: formData });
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
  const createRes = await authFetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, artist, durationSeconds: durationSeconds ?? null }),
  });
  if (!createRes.ok) return "Eroare la crearea piesei.";

  const created: Track = await createRes.json();
  const formData = new FormData();
  formData.append("file", file);

  const uploadRes = await authFetch(`${API}/${created.id}/upload`, {
    method: "POST",
    body: formData,
  });
  if (!uploadRes.ok) return "Piesa a fost creată, dar upload-ul a eșuat.";

  if (cover) {
    const coverData = new FormData();
    coverData.append("file", cover);
    const coverRes = await authFetch(`${API}/${created.id}/cover`, {
      method: "POST",
      body: coverData,
    });
    if (!coverRes.ok) return "Piesa a fost adăugată, dar poza nu s-a încărcat.";
  }

  return null;
}

export async function deleteTrack(id: number): Promise<boolean> {
  const res = await authFetch(`${API}/${id}`, { method: "DELETE" });
  return res.ok;
}

// Marchează sau demarchează o piesă ca apreciată; întoarce piesa actualizată
export async function setLiked(id: number, liked: boolean): Promise<Track | null> {
  const res = await authFetch(`${API}/${id}/like?liked=${liked}`, { method: "PUT" });
  return res.ok ? res.json() : null;
}

// Schimbă titlul și artistul; întoarce piesa actualizată
export async function updateTrack(id: number, title: string, artist: string): Promise<Track | null> {
  const res = await authFetch(`${API}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, artist }),
  });
  return res.ok ? res.json() : null;
}

// Publică sau privată; întoarce piesa actualizată
export async function setVisibility(id: number, isPublic: boolean): Promise<Track | null> {
  const res = await authFetch(`${API}/${id}/visibility?public=${isPublic}`, { method: "PUT" });
  return res.ok ? res.json() : null;
}

// Înlocuiește poza de copertă; întoarce piesa actualizată
export async function uploadCover(id: number, file: File): Promise<Track | null> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await authFetch(`${API}/${id}/cover`, { method: "POST", body: formData });
  return res.ok ? res.json() : null;
}

/* ---------- Playlisturi ---------- */

export async function getPlaylists(): Promise<Playlist[]> {
  const res = await authFetch(PLAYLISTS);
  if (!res.ok) throw new Error("Nu pot încărca playlisturile.");
  return res.json();
}

export async function createPlaylist(name: string): Promise<boolean> {
  const res = await authFetch(PLAYLISTS, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  return res.ok;
}

export async function deletePlaylist(id: number): Promise<boolean> {
  const res = await authFetch(`${PLAYLISTS}/${id}`, { method: "DELETE" });
  return res.ok;
}

export async function addToPlaylist(playlistId: number, trackId: number): Promise<boolean> {
  const res = await authFetch(`${PLAYLISTS}/${playlistId}/tracks/${trackId}`, { method: "POST" });
  return res.ok;
}

export async function removeFromPlaylist(playlistId: number, trackId: number): Promise<boolean> {
  const res = await authFetch(`${PLAYLISTS}/${playlistId}/tracks/${trackId}`, { method: "DELETE" });
  return res.ok;
}

/* ---------- Istoric de ascultare ---------- */

// Anunță backendul că ai pornit o piesă (dacă eșuează, nu e grav)
export async function recordPlay(trackId: number): Promise<void> {
  try {
    await authFetch(`${BASE}/history/${trackId}`, { method: "POST" });
  } catch {
    // ignorăm: istoricul nu e esențial
  }
}

// Ultimele piese ascultate de utilizatorul curent
export async function getRecent(): Promise<Track[]> {
  const res = await authFetch(`${BASE}/history/recent`);
  if (!res.ok) throw new Error("Nu pot încărca istoricul.");
  return res.json();
}

/* ---------- Statistici ---------- */

export type TopTrack = { track: Track; plays: number };
export type TopArtist = { name: string; plays: number };
export type DayCount = { date: string; plays: number };
export type Stats = {
  days: number;
  plays: number;
  minutes: number;
  distinctTracks: number;
  distinctArtists: number;
  topTracks: TopTrack[];
  topArtists: TopArtist[];
  perDay: DayCount[];
};

// days = 7, 30 sau 0 (tot timpul)
export async function getStats(days: number): Promise<Stats> {
  const res = await authFetch(`${BASE}/stats?days=${days}`);
  if (!res.ok) throw new Error("Nu pot încărca statisticile.");
  return res.json();
}

/* ---------- Încărcare cu progres ---------- */

// Ca authFetch, dar cu XMLHttpRequest, ca să putem afla cât s-a încărcat
function uploadWithProgress(
  url: string,
  body: FormData,
  onProgress?: (fraction: number) => void
): Promise<{ ok: boolean; status: number }> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    const token = getToken();
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      if (xhr.status === 401) {
        clearSession();
        window.dispatchEvent(new Event("auth-expired"));
      }
      resolve({ ok: xhr.status >= 200 && xhr.status < 300, status: xhr.status });
    };
    xhr.onerror = () => resolve({ ok: false, status: 0 });
    xhr.send(body);
  });
}

// Creează piesa, încarcă MP3-ul (cu progres) și, opțional, poza.
// Returnează un mesaj de eroare, sau null dacă totul a mers.
export async function addTrackWithProgress(
  title: string,
  artist: string,
  file: File,
  cover: File | null,
  durationSeconds: number | null,
  onProgress: (fraction: number) => void,
  isPublic: boolean = true
): Promise<string | null> {
  let created: Track;
  try {
    const createRes = await authFetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, artist, durationSeconds, isPublic }),
    });
    if (!createRes.ok) return "Eroare la crearea piesei.";
    created = await createRes.json();
  } catch {
    return "Nu mă pot conecta la server. Rulează backend-ul?";
  }

  const formData = new FormData();
  formData.append("file", file);
  const upload = await uploadWithProgress(`${API}/${created.id}/upload`, formData, onProgress);
  if (!upload.ok) {
    // nu lăsăm în librărie o piesă fără fișier
    await deleteTrack(created.id).catch(() => false);
    if (upload.status === 413) return "Fișierul e prea mare pentru server.";
    if (upload.status === 0) return "Conexiunea s-a întrerupt. Încearcă din nou.";
    return "Încărcarea fișierului a eșuat.";
  }

  if (cover) {
    const coverData = new FormData();
    coverData.append("file", cover);
    const coverRes = await authFetch(`${API}/${created.id}/cover`, { method: "POST", body: coverData });
    if (!coverRes.ok) return "Piesa a fost adăugată, dar poza nu s-a încărcat.";
  }

  return null;
}

/* ---------- Cont și profil ---------- */

export type Account = {
  username: string;
  tracks: number;
  privateTracks: number;
  playlists: number;
  likes: number;
};

export async function getAccount(): Promise<Account> {
  const res = await authFetch(`${BASE}/account`);
  if (!res.ok) throw new Error("Nu pot încărca profilul.");
  return res.json();
}

// Întoarce null dacă a mers, altfel mesajul de eroare de la server
export async function changePassword(currentPassword: string, newPassword: string): Promise<string | null> {
  try {
    const res = await authFetch(`${BASE}/account/password`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    if (res.ok) return null;
    const data = await res.json().catch(() => ({}));
    return data.error ?? "Nu am putut schimba parola.";
  } catch {
    return "Nu mă pot conecta la server.";
  }
}

export async function renamePlaylist(id: number, name: string): Promise<boolean> {
  const res = await authFetch(`${PLAYLISTS}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  return res.ok;
}
/* ---------- Drepturi ---------- */

// Ești administrator? (atunci poți edita titlul, artistul și coperta oricărei piese)
export async function getIsAdmin(): Promise<boolean> {
  try {
    const res = await authFetch(`${API}/permissions`);
    if (!res.ok) return false;
    const data = await res.json();
    return data.admin === true;
  } catch {
    return false;
  }
}

/* ---------- Artiști ---------- */

const ARTISTS = `${BASE}/artists`;

// Ce trimite serverul pentru pagina unui artist.
// id e null când artistul nu are încă profil salvat (nimeni nu i-a pus poză sau bio).
// claimStatus: starea ultimei tale cereri de revendicare (null dacă n-ai trimis niciuna)
export type ArtistProfile = {
  id: number | null;
  name: string;
  bio: string | null;
  verified: boolean;
  hasPhoto: boolean;
  hasBanner: boolean;
  version: number;
  canEdit: boolean;
  claimable: boolean;
  claimStatus: "PENDING" | "APPROVED" | "REJECTED" | null;
  trackCount: number;
  bannerPosition: number; // ce parte din banner se vede: 0 = sus, 50 = mijloc, 100 = jos
};

export type ArtistPhoto = { id: number; name: string; key: string; version: number };

export type ArtistClaim = {
  id: number;
  artistName: string;
  username: string;
  message: string | null;
  createdAt: string;
};

export type ArtistImageKind = "photo" | "banner";

// Cheia după care recunoaștem un artist: litere mici, fără spații în plus (ca pe server)
export const artistKey = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();

// Pozele artiștilor sunt publice, deci nu trebuie token. ?v= forțează reîncărcarea după o schimbare.
export const artistImageUrl = (id: number, kind: ArtistImageKind, version: number) =>
  `${ARTISTS}/${id}/${kind}?v=${version}`;

// null = artistul nu există (nu apare în nicio piesă pe care o poți vedea)
export async function getArtistProfile(name: string): Promise<ArtistProfile | null> {
  const res = await authFetch(`${ARTISTS}/profile?name=${encodeURIComponent(name)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Nu pot încărca pagina artistului.");
  return res.json();
}

// Artiștii care au poză de profil (pentru cercurile de pe Acasă)
export async function getArtistPhotos(): Promise<ArtistPhoto[]> {
  try {
    const res = await authFetch(`${ARTISTS}/photos`);
    return res.ok ? await res.json() : [];
  } catch {
    return [];
  }
}

// Trimite cererea „Sunt acest artist". Întoarce null dacă a mers, altfel mesajul de eroare.
export async function claimArtist(name: string, message: string): Promise<string | null> {
  try {
    const res = await authFetch(`${ARTISTS}/claim`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, message }),
    });
    if (res.ok) return null;
    const data = await res.json().catch(() => ({}));
    return data.error ?? "Nu am putut trimite cererea.";
  } catch {
    return "Nu mă pot conecta la server.";
  }
}

// Încarcă poza de profil sau bannerul. Întoarce profilul nou sau un mesaj de eroare.
export async function uploadArtistImage(
  id: number,
  kind: ArtistImageKind,
  file: File
): Promise<ArtistProfile | string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return "Alege o poză JPG, PNG sau WEBP.";
  }
  if (file.size > 8 * 1024 * 1024) return "Poza e prea mare (maxim 8 MB).";
  try {
    const formData = new FormData();
    formData.append("file", file);
    const res = await authFetch(`${ARTISTS}/${id}/${kind}`, { method: "POST", body: formData });
    if (res.status === 403) return "Nu ai voie să editezi acest artist.";
    if (!res.ok) return "Poza nu s-a încărcat. Încearcă din nou.";
    return await res.json();
  } catch {
    return "Nu mă pot conecta la server.";
  }
}

export async function deleteArtistImage(id: number, kind: ArtistImageKind): Promise<ArtistProfile | null> {
  const res = await authFetch(`${ARTISTS}/${id}/${kind}`, { method: "DELETE" });
  return res.ok ? res.json() : null;
}

export async function updateArtistBio(id: number, bio: string): Promise<ArtistProfile | null> {
  const res = await authFetch(`${ARTISTS}/${id}/bio`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ bio }),
  });
  return res.ok ? res.json() : null;
}

// Salvează ce parte din banner se vede (0 = sus, 100 = jos)
export async function updateBannerPosition(id: number, position: number): Promise<ArtistProfile | null> {
  const res = await authFetch(`${ARTISTS}/${id}/banner-position`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ position: Math.round(position) }),
  });
  return res.ok ? res.json() : null;
}

// Cererile care așteaptă aprobare. null = nu ești administrator (secțiunea se ascunde).
export async function getArtistClaims(): Promise<ArtistClaim[] | null> {
  try {
    const res = await authFetch(`${ARTISTS}/claims`);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

export async function approveClaim(id: number): Promise<boolean> {
  const res = await authFetch(`${ARTISTS}/claims/${id}/approve`, { method: "POST" });
  return res.ok;
}

export async function rejectClaim(id: number): Promise<boolean> {
  const res = await authFetch(`${ARTISTS}/claims/${id}/reject`, { method: "POST" });
  return res.ok;
}

// Anunță restul aplicației (de ex. cercurile de pe Acasă) că s-a schimbat poza unui artist
export const ARTIST_UPDATED_EVENT = "artist-updated";
export const notifyArtistUpdated = () => window.dispatchEvent(new Event(ARTIST_UPDATED_EVENT));

// Piesele artistului ascultate cel mai des în ultimele `days` zile, de toți utilizatorii
export type PopularTrack = { trackId: number; plays: number };

export async function getPopularTracks(name: string, days = 30): Promise<PopularTrack[]> {
  try {
    const res = await authFetch(`${ARTISTS}/popular?name=${encodeURIComponent(name)}&days=${days}`);
    return res.ok ? await res.json() : [];
  } catch {
    return [];
  }
}