import { useState } from "react";
import "./Cover.css";
import type { Track } from "../types";
import { coverUrl } from "../api";

const hue = (text: string) => {
  let h = 0;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
};

type Props = { track: Track; className?: string };

export default function Cover({ track, className = "" }: Props) {
  const [failed, setFailed] = useState(false);
  const url = coverUrl(track);

  if (url && !failed) {
    return (
      <img
        src={url}
        alt=""
        className={`cover ${className}`}
        onError={() => setFailed(true)}
      />
    );
  }

  const h = hue(track.title);
  return (
    <div
      className={`cover cover-generated ${className}`}
      style={{
        background: `linear-gradient(135deg, hsl(${h} 65% 42%), hsl(${(h + 45) % 360} 70% 22%))`
      }}
    >
      {track.title.trim().charAt(0).toUpperCase() || "♫"}
    </div>
  );
}