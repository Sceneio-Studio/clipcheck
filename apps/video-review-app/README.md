# Sceneio Video Review — installable apps

Wraps `/video-review` as installable apps for macOS, Windows and Android.
The apps bundle the same page shell, reviewer and simulation as the site
(`src/components/video-review`, `src/lib/video-review`). Uploaded videos never
leave the device. The link reader runs in the page and calls the platform's
public oEmbed endpoint.

## Build

Run from the repo root. First run `bun install` in `apps/video-review-app`.
Each command builds the web bundle first.

| Command | Output |
| --- | --- |
| `bun run app:web` | `apps/video-review-app/web/` |
| `bun run app:mac` | `src-tauri/target/universal-apple-darwin/release/bundle/dmg/` |
| `bun run app:win` | `src-tauri/target/x86_64-pc-windows-msvc/release/bundle/nsis/` |
| `bun run app:apk` | `android/app/build/outputs/apk/release/app-release.apk` |

`scripts/build-web.ts` builds `web/`: Tailwind compiles the reviewer components
and cuts the `.vr-page` theme block from `src/app/globals.css`; bun bundles the JS.

## Toolchain

- macOS: Rust with `aarch64-apple-darwin` and `x86_64-apple-darwin`, plus Xcode
  command line tools. Tauri 2. The build sets `CI=true` so the dmg step skips
  Finder's AppleScript layout, which times out in a headless shell.
- Windows: cross-compiled from macOS with `cargo-xwin`, LLVM (`llvm-rc` from
  `brew install llvm`), `lld` (`lld-link`) and Rust target
  `x86_64-pc-windows-msvc`. Homebrew's NSIS 3.13 crashes on macOS 27, so
  `scripts/nsis-macos-workaround.sh` fetches the older electron-builder
  `makensis` into `/tmp` and compiles Tauri's installer script in ANSI mode.
- Android: Capacitor 7, JDK 21, Android SDK platform 35 and build-tools 35.0.0.
  The `apk` script defaults `JAVA_HOME` to `openjdk@21` and `ANDROID_HOME` to
  `/opt/homebrew/share/android-commandlinetools`.

## Signing

- The macOS app is not notarized: right-click it and choose Open the first time.
- The Windows installer is not code-signed, so SmartScreen shows a warning.
- The Android apk needs your own release key. Create one once and keep it safe;
  every future update must use the same key:

  ```bash
  keytool -genkeypair -keystore android/app/video-review-release.keystore \
    -alias videoreview -keyalg RSA -keysize 2048 -validity 10000
  ```

  Then write `android/keystore.properties`:

  ```properties
  storeFile=video-review-release.keystore
  storePassword=<your password>
  keyAlias=videoreview
  keyPassword=<your password>
  ```

  With those files, `bun run app:apk` writes a signed `app-release.apk`. Without
  them it writes an unsigned `app-release-unsigned.apk`. Never commit the key or
  the properties file.

## Icon

`icon.svg` is the source. Rendered to PNG, passed to `tauri icon`, and the
Android mipmaps are copied into `android/app/src/main/res/mipmap-*`.
