# Chitro · চিত্র

**Free, local-first AI motion graphics video studio for English and Bangla.**  
Turn a sentence, script, or voice recording into an animated video for Reels, Shorts, TikTok, Facebook, or YouTube — or an interactive playable web page — directly in your browser.

[![Live Demo](https://img.shields.io/badge/Live_App-chitro.chitrobd.workers.dev-orange?style=for-the-badge)](https://chitro.chitrobd.workers.dev)
[![Bangla Site](https://img.shields.io/badge/বাংলা_সংস্করণ-/bn-16a34a?style=for-the-badge)](https://chitro.chitrobd.workers.dev/bn)
[![Open Studio](https://img.shields.io/badge/Open_Studio-/app-2563eb?style=for-the-badge)](https://chitro.chitrobd.workers.dev/app)

---

## Live & Development URLs

| Environment | URL | Description |
| --- | --- | --- |
| **Live App (Cloudflare Workers)** | https://chitro.chitrobd.workers.dev | Public landing page (English) |
| **Live App (Bangla)** | https://chitro.chitrobd.workers.dev/bn | Public landing page (Bangla) |
| **Studio App** | https://chitro.chitrobd.workers.dev/app | Direct entry to the video studio |
| **User Guide (EN / BN)** | https://chitro.chitrobd.workers.dev/guide · https://chitro.chitrobd.workers.dev/bn/guide | Written guides & walkthroughs |
| **Cloudflare AI Key Guide** | https://chitro.chitrobd.workers.dev/guide/cloudflare-key | Step-by-step illustrated setup |
| **Local Dev Server** | http://localhost:3000 | Next.js dev/production server (`npm run dev` / `npm start`) |
| **Local Workers Preview** | http://127.0.0.1:8787 | Local Cloudflare Workers preview (`npm run host:try`) |
| **Repository** | https://github.com/Artreeus/Chitro_app | Source code on GitHub |

---

## Key Features

- **100% browser-side rendering & export:** No subscription, no watermark, and no uploading your videos. MP4 files are encoded locally on your computer with WebCodecs (`mediabunny`).
- **42 ready-made templates (English & Bangla):** Preview live motion on hover, swap in your own text and voice, pick an aspect ratio (9:16, 16:9, or 1:1), and export.
- **Interactive playable videos:** Build quizzes with live scores, branching stories, lucky wheels, gift boxes, 3D flip cards/cubes, before-and-after comparisons, and CTA link buttons. Export as a single self-contained offline HTML file or a standard MP4.
- **54 animated themes (14 real 3D worlds):** Powered by Canvas 2D and Three.js with **29 scene layouts** and **15 transitions**. Lists, steps, charts, and quiz answers reveal in sync with your voice.
- **Word-accurate captions:** 8 caption styles that track your script word-for-word and letter-by-letter.
- **Optional free AI:** Works completely offline without an API key, or connects to your own free Cloudflare Workers AI account (10,000 free Neurons/day) for Whisper word timing and Llama/Gemma scene direction.
- **Offline-ready PWA:** Works offline after the first visit and can be installed as a desktop/mobile app in Chrome or Edge.
- **Procedural audio & bundled assets:** Royalty-free background music and sound effects are synthesized in-browser; all English and Bangla fonts (`@fontsource`) and icons (`lucide`) are bundled locally.

---

## Quick Start (Local Development)

Requires **Node.js 20.9+** (Chrome or Edge recommended for fastest WebCodecs MP4 export).

```bash
git clone https://github.com/Artreeus/Chitro_app.git
cd Chitro_app
npm install
```

### Run in development mode

```bash
npm run dev
```

Open **http://localhost:3000** (or **http://localhost:3000/app** to jump straight into the studio).

### Run a local production build

```bash
npm run build
npm start
```

> **Tip:** New to the studio? Click **Take a one-minute tour** on the studio home page, press `Ctrl+K` to open the command finder, or press `?` for all keyboard shortcuts.

---

## Optional: Add a Free Cloudflare Workers AI Key

Chitro works out of the box with no API key. Adding a free Cloudflare Workers AI key unlocks Whisper word-level alignment and LLM scene design (up to 10,000 free Neurons/day; a 1-minute video uses ~400 Neurons).

See the illustrated walkthrough at https://chitro.chitrobd.workers.dev/guide/cloudflare-key, or follow these steps:

1. Create a free account at [dash.cloudflare.com](https://dash.cloudflare.com/sign-up) (stay on the Free plan).
2. Open [Workers AI](https://dash.cloudflare.com/?to=/:account/ai/workers-ai) → **Use REST API** → **Create a Workers AI API Token**. Copy both the **API Token** and **Account ID**.
3. Add them in either of two ways:
   - **Local `.env.local` (safest for local dev):** Copy `.env.example` to `.env.local`, set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, and restart the server. The key stays server-side.
   - **In-app Settings (quickest, works on the live site):** Paste both values under **Settings** and click **Test and save**. Stored locally in your browser.

### Three Ways to Generate Scenes

| Mode | Requirements | How it works |
| --- | --- | --- |
| **Cloudflare AI** | Free Cloudflare key | Whisper timestamps every word; Llama/Gemma designs scenes automatically. |
| **Any AI Chat** | ChatGPT, Claude, or Gemini | Copy the generated prompt, paste the JSON reply back (broken JSON is auto-repaired). |
| **Offline** | None | Detects questions, stats, lists, and steps locally and times pauses from your voice or reading pace. |

- **Free Lock (on by default):** Blocks requests that could exceed the 10,000 daily Neurons allowance (resets at `00:00 UTC` / `6:00 AM` BST).
- **Automatic model fallback:** `Llama 3.3 70B` → `Llama 3.1 8B` → `Gemma 4 26B` → `Llama 3.1 8B Fast`.

---

## Studio Workflow

1. **Words:** Type or paste your script. Optionally record your voice or import an audio file.
2. **Look:** Pick the aspect ratio (9:16, 16:9, or 1:1) and preview themes live with your own words.
3. **Preview:** Watch the full video, test alternative themes/music, or jump to editing/export.
4. **Edit:**
   - Click any text, caption, or channel handle directly on the canvas to edit.
   - Reorder, add, duplicate, or switch any scene across all 29 visual layouts.
   - Toggle **Exact timing** for a waveform timeline with draggable cuts, splitting, and zoom.
   - Full undo/redo, **Earlier versions** history, and a 30-day trash bin under **My videos**.
   - Use `{score}`, `{total}`, and `{prize}` tokens in interactive scenes (quizzes, choices, lucky wheels, gift boxes).
5. **Download:** Export as an **MP4 video** for social platforms or a **single playable HTML file** for interactive experiences.

---

## Deployment & Hosting

### 1. Free Hosting on Cloudflare Workers

The live deployment at https://chitro.chitrobd.workers.dev runs on Cloudflare Workers static assets + Worker API proxy (`wrangler.jsonc` & `host/worker.ts`).

```bash
# Preview the built Cloudflare Worker locally at http://127.0.0.1:8787
npm run host:try

# Publish to Cloudflare Workers (prompts to sign in via Wrangler on first run)
npm run host:publish

# Remove the deployed Worker from Cloudflare (keeps local files intact)
npm run host:remove
```

- **Custom domain:** Add your domain under **Workers → `chitro` → Settings → Domains & Routes → Custom Domain**, set `NEXT_PUBLIC_SITE_URL=https://yourdomain.com` in `.env.local`, enable **Always Use HTTPS**, and re-run `npm run host:publish`.
- **Key safety:** `.env.local` is never uploaded to Cloudflare Workers; visitors bring their own key or use offline mode.
- **Note:** `npm run host` and `npm run build` share `.next`. Run `npm run build` before using `npm start` after publishing.

### 2. Self-Hosting on Your Own Server

1. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SITE_URL=https://yourdomain.com` **before** building.
2. Run `npm run build`, then `npm run start:public` behind HTTPS (required for microphone recording and PWA offline mode).
3. If behind Cloudflare or another reverse proxy, configure `CHITRO_PROXY` as documented in `.env.example`.

### SEO & Protection

- Auto-generated `/sitemap.xml`, `/robots.txt`, OpenGraph images (`/og/en.jpg`, `/og/bn.jpg`), and `hreflang` alternates for English and Bangla. Personal app routes stay `noindex`.
- Run `npm run indexnow` after releases to notify Bing and IndexNow-compatible search engines.
- Built-in rate limiting, connection caps, and abuse shielding protect `/api/cloudflare/*` endpoints on both Node.js (`src/proxy.server.ts`) and Cloudflare Workers (`host/worker.ts` + `wrangler.jsonc` rate limit bindings).

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Build interactive player bundle and start Next.js dev server (`http://localhost:3000`) |
| `npm run build` | Build player bundle, compile Next.js production app, and generate file list |
| `npm start` | Start Next.js production server on `localhost` |
| `npm run start:public` | Start Next.js production server bound to all interfaces |
| `npm run player` | Bundle standalone interactive HTML player (`src/lib/play` → `public/player`) |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run lint` | Run ESLint |
| `npm test` | Run Vitest test suite |
| `npm run host:try` | Preview Cloudflare Workers build locally (`http://127.0.0.1:8787`) |
| `npm run host:publish` | Build and deploy to Cloudflare Workers |
| `npm run host:remove` | Delete the deployed Cloudflare Worker |
| `npm run stills` | Regenerate theme and template preview WebP stills in `public/stills` |
| `npm run film` | Re-render the 30-second promo videos in `public/media` (requires FFmpeg + Chrome/Edge) |
| `npm run indexnow` | Ping IndexNow endpoints with updated public URLs |

---

## Tech Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS 4
- **Rendering & Motion:** HTML5 Canvas 2D, Three.js (14 3D worlds), Framer Motion
- **Video & Audio Export:** WebCodecs via `mediabunny` & `@mediabunny/aac-encoder`, Web Audio API
- **State & Local Storage:** Zustand, Dexie (IndexedDB), Zod 4
- **Hosting & AI:** Cloudflare Workers (`wrangler`), Cloudflare Workers AI (Whisper, Llama, Gemma)
- **Testing:** Vitest

---

## Project Structure

| Path | Purpose |
| --- | --- |
| `src/lib/schema.ts` | Zod schemas for projects, scenes, timelines, and interactive nodes |
| `src/lib/themes/` | 54 animated themes (2D modern + 3D solid) and font registry |
| `src/lib/templates*.ts` | 42 ready-made templates in English and Bangla |
| `src/lib/renderer/` | Deterministic `renderFrame(ctx, project, theme, timeSec)` 2D & Three.js 3D engine |
| `src/lib/play/` | Standalone interactive player bundled into `public/player` |
| `src/lib/audio/` | Voice alignment, procedural music, audio mixing, and subtitle generation |
| `src/lib/ai/` | Storyboard prompts, JSON repair, and offline script-to-scene builder |
| `src/lib/cloudflare/` | Workers AI model catalog, Neuron estimator, proxy client/server |
| `src/lib/export/` | MP4, interactive HTML page, audio, and still-image exporters |
| `src/lib/security/` | Rate limiters, connection guards, and security headers |
| `src/components/studio/` | Five-step studio UI, canvas stage, inspector, recorder, and timeline |
| `src/components/site/` | Bilingual landing pages, interactive demos, and documentation guides |
| `src/app/(app)/` | Studio application routes (`/app`, `/studio`, `/videos`, `/templates`, `/themes`, `/captions`, `/settings`) |
| `src/app/(en)/`, `src/app/(bn)/` | Public English and Bangla marketing & guide pages |
| `src/app/api/cloudflare/` | Node.js server AI proxy routes (`*.server.ts`) |
| `host/worker.ts`, `wrangler.jsonc` | Cloudflare Workers runtime and deployment config |
| `film/`, `scripts/` | Promo film code, still generator, hosting, and build scripts |
| `public/sw.js` | Offline service worker (never caches `/api`) |
| `tests/` | Unit and rendering test suite |

> **Convention:** Files named `*.server.ts` / `*.server.tsx` run only on a Node.js server and are omitted from the Cloudflare Workers static build, where `host/worker.ts` handles those routes. Files named `*.hosted.tsx` are used only in the hosted Workers build.

---

## Privacy, Storage & Limits

- **Local-only storage:** Projects, voice recordings, and media live strictly in your browser's IndexedDB. Clearing browser site data deletes them — use **My videos → Back up all** to export a backup file (drop it anywhere on the app to restore).
- **Network traffic:** Nothing leaves your device unless you explicitly trigger an AI action (which sends the script/audio or image prompt to your configured Cloudflare account).
- **Browser requirements:** 3D themes require WebGL; fast MP4 export requires WebCodecs (Chrome, Edge, or recent Safari/Firefox; older browsers fall back to real-time WebM recording).
- **Recordings:** Supports up to 20 minutes (1–3 minute videos work best). Built-in AI TTS is intentionally omitted because Cloudflare's free tier has no Bangla voice model — record your own voice or let Chitro auto-pace the script.
- **Reduced motion:** Public site animations respect `prefers-reduced-motion` and can be toggled anytime via **Stop the movement** or **Settings → Movement** without affecting exported videos.
