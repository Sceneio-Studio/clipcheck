# ClipCheck

**Test a short video on 5,000 simulated viewers before you post.**

ClipCheck is a free tool from [Sceneio Studio](https://github.com/Sceneio-Studio).
Upload a video or paste a YouTube, TikTok or Vimeo link. You get:

- a cold-start rank score out of 100,
- predicted views, likes, saves, shares and watch time per 1,000 feed impressions,
- a 7-day "reach world" that shows how views rise, slow down and stop,
- predicted viewers by age, gender and country,
- a short list of fixes.

It is a deterministic simulation built from the video's title, hook, length and
details. It is a prediction, not platform data. It does not buy, generate or
automate views. Uploaded files stay on your device.

## Run it

Needs [Bun](https://bun.sh). Then:

```bash
bun install
bun run dev        # http://localhost:3000/video-review
```

Command line:

```bash
bun run review --title "3 mistakes new accounts make" --hook "Stop posting at the wrong time." \
  --duration 24 --tags education,business --captions --face --cta
```

## Installable apps

The same tool ships as a desktop app (macOS dmg, Windows setup exe) and an
Android apk. Each command builds the web bundle first.

| Command | Output |
| --- | --- |
| `bun run app:web` | `apps/video-review-app/web/` |
| `bun run app:mac` | `apps/video-review-app/src-tauri/target/universal-apple-darwin/release/bundle/dmg/` |
| `bun run app:win` | `apps/video-review-app/src-tauri/target/x86_64-pc-windows-msvc/release/bundle/nsis/` |
| `bun run app:apk` | `apps/video-review-app/android/app/build/outputs/apk/release/` |

Toolchains, signing notes and the NSIS workaround for macOS are in
[`apps/video-review-app/README.md`](apps/video-review-app/README.md).

## What is inside

| Path | What it does |
| --- | --- |
| `src/lib/video-review/simulate.ts` | The 5,000-persona model: seeded, rule-based, no network |
| `src/lib/video-review/link.ts` | Reads the public title of a YouTube, TikTok or Vimeo link |
| `src/components/video-review/` | The page shell, the reviewer form and results, the reach world |
| `src/app/video-review/page.tsx` | The `/video-review` route |
| `scripts/video-review.ts` | Command-line version of the reviewer |
| `tests/reach-world.test.ts` | Checks the reduced-motion path and the daily view curve |
| `apps/video-review-app/` | Tauri 2 (macOS, Windows) and Capacitor 7 (Android) packaging |

## Checks

```bash
bun run typecheck
bun test
bun run build
```
