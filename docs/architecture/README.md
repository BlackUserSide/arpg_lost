# Technical Architecture

## Stack

- TypeScript in strict mode.
- Vite for development and production builds.
- Phaser 4 for rendering and interaction.
- Vitest for automated tests.
- Browser-first architecture targeting CrazyGames.

## Layer boundaries

| Layer | Responsibility |
|---|---|
| src/core/ | Pure game logic, combat, stats, progression, items |
| src/data/ | Data-driven game content and balance parameters |
| src/render/ | Phaser rendering, animation, UI and player input |
| src/platform/ | Platform integrations and SDK adapters |
| src/save/ | Persistence and save adapters |

## Core invariants

- Core must run unchanged in Node.js without Phaser, browser APIs or imports from `src/render/`, `src/platform/` or `src/save/`.
- Rendering consumes game state and submits player intents.
- Combat, damage, cooldowns, drops and stats belong to core.
- Game content and balance parameters belong to data configurations.
- Pass seeded RNG explicitly. Never use global RNG state or `Math.random()`.
- Pass a fixed `dt` into simulation steps. Never read wall-clock or frame time in core.
- New core mechanics require relevant automated tests.

## Persistence

- Access persistence through adapters.
- Keep persisted and network-bound state JSON-serializable.
- Keep platform-specific storage outside core.
- Do not introduce backend dependencies without approval.
- Preserve save compatibility or explicitly plan migrations.

## Development

- Inspect existing patterns before introducing new abstractions.
- Prefer data-driven extensions over hardcoded content.
- Do not duplicate gameplay rules in UI.
- Update architecture documentation when boundaries change.
- Verify actual implementation before assuming historical design is current.

## Commands

- npm run dev: local development.
- npm run build: production build.
- npm test: automated tests.

Verify package.json before using additional commands.
