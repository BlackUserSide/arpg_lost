# Equipment and Rewards from Maps · December 24, 2026

Balance analysis before changes. [Original balance audit](balance-audit.md). Variant B has been implemented. 120 combinations of map and speed have been checked. The original behavior analysis is preserved below. [Inventory](../screenshots/equipment-pc.jpg) · [Level Limit](../screenshots/equipment-mobile.jpg) · [Equipment at Level 40](../screenshots/equipment-max.jpg)

## Solution

**I recommend Variant B.** For a new item dropped from a chest, the generation level equals the map level with bonuses. The required hero level equals the map level, capped at the maximum hero level. The encouraging reward remains at the map level. The rule applies uniformly to all rarities, including the additional legendary item.

Example for a 20-level hero on a 20-level map with a 300-second limit.

| Win time | Number of items without additional legendary | Item level | Current requirement | Requirement B |
|---|---:|---:|---:|---:|
| Over 240 s | 2 | 21 | 21 | 20 |
| Over 180 s and up to 240 s inclusive | 3 | 22 | 22 | 20 |
| Up to 180 s inclusive | 4 | 23 | 23 | 20 |

If a level 18 hero completes a level 20 map, they still need to level up to 20. This preserves the meaning of progression and level caps when items are passed through a shared inventory. The level is tied to the item's origin, so two level 23 items from maps 20 and 22 may require levels 20 and 22 respectively. Both numbers are needed in the tooltip.

## Why a single limit of 40 is insufficient

[Reward plan](../../src/core/run/rewards.ts) adds one level per boss and another up to two for speed. [Equipment check](../../src/core/items/equipment.ts) compares the item's level against the hero's level. On maps 38, 39, and 40, respectively one, two, and three speed variants result in an unattainable requirement. For all three legendary items, levels 41–43 have been checked. In all nine cases, a hero at level 40 receives a level error.

In the table below, the hero's level is fixed at the moment of equipping. There are a total of 40 maps × 3 speed categories. Only the level check pass is measured. Weapon class, slot, and unique item duplication restriction apply separately. Combinations are counted with equal weight, which does not represent actual player distribution.

| Rule for new reward | Hero equals map, out of 120 | 1 level below, out of 117 | 2 levels below, out of 114 | Unattainable at maximum level |
|---|---:|---:|---:|---:|
| Current item level | 0 | 0 | 0 | 6 |
| A. Limit requirement to hero's maximum | 3 | 0 | 0 | 0 |
| B. Require map level | 120 | 0 | 0 | 0 |
| C. Require item level minus 3, minimum 1 | 120 | 78 | 38 | 0 |

**A** fits for urgent fix without changing the pace up to level 40. **C** is easier to store, but leaves a speed penalty. For example, a hero at level 18 on map 20 can equip an item at level 21 after a slow win, and receive an item at level 23 with a requirement of 20 after a fast win. This allowance also applies when transferring items to another hero. **B** removes the requirement dependency on speed within a map.

## How long should we wait now

Median number of wins on a map until the first reward requirement is met, including the first win. Start with zero experience on the map level. For 51 wins in the table after obtaining an item, there remain another 50 repetitions.

| Map | Bonus +1 | Bonus +2 | Bonus +3 |
|---:|---:|---:|---:|
| 1 | 1 | 2 | 5 |
| 5 | 3 | 7 | 14 |
| 10 | 7 | 15 | 26 |
| 15 | 11 | 22 | 39 |
| 20 | 15 | 30 | 51 |
| 30 | 23 | 48 | 80 |
| 37 | 30 | 61 | 102 |
| 38 | 31 | 63 | unreachable |
| 39 | 32 | unreachable | unreachable |
| 40 | unreachable | unreachable | unreachable |

On each row there are 500 consecutive sequences. Room plans were created through [createRun](../../src/core/run/run.ts), then [experience](../../src/core/progression/levels.ts) was awarded in wave order per monster, elite monsters with their multiplier, bosses, and map completion. A penalty was applied for a two-level difference. The generator's initial value is 20261224 + 7919 × series index from 0 + 101 × win number from 1. This is the experience model under guaranteed wins. On more difficult maps, XP grows, and upon defeat, part of the experience is retained. The data does not predict campaign duration.

In a separate run with one win per subsequent map, the median hero level after maps 5 / 10 / 20 was 4 / 6 / 10. Variant B resolves the issue of speed-based rewards and upper limits. The experience lag relative to map number remains a separate issue.

## Risk of early progression

There are thresholds for base weapon and armor [in the data items](../../src/data/items.ts). Variant B allows early use of these bases for faster progression. Checked via grantRunRewards, with 3,000 fast chests containing four items per map, initial value set to 13253 for each map. In sequence, the sword, crossbow, and staff alternated. Chests with at least one item matching the base above the map level were counted.

| Map | Base threshold | Chests | Share |
|---:|---:|---:|---:|
| 7 | Weapon 10 | 430 | 14,3% |
| 12 | Armor and shield 15 | 2 331 | 77,7% |
| 17 | Weapon 20 | 305 | 10,2% |

This is the presence of a new base, without comparison to the equipped item. For example, base armor chain 20–30, plate 60–80. For a hero in plate armor, this difference is noticeable. On maps 5, 12, 20, and 27, the speed bonus also unlocks the next property tier at levels 8, 15, 23, and 30. After level 30, no new tiers are available. Remaining advantages are in the number of items and the probability of magical and rare items.

I suggest keeping early bases as rewards for speed and measuring the time to clear, number of deaths, and actual armor replacements on maps 12–15 before any warrior enhancements. If the jump turns out to be too large, separately verify the preservation of the minimum base level for equipping. Such a caveat will again delay the use of some fast rewards.

## Implementation after agreement

- Keep Item.level for generation and [crafting](../../src/core/items/craft.ts). Add an optional field requiredLevel for new items. Pass the map level through the reward plan, including an additional legendary item. The map level cannot be reliably reconstructed from a single Item.level.
- For old items and sources without requiredLevel, apply A. Item 43 will become available at level 40, item 23 will remain with requirement 23. Retroactively guessing speed bonus is impossible. New and old items of equal power may differ in requirement. Existing properties should not be transferred.
- Apply one function for calculating equipment requirements, cell darkening, corner number, and [tooltip](../../src/render/itemText.ts). Source of maximum value — progression.maxLevel. Update both comparisons in [InventoryScene](../../src/render/InventoryScene.ts) and strings uk, en, de, pl. In rewards, preserve the actual item level.
- In [save loading](../../src/save/validate.ts), validate the new field. For new rewards, check allowable gap with item level; for missing or invalid fields, use fallback rule. Check inventory, equipped items, and overflow. Crafting currently copies other fields.
- Leave unchanged the probability, crafting cost, experience, slot limits, weapon type, restriction on identical unique rings, and class parameters.

## Verification

Before changes, 109 item, reward, crafting, unique item, save, and tooltip tests passed. Equipment gate diagnostics confirmed six unreachable combinations. This is a check of current behavior. After implementation, new rule checks will be required.

1. All 120 win variants, exact thresholds of 180 and 240 seconds, encouraging chest, and legendary items. The hero at map level passes the level restriction; the hero below that level does not pass.
2. With identical initial data — item levels, rarity, base, properties, and generator state — the values match the original. Crafting before and after save preserves requirements.
3. Old items 40–43, two heroes with shared inventory, removal and re-equipment, overflow, inappropriate weapon, duplicate unique ring.
4. In the game, verify the cell, tooltip, and actual equipping on both PC and in a narrow window across all four languages.
