"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getStoredToken, redirectToAuth } from "@/lib/spotify";
import { EqualizerMark } from "@/components/EqualizerMark";

export default function Landing() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (getStoredToken()) router.replace("/results");
  }, [router]);

  async function start() {
    setError(null);
    setBusy(true);
    try {
      await redirectToAuth();
    } catch (e: any) {
      setError(e?.message ?? "Could not start the Spotify login.");
      setBusy(false);
    }
  }

  return (
    <main className="relative mx-auto flex min-h-[100dvh] max-w-shell flex-col items-center justify-center px-6 text-center">
      <div className="mb-10 flex items-center gap-3">
        <EqualizerMark size={26} color="#1db954" bars={5} />
        <span className="text-lg font-semibold tracking-tight">TasteMind</span>
      </div>

      <p className="mb-6 font-mono text-xs uppercase tracking-[0.3em] text-faint">
        Spotify × Claude
      </p>

      <h1 className="max-w-2xl text-4xl font-light leading-[1.08] tracking-tight sm:text-5xl md:text-6xl">
        Your library,
        <br />
        read closely.
      </h1>

      <p className="mt-6 max-w-md text-[15px] leading-relaxed text-sub">
        TasteMind studies your top tracks, artists, and recent plays — then
        Claude writes you a taste profile and recommendations you&rsquo;ll
        actually want to hear.
      </p>

      <button
        onClick={start}
        disabled={busy}
        className="mt-9 inline-flex items-center gap-2.5 rounded-full bg-green px-6 py-3 text-[15px] font-medium text-black transition-transform hover:scale-[1.02] active:scale-100 disabled:opacity-70"
      >
        <EqualizerMark size={16} color="#0f0f0f" bars={4} animated={false} />
        {busy ? "Connecting…" : "Continue with Spotify"}
      </button>

      {error && (
        <p className="mt-5 max-w-sm font-mono text-[12px] leading-relaxed text-red-400">
          {error}
        </p>
      )}

      <p className="mt-6 font-mono text-[11px] text-faint">
        No account data is stored. Each session is a fresh analysis.
      </p>
    </main>
  );
}
