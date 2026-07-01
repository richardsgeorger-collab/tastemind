"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { MoodSegment } from "@/lib/types";

// Green leads (per the design system); the rest are muted data-viz tones.
const PALETTE = ["#1db954", "#7c5cff", "#f0a35e", "#4aa3df", "#e0556b", "#8a8f98"];

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

function useCountUp(target: number, run: boolean, duration = 1000) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!run) {
      setValue(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setValue(Math.round(target * easeOutCubic(p)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, run, duration]);
  return value;
}

function Legend({
  index,
  label,
  pct,
  animate,
}: {
  index: number;
  label: string;
  pct: number;
  animate: boolean;
}) {
  const value = useCountUp(pct, animate);
  return (
    <div className="flex items-center gap-3">
      <span
        className="h-2.5 w-2.5 shrink-0 rounded-sm"
        style={{ background: PALETTE[index % PALETTE.length] }}
      />
      <span className="flex-1 text-[15px] capitalize text-ink">{label}</span>
      <span className="font-mono text-sm tabular-nums text-sub">{value}%</span>
    </div>
  );
}

export function MoodBar({ segments }: { segments: MoodSegment[] }) {
  const reduce = useReducedMotion();
  const segs = segments.slice(0, 6);
  const total = segs.reduce((sum, s) => sum + (s.percentage || 0), 0) || 100;

  return (
    <div>
      {/* The fader track */}
      <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-surface2">
        {segs.map((s, i) => (
          <motion.div
            key={i}
            className="h-full"
            initial={{ width: 0 }}
            animate={{ width: `${((s.percentage || 0) / total) * 100}%` }}
            transition={{
              duration: reduce ? 0 : 1,
              delay: reduce ? 0 : 0.15 + i * 0.12,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{ background: PALETTE[i % PALETTE.length] }}
          />
        ))}
      </div>

      {/* The scale */}
      <div className="mt-2 flex justify-between font-mono text-[10px] text-faint">
        <span>0%</span>
        <span>100%</span>
      </div>

      {/* The readout */}
      <div className="mt-7 grid grid-cols-1 gap-x-10 gap-y-3.5 sm:grid-cols-2">
        {segs.map((s, i) => (
          <Legend
            key={i}
            index={i}
            label={s.label}
            pct={s.percentage || 0}
            animate={!reduce}
          />
        ))}
      </div>
    </div>
  );
}
