import type { Track } from "./types";

// Cheia după care recunoaștem același artist: litere mici, fără spații în plus ("RAVA" = "rava")
const key = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();

// Despart textul "Youngrrr x RAVA" sau "Denis , Youngrrr feat X" în artiști separați
export function splitArtists(text: string | null | undefined): string[] {
  if (!text) return [];
  const parts = text
    .split(/\s*(?:,|&|\s+x\s+|\s+feat\.?\s+|\s+ft\.?\s+|\s+featuring\s+)\s*/i)
    .map((p) => p.trim().replace(/\s+/g, " ").replace(/^[@_]+|_+$/g, "").trim())
    .filter((p) => p.length > 0);

  // Scoatem dublurile (fără să ținem cont de litere mari/mici)
  const seen = new Set<string>();
  return parts.filter((p) => {
    const k = key(p);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

// Titlul începe cu artiștii: "Denis Ramniceanu x youngrrr - Piesa"
// (cratimă urmată de spațiu, ca "Jay-Z" să nu fie tăiat)
const TITLE_PREFIX = /^(.+?)\s*[-–—]\s+/;

// Varianta cu cratima lipită: "Denis x youngrrr-Piesa". O folosim doar dacă înainte sunt
// mai mulți artiști (cu x, &, feat), ca "Jay-Z" să rămână întreg.
const TITLE_PREFIX_TIGHT = /^(.+?)\s*[-–—]/;

// Titlul are invitați: "Piesa ft. youngrrr", "Piesa (feat. A & B)"
const TITLE_FEAT = /(?:^|[\s([])(?:feat\.?|ft\.?|featuring)\s+([^)\]|–—-]+)/gi;

// Toți artiștii unei piese: cei din câmpul „artist" plus cei scriși în titlu.
// Din începutul titlului ("A x B - Piesa") îi luăm doar dacă măcar unul e deja în câmpul „artist"
// (sau câmpul e gol), ca un titlu ca "Colaj - Live" să nu creeze artistul „Colaj".
// Invitații marcați cu ft./feat. îi luăm mereu. Aceleași reguli ca pe server (ArtistNames.java).
export function trackArtists(track: Pick<Track, "artist" | "title">): string[] {
  const found = new Map<string, string>();
  for (const n of splitArtists(track.artist)) if (!found.has(key(n))) found.set(key(n), n);

  const title = (track.title ?? "").trim();
  if (title) {
    let prefix: string[] = [];
    const m = title.match(TITLE_PREFIX);
    if (m) {
      prefix = splitArtists(m[1]);
    } else {
      const t = title.match(TITLE_PREFIX_TIGHT);
      if (t && splitArtists(t[1]).length >= 2) prefix = splitArtists(t[1]);
    }
    if (prefix.length > 0) {
      // „A x B - Piesa" (mai mulți artiști) e sigur o listă de artiști; un singur nume îl luăm
      // doar dacă e deja la „artist" sau câmpul e gol
      const linked = found.size === 0 || prefix.length >= 2 || prefix.some((p) => found.has(key(p)));
      if (linked) for (const p of prefix) if (!found.has(key(p))) found.set(key(p), p);
    }
    for (const f of title.matchAll(TITLE_FEAT)) {
      for (const p of splitArtists(f[1])) if (!found.has(key(p))) found.set(key(p), p);
    }
  }
  return [...found.values()];
}

// Piesa conține artistul cu numele acesta? (în câmpul „artist" sau în titlu)
export function trackHasArtist(track: Track, name: string): boolean {
  const k = key(name);
  return trackArtists(track).some((a) => key(a) === k);
}