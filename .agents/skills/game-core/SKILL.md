---
name: game-core
description: Implement and debug core gameplay, combat, progression and deterministic simulation logic.
---

# Game Core

- Follow docs/architecture/README.md.
- Inspect affected modules, callers and tests.
- Avoid unrelated refactoring.
- Add Vitest regression coverage for changed behavior. Assert exact results with fixed seeds for randomized mechanics.
- Run targeted tests using npm test -- path/to/test.
- Run npm run typecheck when interfaces change.
- Run full tests for shared-system changes.
- Avoid redundant verification.
