"use client";

import { useEffect, useState } from "react";
import { EqualizerMark } from "./EqualizerMark";

export function LoadingState({
  title,
  messages,
}: {
  title: string;
  messages: string[];
}) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (messages.length <= 1) return;
    const id = setInterval(() => setI((p) => (p + 1) % messages.length), 1800);
    return () => clearInterval(id);
  }, [messages.length]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
      <EqualizerMark size={48} color="#1db954" bars={5} />
      <p className="mt-8 text-lg font-light text-ink">{title}</p>
      <p className="mt-2 font-mono text-[13px] text-faint">{messages[i]}</p>
    </div>
  );
}
