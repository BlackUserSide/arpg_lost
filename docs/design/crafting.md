# Crafting

**Status:** draft
**Stage:** M3 (version 0.3)

## Goal
Unused loot transforms into progress: you dismantle excess → improve your gear. Crafting gives control over equipment, but the best items still need to be forged.

## Approved scope for ZBT-1 and Basic Launch

Per [#48](https://github.com/BlackUserSide/arpg_lost/issues/48), enable all five operations in the hub inventory for both stages after [#70](https://github.com/BlackUserSide/arpg_lost/issues/70) is complete. Keep the tab hidden until then. Use the current prices for testing. Final balance remains open.

Before economy testing, verify the panel in game on desktop and on phones in portrait and landscape. With long translations, check that players can select equipped and stored items, target affixes, read costs and disabled reasons, see the result and remaining balance, and return to inventory. Touch must work without hover or accidental equipping. Record screenshots and distinguish emulation from physical devices in #70.

### Economy comparison for [#53](https://github.com/BlackUserSide/arpg_lost/issues/53)

Compare a crafting profile with a drop-only control across classes on maps 30–40. Use matching seeds, starting gear and balances, reward conditions and salvage rules. Keep crafting randomness separate from loot rolls. Use the same treasury rules in both profiles, including speed bonuses and defeat rewards. Track passive respec spending separately.

Report upgrades per run, gear ceilings, clear rates, currency income, spending by operation and remaining balances. Compare with ZBT-1 observations. The existing [gear audit](../balance/gear-audit.md) models rarity upgrades and affix additions only. To evaluate Essence demand, record how often players replace or remove affixes and model those choices explicitly.

## Rules

### Current availability and currency
The hub inventory currently hides Craft (`SHOW_CRAFT_TAB = false` in `InventoryScene.ts`). Salvage, account balances and saved item counters remain active. Players can spend shards on passive respecs, but cannot use the crafting panel to spend either currency.

Under [#62](https://github.com/BlackUserSide/arpg_lost/issues/62), equipment comes from the [end-of-run treasury](maps.md). Victory speed affects chest quality. Defeat still grants 2 shards per cleared room and 0.1 Essence per elite killed, plus one map-level item if the boss room was reached. Victory adds 0.5 Essence for the boss. Fractional Essence carries over.

In the hub, keep useful drops and salvage unwanted stash items for shards (1 normal, 3 magic, 8 rare, 25 unique, 100 legendary). Account for automatic salvage on overflow only once. Skill modifier salvage also contributes shards.

### Existing panel and operations
When enabled, open Inventory → Craft in the hub. Select a stash or equipped item without changing equipment. For replacement, value reroll or removal, tap the target affix. The panel shows the price and why an action is unavailable. A successful operation highlights changes and updates the wallet.

Base prices from [crafting rules](../../src/data/crafting.ts) remain subject to balance testing.

| Operation | What it does | Base cost |
|---|---|---|
| Upgrade rarity | Normal → magic or magic → rare, filling the new minimum | 5 or 12 shards respectively |
| Add affix | Roll an eligible prefix or suffix in a free slot | 8 shards |
| Affix swap | Replace the selected affix | 10 shards + 1 Essence |
| Reroll values | Keep the affix and tier, roll within its range | 4 shards |
| Remove affix | Free the selected slot | 8 shards + 1 Essence |

- Decision 2026-10-23: "Affix swap" replaces the chosen affix with one of the **same type** (prefix → prefix, suffix → suffix); existing groups on the item do not drop.
- Decision 2026-10-23: "Upgrade rarity" from magical → rare is **more expensive** than from common → magical.
- Decision 2026-10-23: With crafting counter, **both shards and Essence become more expensive**.
- Affix seed fixes and global affix rotations don't exist: rotating one affix plus removing it gives full control.
- Each counted operation adds 25% of the base price to future counted operations on that item. Round each currency to the nearest whole unit, halves up. Value rerolls always cost 4 shards. Items never break.
- Disable operations with insufficient funds, a missing required selection or no eligible affix pool. Rare items cannot upgrade further. Normal items must upgrade before adding affixes.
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
