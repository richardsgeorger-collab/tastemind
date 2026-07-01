import Anthropic from "@anthropic-ai/sdk";
import type { ClaudePayload } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = "claude-sonnet-4-6";

const SYSTEM = `You are a discerning music critic with encyclopedic knowledge across genres, scenes, and eras. You read a person's listening data and reveal what it says about them, then recommend music with precision and confidence — the way a friend with impeccable taste would. You respond with a single valid JSON object only: never markdown fences, never commentary before or after.`;

function fmtTracks(arr: { name: string; artist: string; popularity: number }[]) {
  return arr
    .slice(0, 50)
    .map((t, i) => `${i + 1}. ${t.name} — ${t.artist} (popularity ${t.popularity})`)
    .join("\n");
}

function fmtArtists(arr: { name: string; genres: string[] }[]) {
  return arr
    .slice(0, 20)
    .map(
      (a, i) =>
        `${i + 1}. ${a.name}${
          a.genres.length ? ` [${a.genres.slice(0, 4).join(", ")}]` : ""
        }`,
    )
    .join("\n");
}

function fmtRecent(arr: { name: string; artist: string }[]) {
  return arr
    .slice(0, 50)
    .map((t, i) => `${i + 1}. ${t.name} — ${t.artist}`)
    .join("\n");
}

function buildPrompt(p: ClaudePayload): string {
  return `Here is a listener's Spotify data.

## Top tracks — last 4 weeks
${fmtTracks(p.topTracksShort) || "(none)"}

## Top tracks — last 6 months
${fmtTracks(p.topTracksMedium) || "(none)"}

## Top artists (with genres)
${fmtArtists(p.topArtists) || "(none)"}

## Recently played
${fmtRecent(p.recentlyPlayed) || "(none)"}

Analyze this listener's taste and respond with ONLY a JSON object of exactly this shape:
{
  "tasteProfile": string,           // 3-4 sentences, written to the listener as "you", vivid and specific, naming real patterns and artists from their data. No generic filler, no hedging.
  "moodBreakdown": [                 // 4 to 6 segments, ordered largest first
    { "label": string, "percentage": number }   // label is an evocative mood/genre like "melancholic indie" or "driving electronic"; percentages are integers that sum to exactly 100
  ],
  "songRecommendations": [           // EXACTLY 10 items
    { "song": string, "artist": string, "reason": string }   // reason is ONE sentence connecting it to their taste
  ],
  "artistRecommendations": [         // EXACTLY 5 items
    { "artist": string, "reason": string }   // artists they likely have not heard but would love
  ]
}

Rules:
- Do NOT recommend any song or artist that already appears in the lists above.
- moodBreakdown percentages must be integers that sum to exactly 100.
- Be specific and confident, like a critic who knows this person. Avoid "you might like" — make calls.`;
}

function extractJson(text: string): any | null {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    // Fall back to the outermost brace pair.
  }
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start >= 0 && end > start) {
    try {
      return JSON.parse(cleaned.slice(start, end + 1));
    } catch {
      return null;
    }
  }
  return null;
}

export async function POST(req: Request) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "The server is missing ANTHROPIC_API_KEY. Add it to .env.local." },
      { status: 500 },
    );
  }

  let payload: ClaudePayload;
  try {
    payload = (await req.json()) as ClaudePayload;
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const hasData =
    (payload.topTracksShort?.length ?? 0) +
      (payload.topTracksMedium?.length ?? 0) +
      (payload.recentlyPlayed?.length ?? 0) >
    0;
  if (!hasData) {
    return Response.json(
      {
        error:
          "Spotify returned no listening history for this account yet. Listen to a few tracks and try again.",
      },
      { status: 422 },
    );
  }

  const client = new Anthropic({ apiKey });

  try {
    const message = await client.messages.create({
      model: MODEL,
      max_tokens: 4000,
      system: SYSTEM,
      messages: [{ role: "user", content: buildPrompt(payload) }],
    });

    const text = message.content
      .filter((block) => block.type === "text")
      .map((block) => (block as { text: string }).text)
      .join("\n");

    const parsed = extractJson(text);
    if (!parsed || typeof parsed.tasteProfile !== "string") {
      return Response.json(
        { error: "Claude's analysis could not be parsed. Try refreshing." },
        { status: 502 },
      );
    }

    return Response.json(parsed);
  } catch (err: any) {
    const msg =
      err?.status === 401
        ? "The ANTHROPIC_API_KEY is invalid."
        : err?.message || "The analysis request failed.";
    return Response.json({ error: msg }, { status: 500 });
  }
}
