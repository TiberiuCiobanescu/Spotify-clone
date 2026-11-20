import type { Track } from "./types";

// Despart textul "Youngrrr x RAVA" sau "Denis , Youngrrr feat X" în artiști separați
export function splitArtists(text: string | null | undefined): string[] {
  if (!text) return [];
  const parts = text
    .split(/\s*(?:,|&|\s+x\s+|\s+feat\.?\s+|\s+ft\.?\s+|\s+featuring\s+)\s*/i)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  // Scoatem dublurile (fără să ținem cont de litere mari/mici)
  const seen = new Set<string>();
  return parts.filter((p) => {
    const key = p.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Piesa conține artistul cu numele acesta?
export function trackHasArtist(track: Track, name: string): boolean {
  const key = name.toLowerCase();
  return splitArtists(track.artist).some((a) => a.toLowerCase() === key);
}