# Chitro · চিত্র

A free motion graphics video studio that runs in your own browser. Type a sentence or record your voice, and get an animated video for Reels, Shorts, TikTok, Facebook or YouTube, in English or Bangla. Some videos can also answer back: quizzes, stories with choices, cards that turn over.

- No subscription, no watermark and no upload of your videos. The MP4 is made on your computer.
- 42 finished video templates in English and Bangla. Change the words, add your voice, export.
- Interactive videos: quizzes with a score, stories with choices, a lucky wheel, gift boxes, 3D cards and cubes to turn, before-and-after pictures and buttons that open a link. They export as one web page that also works offline.
- 54 animated themes, 14 of them real 3D, with 29 scene types and 15 transitions. Lists, steps, charts and quiz answers appear as the voice says them.
- Captions follow your script exactly, letter by letter, in 8 styles.
- AI is optional. It uses your own free Cloudflare account (10,000 Neurons a day), and the app also works with no key at all.

## Start

You need [Node.js](https://nodejs.org) 20.9 or newer. In this folder:

```
npm install
npm run build
npm start
```

Open http://localhost:3000. Use Chrome or Edge for the fastest export. For development, use `npm run dev`.

The first page shows what the app can do. **Open the studio** takes you to the app itself: type a sentence and press Enter, or pick a video under **Templates**. Neither needs a key.

New here? **Take a one-minute tour** on the studio's home page points at the real controls, one after another. You can start it again from the keyboard button at the top (or press ?). The written guide is at `/guide`, in Bangla at `/bn/guide`.

After the first visit the whole app also opens without the internet, and Chrome and Edge can install it as an app. Only AI needs a connection.

## Add the free AI key (optional)

The guide at `/guide/cloudflare-key` shows every step with a drawing, and what to do when something goes wrong. In short:

1. Make a free account at [dash.cloudflare.com](https://dash.cloudflare.com/sign-up) and stay on the Free plan.
2. Open [Workers AI](https://dash.cloudflare.com/?to=/:account/ai/workers-ai), choose **Use REST API**, then **Create a Workers AI API Token**. Create it, copy it, and copy the **Account ID** from the same page.
3. Give both to the app in one of two ways:
   - **Safest:** copy `.env.example` to `.env.local`, fill in both values, and restart the app. The key never enters the browser.
   - **Quickest:** paste it in **Settings** and press **Test and save**. It is kept in this browser's storage.

## Start from a template

Point at a template to see it move and click it to try your own words on it. Then choose the language and the shape, and press **Make it mine**. You get your own copy with script, scenes, captions and music in place. The names, prices and figures in it are samples, so put in your own before you publish.

## The five steps

1. **Words.** Write what the video says. A voice is optional: record it or add a sound file.
2. **Look.** Choose the shape (tall, wide or square) and a style that already shows your own words, then press **Make my video**.
3. **Preview.** Watch it. From here you can edit it, try another look, change the music, or download it.
4. **Edit.** Change anything, see below.
5. **Download.** One button makes the file.

Every step has the same bar at the bottom: back on the left, the next step on the right.

### Editing

- Click any words in the picture to change them, the captions and your channel name too.
- The scenes are in a row under the picture. The buttons below them add, move or delete the chosen scene.
- Next to **Shown as**, **Change** shows your own scene in all 29 layouts, so you choose by eye.
- **Look** changes the style, the shape and, under **More**, the amount of movement and the transitions for the whole video at once.
- **Exact timing** swaps the row for a timeline with your voice, where you can drag cuts, split scenes and zoom in. The choice is remembered.
- **Undo** is at the top. The menu with the three dots holds **Earlier versions**, help, search and settings. Deleted videos wait in the bin on **My videos** for 30 days.
- Ctrl K finds any video, template, theme or action. Press ? for all shortcuts.

## Interactive videos

A video becomes playable when it has a quiz, a choice, a lucky wheel, gift boxes, 3D cards, a 3D cube, flip cards, a before-and-after scene or a button with a link. **Play it** at the top of the editor tries it out. In a choice scene, each answer can lead to a different scene. Write `{score}` and `{total}` in any later scene to show the result, and `{prize}` to show what the wheel or the gift box gave.

Under **Download**, choose **A page people can play** for one HTML file with everything inside, or **A normal video** for an MP4 in which the answers reveal themselves. Social networks accept only the MP4. To share the page as a link, put the file on any free host, such as Cloudflare Pages.

## Three ways to make scenes

**Make my video** uses Cloudflare AI when you have added a key, and the offline way when you have not. The others are in the Look step, under **Other ways to make it**.

| Way | Needs | What happens |
| --- | --- | --- |
| Cloudflare AI | Your free key | Whisper times every word, then Llama designs the scenes. A one-minute video takes roughly 400 of the 10,000 free Neurons. |
| Any AI chat | ChatGPT, Claude or Gemini | Copy the prompt, paste the answer back. Broken JSON is repaired. |
| Offline | Nothing | The app finds questions, numbers, lists and steps in your script and lays them out itself. |

Without Whisper, word times come from the pauses in your recording. In tests with two clear, computer-spoken English recordings this was within about 0.1 seconds on average. Your own voice may differ, and every time can be nudged in the editor.

## How it stays free

- **Free lock** (on by default) stops any AI request that could go past 10,000 Neurons that day. On Cloudflare's free plan you cannot be charged either way. On a paid plan, keep the lock on.
- The counter in the app is an estimate of what this browser used. Other apps on the same Cloudflare account are not included. The allowance resets at 00:00 UTC, 6:00 AM in Bangladesh.
- If a model is busy, the next one takes over: Llama 3.3 70B, Llama 3.1 8B, Gemma 4 26B, then Llama 3.1 8B Fast.
- Music and sound effects are generated in the browser, so there is nothing to license. All fonts and icons are open source and come with the app.

## Your data

Projects, recordings, pictures and videos are stored only in this browser (IndexedDB). **Clearing browser data deletes them**, so use **My videos → Back up all** for work you care about. To restore, drop the backup file anywhere on the app.

Only these things leave your computer, and only when you press an AI button: the recording and script (to your Cloudflare account), and picture descriptions. The proxy refuses requests from other websites, and the key in `.env.local` works only for this computer.

## Put it online

`npm start` answers only on this computer. There are two ways to let others use Chitro.

### Free, on Cloudflare

This uses the free plan of [Cloudflare Workers](https://developers.cloudflare.com/workers/platform/limits/), with the same kind of account that gives the AI key. You need no server and no domain.

1. Make a [free Cloudflare account](https://dash.cloudflare.com/sign-up) if you have none, and confirm your email address.
2. Run `npm run host:try` and open http://127.0.0.1:8787. This is the finished site, only on your computer. Press Ctrl+C to stop it.
3. Run `npm run host:publish`. The first time, your browser opens so that you can sign in and allow Wrangler, Cloudflare's publishing tool. If your account has no `workers.dev` name yet, it asks for one: press `Y` (a single key, without Enter), then type a name with only small letters, numbers and hyphens. A new name needs a few minutes before the address opens.

At the end it shows your address, such as `https://chitro.your-name.workers.dev`. The first time it builds everything twice, because the pages must contain that address. Run the same command again whenever you change something.

**Your own domain.** Cloudflare recommends one for a serious site. Add the domain to your Cloudflare account. In the dashboard, open the `chitro` Worker, then **Settings** > **Domains & Routes** > **Add** > **Custom Domain**. Put `NEXT_PUBLIC_SITE_URL=https://example.com` in `.env.local` and publish again. Also turn on [Always Use HTTPS](https://developers.cloudflare.com/ssl/edge-certificates/additional-options/always-use-https/) for the domain, so that keys never travel unprotected; browsers do this by themselves for `workers.dev` addresses. The domain name itself costs money; the hosting does not.

**What is free.** Pages, pictures and built files are [free and without limit](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/). AI requests and the film on the first page share 100,000 requests a day. If that is ever used up, those two stop until 00:00 UTC and everything else keeps working. On the free plan nothing is charged.

**Your key stays home.** Neither `.env.local` nor the AI key in it is sent to Cloudflare Workers. Visitors use Chitro without a key or bring their own.

**Take it offline.** Run `npm run host:remove`. It asks before it deletes the site from Cloudflare. The project on your computer stays as it is.

`npm run host` and `npm run build` share the `.next` folder. After publishing, run `npm run build` before you use `npm start` again.

### On your own server

1. In `.env.local`, set `NEXT_PUBLIC_SITE_URL` to the full address, such as `https://example.com`. Search engines, link previews and the AI proxy need it, so set it **before** building.
2. Run `npm run build`, then `npm run start:public`, behind HTTPS. Microphone recording and offline use need HTTPS.
3. If Cloudflare or another proxy stands in front, set `CHITRO_PROXY` as described in `.env.example`. Otherwise all visitors look like one address and share one limit.

Here too, visitors bring their own free Cloudflare key. Yours stays yours unless you set `CHITRO_SHARE_KEY=yes`.

### Search engines

Every public page has its own title, description and link picture, and tells search engines about its English and Bangla versions. `/sitemap.xml` and `/robots.txt` are made for you. Personal pages (studio, videos, settings) stay out of search results. Two things only you can do, once the site is online:

- Add the site in [Google Search Console](https://search.google.com/search-console) and [Bing Webmaster Tools](https://www.bing.com/webmasters), put their codes in `.env.local`, build or publish again, and send them the sitemap.
- Run `npm run indexnow` after each new version. It tells Bing and others that the pages changed. Google does not take part in this.

### Protection

Each visitor address has its own limits, and an answer that is refused says how long to wait.

| What | Limit for one address |
| --- | --- |
| Pages | 600 a minute |
| AI: checking a key | 12 a minute, 60 an hour |
| AI: designing scenes | 30 a minute, 400 an hour |
| AI: listening to a recording, in short pieces | 120 a minute, 1,500 an hour |
| AI: pictures | 20 a minute, 200 an hour |
| Wrong keys | 8 in 10 minutes |
| Open connections | 150 |

All visitors together can make 900 AI requests a minute. Addresses that keep going, or look for weak spots such as `/wp-login.php`, are shut out for 10 minutes, then longer each time, up to a day. Very large and very slow requests are cut off.

**On your own server** the limits are counted in memory, so several servers each count for themselves, and a restart begins again. They stop floods from a few addresses. Against an attack from thousands of addresses, also put a service such as Cloudflare's free plan in front.

**On Cloudflare Workers** the pages are plain files that run no code, so the limit for pages is not needed. The AI limits above work there too, but Cloudflare may run several copies of the program, and each copy counts for itself. Cloudflare therefore counts the requests per minute a second time, for each of its locations. That second count is [approximate](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/).

### The film

`public/media` has the 30-second film in English and Bangla, wide for YouTube and tall for Reels, Shorts and TikTok. It is drawn by the app's own renderer. The still pictures of the themes and templates, in `public/stills`, are drawn the same way: after changing a theme or a template, `npm run stills` makes them again. After changing `film/film.ts`, `npm run film` makes it again (needs FFmpeg and Chrome or Edge), and `npm run film -- --site=example.com` shows your address at the end.

## Limits

- 3D themes need WebGL, which every current browser has. They take longer to export than flat ones.
- Recordings can be up to 20 minutes. Short videos of one to three minutes work best.
- MP4 export needs WebCodecs (Chrome, Edge, or a recent Safari or Firefox). Older browsers record a video in real time instead, often as WebM.
- There is no built-in AI voice, because Cloudflare's free models have none for Bangla. Record your own, or leave the voice out and the app times the script at a natural reading pace.

## Movement

The pages move: letters hang from the line, posters swing, and a story plays as you scroll. To stand everything still, press **Stop the movement** at the bottom of any public page, or use **Settings → Movement**. This browser remembers it. If your device asks for less motion, the pages stand still from the start. Your videos are not affected.

## For developers

```
npm run typecheck   npm run lint   npm test
```

| Folder | Contents |
| --- | --- |
| `src/lib/schema.ts` | Zod schemas for scenes and projects |
| `src/lib/themes` | The 54 themes, as data |
| `src/lib/templates.ts`, `templatesPlay.ts`, `templatesSpace.ts` | The 42 ready-made videos, in both languages |
| `src/lib/renderer` | `renderFrame(ctx, project, theme, timeSec)`: same input, same picture |
| `src/lib/play` | The interactive player. `npm run player` bundles it into `public/player` |
| `src/lib/audio` | Alignment, music, mixing, subtitles |
| `src/lib/ai` | Prompts, JSON repair, offline storyboard |
| `src/lib/cloudflare` | Models and prices, proxy helpers, Neuron counter |
| `src/lib/export` | MP4, interactive pages and still pictures |
| `public/sw.js` | Offline use. It never stores anything from `/api` |
| `src/components/studio` | The five steps and the editor |
| `src/app/api/cloudflare` | The AI proxy |
| `src/lib/security`, `src/proxy.server.ts` | Rate limits and protection |
| `host/worker.ts`, `wrangler.jsonc`, `scripts/host.mjs` | Free hosting on Cloudflare |
| `src/app/(app)` | The app |
| `src/app/(en)`, `src/app/(bn)`, `src/components/site` | The landing page and guides |
| `src/lib/ui` | What moves on the pages: hanging, swinging, entrances, and the switch that stops it |
| `film` | The film and its music, as code |

Files named `*.server.ts` or `*.server.tsx` run only on a Node.js server. The version for Cloudflare leaves them out, and `host/worker.ts` does their work with the same code. Files named `*.hosted.tsx` are only in that version. A new API route needs a file called `route.server.ts` and a line in `host/worker.ts`.

To add a theme, copy an entry in `src/lib/themes` and change its values. It then shows up in the gallery, the editor and the exports. To add a template, copy an entry in `src/lib/templates.ts`; the tests check that its script and scenes fit together.
