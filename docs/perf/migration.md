# Tauri save migration to the PWA

On 2026-12-30 the Linux x86-64 desktop client exported a save that the PWA at `3ca9978` imported successfully. A fresh production build matched the tested `client/dist` byte for byte.

## Reproduce

1. Download the [rc.4 AppImage and SHA256SUMS](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-rc.4). This was the last release with Tauri packages. Check the AppImage against the release checksum. The tested file had SHA-256 `336d060ebec39912f0ce58266e18ae56e2faa6037b11a7d3ed8824e903f3b184`.
2. Run the AppImage in a fresh desktop profile. This run used its extracted `AppRun`, an isolated home and Downloads directory, a private D-Bus session and Xvfb at 1280 × 800.
3. Choose Français, continue, and take Téléphone → Origine. In room `::1`, open Coordonnées and save the favourite `Tauri test`. Use Accueil → Confort → Exporter.
4. From the repository root with the production client built and Playwright available, pass the resulting file to the [portability check](../../scripts/perf/portability.mjs).

```sh
node scripts/perf/portability.mjs client/dist /path/to/Babelion.json
```

The desktop UI wrote a 501-byte version 1 file. Chromium restored French, the room and the named favourite on a separate origin. The test also passed browser-to-browser export and import, cancellation, rejection of newer, malformed and oversized files, and simulated storage permission outcomes.

The desktop test kept the default comfort settings. It did not cover Windows, the desktop DEB or FUSE mounting. The browser-to-browser path checks customised comfort settings separately.
