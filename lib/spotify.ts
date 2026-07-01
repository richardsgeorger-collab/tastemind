// Spotify Authorization Code flow with PKCE — runs entirely in the browser,
// so no client secret is ever needed or stored.

import type {
  ClaudeArtist,
  ClaudeRecent,
  ClaudeTrack,
  ListeningData,
} from "./types";

const AUTH_ENDPOINT = "https://accounts.spotify.com/authorize";
const TOKEN_ENDPOINT = "https://accounts.spotify.com/api/token";
const API_BASE = "https://api.spotify.com/v1";

const SCOPES = [
  "user-top-read",
  "user-read-recently-played",
  "user-read-email",
  "user-read-private",
];

export const CLIENT_ID = process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID ?? "";

const STORE = {
  verifier: "tm_verifier",
  state: "tm_state",
  token: "tm_token",
  expires: "tm_expires",
};

function redirectUri(): string {
  return process.env.NEXT_PUBLIC_REDIRECT_URI ?? `${window.location.origin}/callback`;
}

function randomString(length: number): string {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";
  const values = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(values, (v) => chars[v % chars.length]).join("");
}

async function sha256(plain: string): Promise<ArrayBuffer> {
  return crypto.subtle.digest("SHA-256", new TextEncoder().encode(plain));
}

function base64url(buffer: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

export class SpotifyAuthError extends Error {}

/** Step 1: build the PKCE challenge and send the user to Spotify to authorize. */
export async function redirectToAuth(): Promise<void> {
  if (!CLIENT_ID) {
    throw new SpotifyAuthError(
      "Missing NEXT_PUBLIC_SPOTIFY_CLIENT_ID. Add it to .env.local and restart.",
    );
  }

  const verifier = randomString(64);
  const challenge = base64url(await sha256(verifier));
  const state = randomString(16);

  sessionStorage.setItem(STORE.verifier, verifier);
  sessionStorage.setItem(STORE.state, state);

  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: "code",
    redirect_uri: redirectUri(),
    scope: SCOPES.join(" "),
    code_challenge_method: "S256",
    code_challenge: challenge,
    state,
  });

  window.location.href = `${AUTH_ENDPOINT}?${params.toString()}`;
}

/** Step 2: exchange the returned code for an access token (PKCE, no secret). */
export async function exchangeCodeForToken(code: string): Promise<string> {
  const verifier = sessionStorage.getItem(STORE.verifier);
  if (!verifier) {
    throw new SpotifyAuthError(
      "Your login session expired before it finished. Please start again.",
    );
  }

  const body = new URLSearchParams({
    client_id: CLIENT_ID,
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri(),
    code_verifier: verifier,
  });

  const res = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!res.ok) {
    throw new SpotifyAuthError(
      "Spotify rejected the login. Check that this app's redirect URI matches your Spotify app settings exactly.",
    );
  }

  const data = await res.json();
  const token = data.access_token as string;
  const expiresAt = Date.now() + (data.expires_in as number) * 1000;

  sessionStorage.setItem(STORE.token, token);
  sessionStorage.setItem(STORE.expires, String(expiresAt));
  sessionStorage.removeItem(STORE.verifier);

  return token;
}

/** Returns a valid in-session token, or null if missing/expired. */
export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  const token = sessionStorage.getItem(STORE.token);
  const expires = Number(sessionStorage.getItem(STORE.expires) ?? 0);
  if (!token || Date.now() > expires) return null;
  return token;
}

export function logout(): void {
  sessionStorage.removeItem(STORE.token);
  sessionStorage.removeItem(STORE.expires);
}

async function spotifyGet<T = any>(path: string, token: string): Promise<T> {
  const res = await fetch(`${API_BASE}/${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) {
    logout();
    throw new SpotifyAuthError("Your Spotify session expired. Please log in again.");
  }
  if (!res.ok) {
    throw new Error(`Spotify request failed (${res.status}). Please try again.`);
  }
  return res.json();
}

function mapTrack(t: any): ClaudeTrack {
  return {
    name: t?.name ?? "Unknown",
    artist: (t?.artists ?? []).map((a: any) => a.name).join(", "),
    popularity: t?.popularity ?? 0,
  };
}

function titleCase(s: string): string {
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Step 3: pull everything Claude needs and derive a few headline stats. */
export async function fetchListeningData(token: string): Promise<ListeningData> {
  const [profile, short, medium, artists, recent] = await Promise.all([
    spotifyGet("me", token),
    spotifyGet("me/top/tracks?limit=50&time_range=short_term", token),
    spotifyGet("me/top/tracks?limit=50&time_range=medium_term", token),
    spotifyGet("me/top/artists?limit=20&time_range=medium_term", token),
    spotifyGet("me/player/recently-played?limit=50", token),
  ]);

  const topTracksShort: ClaudeTrack[] = (short.items ?? []).map(mapTrack);
  const topTracksMedium: ClaudeTrack[] = (medium.items ?? []).map(mapTrack);
  const topArtists: ClaudeArtist[] = (artists.items ?? []).map((a: any) => ({
    name: a?.name ?? "Unknown",
    genres: a?.genres ?? [],
  }));

  // Recently played repeats heavily — dedupe by track id/name.
  const seen = new Set<string>();
  const recentlyPlayed: ClaudeRecent[] = [];
  for (const item of recent.items ?? []) {
    const track = item?.track;
    if (!track) continue;
    const key = track.id ?? track.name;
    if (seen.has(key)) continue;
    seen.add(key);
    recentlyPlayed.push({
      name: track.name,
      artist: (track.artists ?? []).map((a: any) => a.name).join(", "),
    });
  }

  const trackNames = new Set<string>();
  for (const t of [...topTracksShort, ...topTracksMedium, ...recentlyPlayed]) {
    trackNames.add(t.name.toLowerCase());
  }

  const genreCount: Record<string, number> = {};
  for (const a of topArtists) {
    for (const g of a.genres) genreCount[g] = (genreCount[g] ?? 0) + 1;
  }
  const topGenre =
    Object.entries(genreCount).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "eclectic";

  return {
    profile: {
      name: profile.display_name || "You",
      avatar: profile.images?.[0]?.url ?? null,
    },
    stats: {
      tracksAnalyzed: trackNames.size,
      topArtist: topArtists[0]?.name ?? "—",
      topGenre: titleCase(topGenre),
    },
    forClaude: { topTracksShort, topTracksMedium, topArtists, recentlyPlayed },
  };
}
