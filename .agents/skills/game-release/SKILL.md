---
name: game-release
description: Validate production builds, release readiness and CrazyGames integration.
---

# Game Release

- Read docs/architecture/platform.md.
- Read docs/planning/release.md.
- Verify current SDK requirements and applicable size limits before submission. Check event pairing, ad interruptions and blocked storage when affected.
- Inspect package.json and CI configuration.
- Run npm test.
- Run npm run lint.
- Run npm run build.
- Build already includes TypeScript checking.
- Postbuild already runs tools/check-build.mjs.
- Inspect the release ZIP against the deployment rules in docs/architecture/platform.md. Verify asset loading from a subfolder inside an iframe.
- Avoid repeating these checks unnecessarily.
- Report build size, failures and release risks.
- Do not publish or deploy without approval.
