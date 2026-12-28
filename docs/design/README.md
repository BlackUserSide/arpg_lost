# Design Documents

The game designer owns these documents. They define the *design intent*. Agents read them before starting work and flag missing decisions as `DESIGN-TBD` for the designer to resolve.

## Structure

One file per system. Create as needed using the template `_template.md`.

| File | System |
|---|---|
| `combat.md` | Combat, crit, resistances, status effects, death |
| `stats.md` | Stats, modifiers, tags |
| `classes.md` | Classes and their skills |
| `skill-modifiers.md` | Skill modifiers (support stones) |
| `items.md` | Slots, rarity, affixes, tiers |
| `crafting.md` | Currency and crafting operations |
| `passives.md` | Passive tree, keystones |
| `progression.md` | Experience, levels, unlocks |
| `maps.md` | Maps, waves, bosses, map levels, loot |
| `endgame.md` | After level 40: map keys, experience rewards |
| `mobs.md` | Mobs, behavior, bosses |
| `hub-ui.md` | Hub, inventory, menus |
| `account.md` | CrazyGames account, characters, profile, records |
| [beta-telemetry.md](beta-telemetry.md) | Closed-beta gameplay metrics and event contract |
| `art.md` | Art direction |
| `sound.md` | Combat, victory, and UI sound effects |
| `controls.md` | Controls on desktop and mobile |

## Rules

- Numbers in the document illustrate design intent. Final values live in `src/data/`, managed by the balance analyst.
- Agent proposals in the document are marked as `> PROPOSAL (agent):` and wait for designer's decision.
- The document status is indicated at the top: `draft` / `approved` / `implemented`.
