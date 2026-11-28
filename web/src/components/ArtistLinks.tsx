import { Fragment } from "react";
import { splitArtists } from "../artists";
import "./ArtistLinks.css";

type Props = {
  artist: string | null | undefined;
  onArtistClick?: (name: string) => void;
};

// Numele artiștilor unei piese, fiecare apăsabil (duce la pagina lui).
// „Denis Ramniceanu ft. Babasha" devine două link-uri separate.
export default function ArtistLinks({ artist, onArtistClick }: Props) {
  const names = splitArtists(artist ?? "");
  if (names.length === 0) return <>Artist Necunoscut</>;
  if (!onArtistClick) return <>{artist}</>;

  return (
    <>
      {names.map((name, i) => (
        <Fragment key={name}>
          {i > 0 && ", "}
          <span
            className="artist-name-link"
            role="link"
            tabIndex={0}
            title={`Deschide pagina lui ${name}`}
            onClick={(e) => {
              e.stopPropagation(); // nu deschidem ecranul mare și nu pornim piesa
              onArtistClick(name);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.stopPropagation();
                onArtistClick(name);
              }
            }}
          >
            {name}
          </span>
        </Fragment>
      ))}
    </>
  );
}