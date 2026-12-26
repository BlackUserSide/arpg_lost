# Platform and Release

## Target

- CrazyGames HTML5 browser platform.
- Desktop and mobile support.
- Game runs inside an iframe.
- Guest play is the default.
- PEGI 12 content direction.

## Platform integration

- Expose the CrazyGames SDK only through a typed adapter in `src/platform/` with a local stub when the SDK is unavailable.
- Verify current official SDK documentation before changing integrations.
- Pair `loadingStart` / `loadingStop` around loading and `gameplayStart` / `gameplayStop` around active play. Stop on pause, menus, ads and run end. Restart only when play resumes.
- Serve ads exclusively through the SDK. Pause and mute during ads, restoring prior state on completion, cancellation or error.
- Do not add third-party analytics or trackers.
- Use platform accounts only. Never force login or automatically open authentication dialogs.
- Keep the game playable without the SDK.
- A saved language takes precedence. Otherwise use SDK v3 `user.systemInfo.locale` on CrazyGames, falling back to English for missing or unsupported locales. Standalone builds use browser preferences.

## Saves

- Keep local and cloud storage interchangeable behind the same save interface.
- Guard localStorage access, reads and writes with try/catch. Fall back to in-memory storage if iframe restrictions or storage errors prevent persistence.
- Version saves. Bump the version and supply a migration for format changes.

## Performance

- Minimize initial download and runtime memory usage.
- Keep assets and production bundles compact.
- Avoid unnecessary dependencies.
- Bundle fonts locally.
- Use compressed assets where appropriate.
- Report significant build-size increases.

## Assets

- Follow the licensing policy in ../design/art.md.
- Record asset licenses in ../../assets/LICENSES.md.
- Do not introduce assets with unclear licensing.

## Release verification

- Verify production build.
- Check affected desktop and mobile layouts.
- Verify loading, persistence and platform behavior when relevant.
- Confirm current CrazyGames requirements before submission.
- Follow ../planning/release.md for project-specific release procedures.

## Deployment

- Use Vite `base: './'` and relative asset paths for subfolder and iframe hosting.
- Submit a ZIP of the contents of `dist/` manually through the CrazyGames Developer Portal. Place `index.html` at the archive root.
- Do not publish, deploy or upload releases without user approval.
