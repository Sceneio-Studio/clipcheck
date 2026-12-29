# ClipCheck

**Test a short video on 5,000 simulated viewers before you post.**

ClipCheck is a free tool from [Sceneio Studio](https://github.com/Sceneio-Studio).
Upload a video, describe it, or paste a YouTube, TikTok or Vimeo link. A link gives the title, creator and thumbnail (Vimeo also gives length and shape); add the hook yourself. You get:

- a cold-start rank score out of 100,
- predicted views, likes, saves, shares and watch time per 1,000 feed impressions,
- a 7-day "reach world" that shows how views rise, slow down and stop,
- reach targets: simulated days to pass 1K, 5K, 25K, 50K, 100K, 500K, 1M and
  5M views, or why the model says a target is out of reach,
- predicted viewers by age, gender and country,
- a short list of fixes.

It is a deterministic simulation built from the video's title, hook, length and
details. It is not platform data and not a forecast. The long-range reach
targets are a projection with a day range: only a Strong score (80+) grows
reach in the model, lower scores shrink each day and stop at a ceiling. Real
views depend on the platform, the audience and timing. ClipCheck does not buy,
generate or automate views. Uploaded files stay on your device.

## Download the apps

Get the apps from the [Releases page](https://github.com/Sceneio-Studio/clipcheck/releases/latest).
No account or install step is needed for the [web page](https://github.com/Sceneio-Studio/clipcheck#run-it).

| App | File | First-time note |
| --- | --- | --- |
| macOS (Apple silicon and Intel) | [ClipCheck-mac-universal.dmg](https://github.com/Sceneio-Studio/clipcheck/releases/latest/download/ClipCheck-mac-universal.dmg) | Not notarized. Right-click the app and choose **Open** the first time. |
| Windows 10/11, 64-bit | [ClipCheck-windows-x64-setup.exe](https://github.com/Sceneio-Studio/clipcheck/releases/latest/download/ClipCheck-windows-x64-setup.exe) | Not code-signed. If SmartScreen warns, choose **More info** then **Run anyway**. |
| Android 7 and newer | [ClipCheck-android.apk](https://github.com/Sceneio-Studio/clipcheck/releases/latest/download/ClipCheck-android.apk) | Allow installs from this source when Android asks. |

SHA-256 checksums for each release are in
[`SHA256SUMS.txt`](https://github.com/Sceneio-Studio/clipcheck/releases/latest/download/SHA256SUMS.txt).
The apps work offline. Only the link reader needs the internet, to fetch the
public title from YouTube, TikTok or Vimeo.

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
| `src/lib/video-review/link.ts` | Reads the public title, creator and thumbnail of a YouTube, TikTok or Vimeo link (Vimeo also gives length and shape) and guesses topics from the title |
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

## License

MIT License. See [`LICENSE`](LICENSE). You may use, copy, change, share and
sell this code, also in closed products. You must keep the copyright notice and
the license text with it. The code comes with no warranty.
