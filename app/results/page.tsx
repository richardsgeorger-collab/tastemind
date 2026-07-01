"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { MotionConfig, motion } from "framer-motion";
import { fetchListeningData, getStoredToken } from "@/lib/spotify";
import type { Analysis, ListeningData } from "@/lib/types";
import { Header } from "@/components/Header";
import { TasteProfile } from "@/components/TasteProfile";
import { MoodBar } from "@/components/MoodBar";
import { SongCard } from "@/components/SongCard";
import { ArtistRow } from "@/components/ArtistRow";
import { LoadingState } from "@/components/LoadingState";

type Phase = "loading" | "analyzing" | "done" | "error";

const songContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05, delayChildren: 0.05 } },
};

const fade = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const },
  },
};

function SectionLabel({
  children,
  right,
}: {
  children: ReactNode;
  right?: string;
}) {
  return (
    <div className="mb-6 flex items-baseline justify-between border-b border-line pb-3">
      <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-sub">
        {children}
      </h2>
      {right && <span className="font-mono text-[11px] text-faint">{right}</span>}
    </div>
  );
}

function ErrorView({
  message,
  onRetry,
}: {
  message: string | null;
  onRetry: () => void;
}) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
      <p className="text-lg font-light text-ink">We hit a snag</p>
      <p className="mt-2 max-w-md font-mono text-[13px] text-faint">
        {message ?? "Unknown error."}
      </p>
      <button
        onClick={onRetry}
        className="mt-6 rounded-full bg-green px-5 py-2.5 text-sm font-medium text-black transition-transform hover:scale-[1.02]"
      >
        Try again
      </button>
    </div>
  );
}

export default function ResultsPage() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("loading");
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ListeningData | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const started = useRef(false);

  const run = useCallback(
    async (opts?: { silent?: boolean }) => {
      const silent = !!opts?.silent;
      const token = getStoredToken();
      if (!token) {
        router.replace("/");
        return;
      }
      setError(null);
      if (silent) setRefreshing(true);
      else setPhase("loading");

      try {
        const listening = await fetchListeningData(token);
        setData(listening);
        if (!silent) setPhase("analyzing");

        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(listening.forClaude),
        });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || `Analysis failed (${res.status}).`);
        }
        const result = (await res.json()) as Analysis;
        if (!result?.tasteProfile) {
          throw new Error("The analysis came back empty. Try again.");
        }
        setAnalysis(result);
        setPhase("done");
      } catch (e: any) {
        setError(e?.message ?? "Something went wrong.");
        if (!silent) setPhase("error");
      } finally {
        if (silent) setRefreshing(false);
      }
    },
    [router],
  );

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (!getStoredToken()) {
      router.replace("/");
      return;
    }
    run();
  }, [run, router]);

  // First load, before we even have a profile.
  if (phase === "loading" && !data) {
    return (
      <LoadingState
        title="Reading your listening history"
        messages={[
          "Pulling your top tracks…",
          "Studying your top artists…",
          "Gathering recent plays…",
        ]}
      />
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <Header
        name={data?.profile.name ?? "You"}
        avatar={data?.profile.avatar ?? null}
        onRefresh={() => run({ silent: phase === "done" })}
        refreshing={refreshing || phase === "analyzing"}
      />

      <main className="mx-auto max-w-shell px-5 pb-24 pt-10 sm:pt-14">
        {phase === "analyzing" && !analysis && (
          <LoadingState
            title="Claude is analyzing your taste"
            messages={[
              "Finding the through-lines…",
              "Mapping your moods…",
              "Writing your recommendations…",
            ]}
          />
        )}

        {phase === "error" && !analysis && (
          <ErrorView message={error} onRetry={() => run()} />
        )}

        {analysis && data && (
          <div className="space-y-16 sm:space-y-20">
            {error && (
              <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                Couldn&rsquo;t refresh: {error}
              </p>
            )}

            <motion.div variants={fade} initial="hidden" animate="show">
              <TasteProfile text={analysis.tasteProfile} stats={data.stats} />
            </motion.div>

            {analysis.moodBreakdown?.length > 0 && (
              <motion.div variants={fade} initial="hidden" animate="show">
                <SectionLabel>Mood &amp; genre breakdown</SectionLabel>
                <MoodBar segments={analysis.moodBreakdown} />
              </motion.div>
            )}

            {analysis.songRecommendations?.length > 0 && (
              <motion.div variants={fade} initial="hidden" animate="show">
                <SectionLabel
                  right={`${Math.min(10, analysis.songRecommendations.length)} picks`}
                >
                  Recommended songs
                </SectionLabel>
                <motion.div
                  variants={songContainer}
                  initial="hidden"
                  animate="show"
                  className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                >
                  {analysis.songRecommendations.slice(0, 10).map((s, i) => (
                    <SongCard
                      key={`${s.song}-${i}`}
                      rank={i + 1}
                      song={s.song}
                      artist={s.artist}
                      reason={s.reason}
                    />
                  ))}
                </motion.div>
              </motion.div>
            )}

            {analysis.artistRecommendations?.length > 0 && (
              <motion.div variants={fade} initial="hidden" animate="show">
                <SectionLabel>Artists to discover</SectionLabel>
                <ArtistRow artists={analysis.artistRecommendations.slice(0, 5)} />
              </motion.div>
            )}

            <p className="pt-4 text-center font-mono text-[11px] text-faint">
              Analyzed fresh · nothing stored · powered by Claude (claude-sonnet-4-6)
            </p>
          </div>
        )}
      </main>
    </MotionConfig>
  );
}
