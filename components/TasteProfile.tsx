import type { ListeningStats } from "@/lib/types";

function Chip({ k, v }: { k: string; v: string }) {
  return (
    <span className="inline-flex items-baseline gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5">
      <span className="font-mono text-[10px] uppercase tracking-wider text-faint">
        {k}
      </span>
      <span className="max-w-[200px] truncate font-mono text-[13px] text-ink">
        {v}
      </span>
    </span>
  );
}

export function TasteProfile({
  text,
  stats,
}: {
  text: string;
  stats: ListeningStats;
}) {
  return (
    <section>
      <p className="mb-5 font-mono text-xs uppercase tracking-[0.25em] text-green">
        Your taste profile
      </p>
      <p className="max-w-3xl text-2xl font-light leading-[1.34] text-ink sm:text-[1.7rem] md:text-[2.1rem]">
        {text}
      </p>
      <div className="mt-9 flex flex-wrap gap-2.5">
        <Chip k="tracks analyzed" v={String(stats.tracksAnalyzed)} />
        <Chip k="top artist" v={stats.topArtist} />
        <Chip k="core genre" v={stats.topGenre} />
      </div>
    </section>
  );
}
