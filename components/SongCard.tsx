"use client";

import { motion } from "framer-motion";
import { EqualizerMark } from "./EqualizerMark";

const item = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
  },
};

// Deterministic hue from the song so each placeholder is distinct but cohesive.
function hue(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
  return h;
}

function spotifySearch(query: string): string {
  return `https://open.spotify.com/search/${encodeURIComponent(query)}`;
}

export function SongCard({
  rank,
  song,
  artist,
  reason,
}: {
  rank: number;
  song: string;
  artist: string;
  reason: string;
}) {
  const h = hue(song + artist);
  const h2 = (h + 40) % 360;

  return (
    <motion.a
      variants={item}
      href={spotifySearch(`${artist} ${song}`)}
      target="_blank"
      rel="noreferrer"
      className="group flex flex-col overflow-hidden rounded-xl border border-line bg-surface transition-colors hover:border-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
    >
      <div
        className="relative flex aspect-square w-full items-center justify-center"
        style={{
          background: `linear-gradient(140deg, hsl(${h} 45% 24%), hsl(${h2} 55% 13%))`,
        }}
      >
        <EqualizerMark size={34} color="rgba(255,255,255,0.5)" bars={4} />
        <span className="absolute left-3 top-3 font-mono text-[11px] text-white/60">
          {String(rank).padStart(2, "0")}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 font-medium leading-snug text-ink">{song}</h3>
        <p className="mt-0.5 text-sm text-sub">{artist}</p>
        <p className="mt-2 flex-1 text-[13px] leading-relaxed text-faint">
          {reason}
        </p>
        <span className="mt-3 inline-flex items-center gap-1 text-[13px] text-green opacity-80 transition-opacity group-hover:opacity-100">
          Open in Spotify <span aria-hidden="true">↗</span>
        </span>
      </div>
    </motion.a>
  );
}
