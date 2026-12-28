# Builds and Releases: How It Works

Everything is handled by GitHub Actions (`.github/workflows/ci.yml`). On GitHub, you need to set up Pages and secrets only once, and for a release — just add a tag.

| Event | What happens | Where the result is located |
|---|---|---|
| Pull Request to `main` | Checks: types, lint, tests, build | **Actions** tab, badge next to PR |
| Push (merge) to `main` | Checks → **Beta build with lock** → GitHub Pages | https://blackuserside.github.io/arpg_lost/ |
| Tag `v*` (e.g. `v0.5.0`) | Checks → **CrazyGames build without lock** → ZIP | **Releases** → Release `v0.5.0` → file `ashes-of-tialon-v0.5.0.zip` |

## One-time Setup: GitHub Configuration

1. **Repository secret with access code.** Settings → Secrets and variables → Actions → **New repository secret**.
Name: `BETA_CODE`, Secret: the code that testers receive (case and spaces don't matter: "Ember Gate" = "embergate").
Use a **long random phrase** (4–5 random words or 20+ random characters): the salt and hash in the build are public, so a short code or common word can be brute-forced offline.
The code must not contain only spaces — otherwise the build would be unlocked.
Without this secret, the beta build **will not be published** (step fails with explanation): the repository is public, and the Pages URL is easy to guess, so an unlocked build would expose the beta to everyone.
2. **Pages.** Settings → Pages → Build and deployment → Source: **GitHub Actions**.
If the download stops at 29%, check the Pages source and the HTML of the published page. In **Deploy from a branch** mode, the root `main` is published in parallel with CI. Its `index.html` redirects to `./src/main.ts`, which the browser cannot run directly. The CI build must contain a link to `./assets/index-*.js`.
3. After merging into `main` (or Actions → CI → **Run workflow** on `main`), the game will appear at the address above within 2–3 minutes. A link to the site is also provided in the workflow itself: Actions → CI → job «Test build → GitHub Pages».

Update the code: update the secret `BETA_CODE` and restart Actions → CI → Run workflow on `main`. Testers will enter the new code once (the old saved access will no longer work).

## Beta Lock

- The window "Closed beta test — do not share links; progress may be reset" with a code field (language — as in the game: saved or browser language).
- The correct code is saved on the device (in the same storage as saves); an incorrect code results in a brief error message, without blocking access.
- It exists **only** in the test build on Pages. It is absent locally (`npm run dev`) and in the ZIP for CrazyGames — the lock code is even not present in the build.
- This lock is for random people via a link, **not a security measure**: the game code is open, and the build only contains salted SHA-256 hashes, not the actual code. The salt and hash are public, so the code is a long random phrase, not a short word (short words are guessed by brute force).
- After CI build, it checks that the lock actually exists in the build (file `dist/assets/betaGate-*.js`); if not — Pages will not be updated.

## QA Popup

- The QA mode (7 clicks on version number in the menu) is present in `npm run dev` and in the test build on Pages — **only in closed beta**.
- It is absent in the ZIP for CrazyGames, even the code is missing (`__QA_MODE__` = false). QA is enabled by default where a beta lock exists; the variable `QA_MODE=1` / `QA_MODE=0` forcibly enables or disables it (the CI release is built with `QA_MODE=0`).

## Release for CrazyGames

1. The version in `package.json` must match the tag (tag `v0.5.0` ⇔ `"version": "0.5.0"`), otherwise the release will stop with an explanation. The version is incremented in the branch and then merged into `main` as usual.
2. Tag the `main` branch:
   - via git: `git tag v0.5.0` → `git push origin v0.5.0`;
   - or on the website: **Releases → Draft a new release → Choose a tag** → enter `v0.5.0` (Create new tag on publish, target `main`) → **Publish release**.
3. Within a few minutes, the release will show `ashes-of-tialon-v0.5.0.zip` (in the root of the archive — `index.html`). The ZIP size and build size are visible in the run summary (Actions → CI → this run → Summary).
4. Upload the ZIP to CrazyGames Developer Portal and check it manually in Preview.

## Locally

- `npm run build` — local build without lock and without QA popup, if no environment variables are set.
- `npm run build -- --mode crazygames` — build for CrazyGames Basic Launch. Without `BETA_CODE`, it loads SDK v3 and sends load and game start events. Progress is saved locally. In closed beta, the SDK is disabled.
- After building, `tools/check-build.mjs` counts files and total size of the entire `dist/` folder before archiving. Over 18 MB triggers a warning; over 250 MB or 1500 files causes the build to fail. Before release, verify the download up to the first `gameplayStart` event in CrazyGames Preview. [Technical requirements](https://docs.crazygames.com/requirements/technical/) limit initial download to 50 MB, and for the main page on mobile devices to 20 MB.
- Check the build with a lock: PowerShell `$env:BETA_CODE='my code'; npm run build; Remove-Item Env:BETA_CODE`, then `npx vite preview`. The code is verified through Web Crypto, so it must be opened from `localhost` or https (not from an IP in a local network via http).
