# Crafting

**Status:** draft
**Stage:** M3 (version 0.3)

## Goal
Unused loot transforms into progress: you dismantle excess → improve your gear. Crafting gives control over equipment, but the best items still need to be forged.

## Rules

### Currency (interview 2026-10-22)
- **Shards** — primary currency: obtained from disassembling items (`items.md`) and skill modifiers (`skill-modifiers.md`), from chests, from endgame scale. Shared across account (`account.md`).
- **1–2 rare currencies** for powerful operations. Drops from elites and bosses.
- Decision 2026-10-23: at start, **one** rare currency — **"Essence"** (drops from elites and bosses); the second will be introduced later, if needed.
- Decision 2026-10-23: until map version 0.4, Essence has no source — operations involving it are visible in crafting, but unavailable until elites and bosses appear. We will not implement a temporary source on the arena.

### Operations
| Operation | What it does | Cost |
|---|---|---|
| Upgrade rarity | common → magical → rare; adds affixes to minimum of new rarity | shards |
| Add affix | new random affix in free slot (prefix or suffix) | shards |
| Affix swap | **one affix chosen by player** is replaced with a new random one | shards + rare |
| Swap values | same affix and tier, new value within tier range | shards |
| Remove affix | removes chosen affix, frees the slot | shards + rare |

- Decision 2026-10-23: "Affix swap" replaces the chosen affix with one of the **same type** (prefix → prefix, suffix → suffix); existing groups on the item do not drop.
- Decision 2026-10-23: "Upgrade rarity" from magical → rare is **more expensive** than from common → magical.
- Decision 2026-10-23: With crafting counter, **both shards and Essence become more expensive**.
- Affix seed fixes and global affix rotations don't exist: rotating one affix plus removing it gives full control.
- **The cost increases with each operation on the same item.** An ideal item is possible, but expensive; loot remains valuable. The item does not break.
- Crafting — **a tab in the inventory, available only in the hub**: select an item → operations panel.
- **Unique and legendary items cannot be crafted.** Their value lies in drops.
- All operations use seeded RNG; new affixes and tiers are drawn from the same tables as drops (`data/affixes`), taking into account the item's level.

## Edge Cases
- Decision 2026-10-23: the crafting counter is stored within the item and is not reset; **number rotations are not counted** in the counter (the cost does not increase).
- Decision 2026-10-23: "Add affix" is not possible without a free slot; "Remove" **cannot** lower the item below its minimum rarity level (magic ≥1, rare ≥3) — to do so, you must first add an affix.

## Open Questions
- [x] Prices and price growth — `src/data/crafting.ts`, simulation `tools/sim/crafting.sim.ts` (2026-10-23): price grows +25% per craft; at level 20, crafting an item is possible every 1–2 runs; a ring with 6 required affixes — ~34 runs, with high tiers — hundreds.
- [x] Crafting is stronger than drops for a specific item — this is the essence of crafting (decision 2026-10-23); drops provide item level, high tiers, uniqueness, and base stats. This will be balanced (after ZBT-1).
- [x] Essence on maps (0.4): ~1 per map — 0.1 for elites + 0.5 for bosses, in the screen (decision 2026-10-23).
- [x] The name of the rare currency is "Essence" (2026-10-23). Icon appearance — ui-designer.
