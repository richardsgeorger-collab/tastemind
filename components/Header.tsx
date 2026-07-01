"use client";

import { EqualizerMark } from "./EqualizerMark";

interface Props {
  name: string;
  avatar: string | null;
  onRefresh: () => void;
  refreshing: boolean;
}

function RefreshIcon({ spinning }: { spinning: boolean }) {
  return (
    <svg
      className={spinning ? "animate-spin" : ""}
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <path d="M21 3v6h-6" />
    </svg>
  );
}

export function Header({ name, avatar, onRefresh, refreshing }: Props) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg/85 backdrop-blur">
      <div className="mx-auto flex max-w-shell items-center justify-between px-5 py-4">
        <a href="/" className="flex items-center gap-2.5">
          <EqualizerMark size={18} color="#1db954" bars={4} />
          <span className="text-[15px] font-semibold tracking-tight text-ink">
            TasteMind
          </span>
        </a>

        <div className="flex items-center gap-3">
          <button
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-full border border-line px-3.5 py-1.5 text-[13px] text-sub transition-colors hover:border-green/50 hover:text-green disabled:opacity-50 disabled:hover:border-line disabled:hover:text-sub"
          >
            <RefreshIcon spinning={refreshing} />
            {refreshing ? "Re-analyzing…" : "Refresh"}
          </button>

          <div className="flex items-center gap-2.5">
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatar}
                alt=""
                className="h-8 w-8 rounded-full object-cover"
              />
            ) : (
              <span className="grid h-8 w-8 place-items-center rounded-full bg-surface2 font-mono text-xs text-sub">
                {name?.[0]?.toUpperCase() ?? "?"}
              </span>
            )}
            <span className="hidden max-w-[140px] truncate text-[13px] text-sub sm:block">
              {name}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
