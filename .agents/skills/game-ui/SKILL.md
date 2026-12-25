---
name: game-ui
description: Implement Phaser UI, HUD, menus, inventory, responsive layouts and visual effects.
---

# Game UI

- Read docs/design/ui-style.md.
- Read docs/design/controls.md or docs/design/art.md when relevant.
- Preserve the Dark Miniature visual direction.
- Keep gameplay calculations outside rendering.
- Reuse the shared UI kit and assets. Extend tokens for colors, type and spacing instead of adding scene-specific values.
- Check uncertain Phaser APIs against node_modules/phaser/types/phaser.d.ts.
- Interpolate between simulation steps. Pool frequent spawns and avoid per-frame allocations in update loops.
- Support desktop and mobile landscape layouts.
- Account for touch input and long translations.
- Avoid hover-only interactions.
- Check asset licenses and bundle weight.
- Verify resize, clipping, text readability and touch targets in the running game at the smallest supported layout in the current style guide.
- Save meaningful screenshots to docs/screenshots/.
- Disclose mobile emulation.
