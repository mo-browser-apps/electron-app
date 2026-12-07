# App

A desktop app built with Electron, React, TypeScript and shadcn/ui.

## Run

Requires Node.js 24.

```sh
npm install
npm run dev
```

## Test

```sh
npm test
```

The tests build the app and drive it with Playwright. On Linux, run them under `xvfb-run -a` when there is no display.

## Package

```sh
npm run package
```

This builds an unsigned installer for the current platform in `dist/`.

## Updates, Feedback and Signing

Releases are built, signed and hosted by Drover. Each release build points the app at its update server.
Builds from this repository have no update server, so they don't check for updates.

The app checks for updates at startup, from the menu and from Settings. macOS installs updates only in a signed build.

When the app takes feedback in Drover, its release builds offer Send Feedback in the menu and in Settings. Other builds don't.

## Project Layout

| Path | Contents |
| --- | --- |
| `src/main` | Main process: windows, menu, settings, updates, feedback |
| `src/preload` | The bridge between the renderer and the main process |
| `src/renderer` | React UI |
| `test/e2e` | End-to-end tests |
| `package.json` | Name, version and electron-builder config |
