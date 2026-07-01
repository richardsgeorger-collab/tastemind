"use client";

import { motion } from "framer-motion";
import type { ArtistRec } from "@/lib/types";

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
};

const item = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
  },
};

function hue(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
  return h;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

export function ArtistRow({ artists }: { artists: ArtistRec[] }) {
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5"
    >
      {artists.map((a, i) => {
        const h = hue(a.artist);
        return (
          <motion.a
            key={`${a.artist}-${i}`}
            variants={item}
            href={`https://open.spotify.com/search/${encodeURIComponent(a.artist)}`}
            target="_blank"
            rel="noreferrer"
            className="group flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
          >
            <span
              className="flex h-12 w-12 items-center justify-center rounded-full font-mono text-sm text-white/80"
              style={{
                background: `linear-gradient(140deg, hsl(${h} 45% 26%), hsl(${(h + 50) % 360} 55% 14%))`,
              }}
            >
              {initials(a.artist)}
            </span>
            <div>
              <h3 className="font-medium leading-snug text-ink">{a.artist}</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-faint">
                {a.reason}
              </p>
            </div>
            <span className="mt-auto inline-flex items-center gap-1 text-[13px] text-green opacity-80 transition-opacity group-hover:opacity-100">
              Open <span aria-hidden="true">↗</span>
            </span>
          </motion.a>
        );
      })}
    </motion.div>
  );
}
