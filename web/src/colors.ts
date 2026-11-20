import type { Track } from "./types";
import { coverUrl } from "./api";

export type RGB = [number, number, number];

// Culoarea de bază (verdele de acum), până alegi prima piesă
export const DEFAULT_ACCENT: RGB = [30, 215, 96];

// Aceeași formulă ca la coperțile generate, deci culorile se potrivesc
const hueOf = (text: string) => {
  let h = 0;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
};

function hslToRgb(h: number, s: number, l: number): RGB {
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return l - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)));
  };
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s, l];
}

// Culoarea trebuie să fie destul de vie și luminoasă ca să se vadă pe fundal închis
function normalize([r, g, b]: RGB): RGB {
  const [h, s, l] = rgbToHsl(r, g, b);
  return hslToRgb(h, Math.max(s, 0.55), Math.min(Math.max(l, 0.5), 0.66));
}

// Media culorilor din poză; pixelii colorați contează mai mult decât cei gri
function sampleImage(url: string): Promise<RGB> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const size = 24;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) throw new Error("no canvas");
        ctx.drawImage(img, 0, 0, size, size);
        const data = ctx.getImageData(0, 0, size, size).data;

        let r = 0;
        let g = 0;
        let b = 0;
        let total = 0;
        for (let i = 0; i < data.length; i += 4) {
          const max = Math.max(data[i], data[i + 1], data[i + 2]);
          const min = Math.min(data[i], data[i + 1], data[i + 2]);
          const weight = 0.1 + (max - min) / 255;
          r += data[i] * weight;
          g += data[i + 1] * weight;
          b += data[i + 2] * weight;
          total += weight;
        }
        resolve([Math.round(r / total), Math.round(g / total), Math.round(b / total)]);
      } catch (e) {
        reject(e);
      }
    };
    img.onerror = reject;
    img.src = url;
  });
}

const cache = new Map<string, RGB>();

export async function getAccent(track: Track): Promise<RGB> {
  const key = `${track.id}:${track.coverPath ?? ""}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const fallback = hslToRgb(hueOf(track.title), 0.7, 0.55);
  let color = fallback;

  const url = coverUrl(track);
  if (url) {
    try {
      color = normalize(await sampleImage(url));
    } catch {
      color = fallback;
    }
  }

  cache.set(key, color);
  return color;
}