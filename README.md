# TasteMind

A Spotify-connected music recommender. Log in with your own Spotify account,
and TasteMind hands your listening history to Claude (`claude-sonnet-4-6`), which
writes you a **taste profile**, a **mood & genre breakdown**, and a set of
**deeply personalized recommendations** — each linking straight back to Spotify.

Nothing is stored. Every visit is a fresh analysis.

![TasteMind screenshot](public/screenshot.png)

> _Add your own screenshot at `public/screenshot.png` to replace this placeholder._

---

## What it does

After you connect Spotify, TasteMind fetches:

- Your **top 50 tracks** (last 4 weeks **and** last 6 months)
- Your **top 20 artists** (with genres)
- Your **50 most recently played** tracks

It sends this to Claude server-side, which returns:

- A **taste profile** — 3–4 sentences on your music personality
- A **mood / genre breakdown** — an animated, segmented meter (e.g. _"40% melancholic indie, 30% driving electronic…"_)
- **10 song recommendations** — each with a one-line reason you'll love it
- **5 artist recommendations** you probably haven't heard

Every song and artist links directly to Spotify. A **Refresh** button re-runs the
whole analysis.

---

## Tech stack

- **Next.js 14** (App Router) + **TypeScript**
- **Tailwind CSS** · **Framer Motion**
- **Spotify Web API** via OAuth **Authorization Code + PKCE** (no client secret)
- **Anthropic API** (`claude-sonnet-4-6`) — called server-side in `app/api/analyze/route.ts`

---

## Prerequisites

- **Node.js 18.17+**
- A **Spotify account** (free works)
- A **Spotify developer app** (free — steps below)
- An **Anthropic API key** — create one at <https://console.anthropic.com>

---

## 1. Create a Spotify developer app

1. Go to the **Spotify Developer Dashboard**: <https://developer.spotify.com/dashboard>
2. Log in and click **Create app**.
3. Fill in:
   - **App name**: `TasteMind` (anything you like)
   - **App description**: anything
   - **Redirect URI**: add exactly **`http://127.0.0.1:3000/callback`**
     - ⚠️ Spotify requires the loopback IP `127.0.0.1` for local development — `localhost` is no longer accepted. The URI must match _exactly_, including the path `/callback`.
   - **Which API/SDKs**: check **Web API**.
4. Agree to the terms and click **Save**.
5. Open the app's **Settings** and copy the **Client ID**.
   - You do **not** need the Client Secret — this app uses PKCE.

> Deploying to a real domain later? Add that origin's redirect URI too, e.g.
> `https://yourdomain.com/callback`, and visit the app from that domain.

---

## 2. Configure environment variables

Copy the example file and fill it in:

```bash
cp .env.local.example .env.local
```

```dotenv
# .env.local
NEXT_PUBLIC_SPOTIFY_CLIENT_ID=your_spotify_client_id_here
ANTHROPIC_API_KEY=your_anthropic_api_key_here
```

- `NEXT_PUBLIC_SPOTIFY_CLIENT_ID` is safe to expose — PKCE needs no secret.
- `ANTHROPIC_API_KEY` is used **only** server-side and is never sent to the browser.

---

## 3. Install and run

```bash
npm install
npm run dev
```

Then open **<http://127.0.0.1:3000>**.

> ⚠️ **Use `127.0.0.1`, not `localhost`.** The browser origin has to match the
> redirect URI you registered with Spotify. If you open `http://localhost:3000`
> the login will fail with a redirect-URI mismatch.

---

## How the auth flow works

1. **`/`** — the landing page generates a PKCE code challenge and sends you to
   Spotify to authorize.
2. **`/callback`** — exchanges the returned code for an access token (in the
   browser, no secret), stored in `sessionStorage` for the session only.
3. **`/results`** — fetches your listening data, posts it to `/api/analyze`,
   and renders the analysis.

The Spotify token lives in `sessionStorage` and is cleared when you close the
tab. No listening data, tokens, or analyses are persisted anywhere.

---

## Project structure

```
app/
  layout.tsx            Root layout + fonts (Inter, JetBrains Mono)
  globals.css           Design tokens + equalizer animation
  page.tsx              Landing (Spotify login)
  callback/page.tsx     OAuth (PKCE) token exchange
  results/page.tsx      Results orchestration + layout
  api/analyze/route.ts  Server-side Claude analysis
components/             Header, TasteProfile, MoodBar, SongCard, ArtistRow, …
lib/
  spotify.ts            PKCE auth + Spotify Web API calls
  types.ts              Shared types
```

---

## Troubleshooting

- **"redirect URI mismatch"** — the URI in your Spotify app settings must be
  exactly `http://127.0.0.1:3000/callback`, and you must open the app at
  `http://127.0.0.1:3000`.
- **"The server is missing ANTHROPIC_API_KEY"** — add it to `.env.local` and
  restart `npm run dev`.
- **"Spotify returned no listening history"** — brand-new accounts have no top
  tracks yet. Listen to some music first, then refresh.
