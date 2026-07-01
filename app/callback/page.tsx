"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { exchangeCodeForToken } from "@/lib/spotify";
import { EqualizerMark } from "@/components/EqualizerMark";

function CallbackInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const code = params.get("code");
    const state = params.get("state");
    const authError = params.get("error");
    const savedState = sessionStorage.getItem("tm_state");

    if (authError) {
      setError("Spotify authorization was cancelled.");
      return;
    }
    if (!code) {
      setError("No authorization code was returned by Spotify.");
      return;
    }
    if (!state || state !== savedState) {
      setError("Login state did not match. Please start again.");
      return;
    }

    exchangeCodeForToken(code)
      .then(() => router.replace("/results"))
      .catch((e: any) =>
        setError(e?.message ?? "Could not complete the Spotify login."),
      );
  }, [params, router]);

  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center px-6 text-center">
      <EqualizerMark size={40} color="#1db954" bars={5} />
      {error ? (
        <>
          <p className="mt-8 text-lg font-light text-ink">Login didn&rsquo;t finish</p>
          <p className="mt-2 max-w-sm font-mono text-[13px] text-faint">{error}</p>
          <button
            onClick={() => router.replace("/")}
            className="mt-6 rounded-full bg-green px-5 py-2.5 text-sm font-medium text-black transition-transform hover:scale-[1.02]"
          >
            Back to start
          </button>
        </>
      ) : (
        <>
          <p className="mt-8 text-lg font-light text-ink">Connecting to Spotify</p>
          <p className="mt-2 font-mono text-[13px] text-faint">
            Finishing your secure login…
          </p>
        </>
      )}
    </main>
  );
}

export default function CallbackPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-[100dvh] items-center justify-center">
          <EqualizerMark size={40} color="#1db954" bars={5} />
        </main>
      }
    >
      <CallbackInner />
    </Suspense>
  );
}
