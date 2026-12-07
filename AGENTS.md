# Agent Guide

An Electron desktop app: electron-vite builds it, electron-builder packages it, Drover releases it.

## Commands

- `npm run dev`: run the app; renderer edits reload live, main-process edits restart it.
- `npm run build`: type-check, then build `src/` into `out/`.
- `npm test`: build, then run the Playwright end-to-end tests in `test/e2e` against `out/`.
- `npm run package`: an unsigned installer for this machine in `dist/`.
- `npx shadcn@latest add <component>`: add a shadcn/ui component. Never hand-copy one.

## Layout

- `src/main`: the main process. Windows, menu, settings, updates, feedback, navigation guard.
- `src/preload/index.ts`: the bridge that exposes `window.ipc` to the renderer.
- `src/renderer`: React UI. Code imports the bridge only through `lib/ipc.ts`.
- `src/renderer/components/ui`: shadcn/ui components (Base UI: use `render`, not `asChild`).
- `package.json`: the app's name, version and electron-builder config (`build`).

## Rules

- Keep `contextIsolation`, `sandbox` and `nodeIntegration: false` in `src/main/window.ts`.
- Never expose `ipcRenderer` or Node APIs. Add each IPC call to `Ipc` in `lib/ipc.ts`, the
  preload script and a main-process handler that validates its arguments.
- Keep the Content Security Policy in `src/renderer/index.html`; load nothing remote.
- Links open in the browser (`src/main/navigation.ts`); windows never leave the app.
- The name lives only in `productName`, `build.productName` and `build.appId`. Read it at
  runtime with `app.name`.
- Packages the renderer uses are `devDependencies`: Vite bundles them. electron-builder ships
  `dependencies` inside the app, so only main-process runtime packages go there.
- Add an e2e test for each user-visible behavior you add.

## Releases, Updates and Feedback

- Drover adds its release workflow and release script when it creates the app. Don't edit them.
- A release runs `npm ci`, sets `version`, runs `npm run build`, then calls electron-builder with
  the `build` config plus Drover's output folder, signing and `publish` (generic update URL).
- The repository has no update URL. Only a release build has `app-update.yml`, so updates
  (`src/main/updates.ts`) and their Settings controls are off everywhere else.
- A release of an app that takes feedback sets `DROVER_FEEDBACK_URL` and `DROVER_FEEDBACK_KEY`.
  `electron.vite.config.ts` builds them in. Without both, Send Feedback (`src/main/feedback.ts`)
  is hidden from the menu and Settings.
- macOS installs updates only in a signed build.
