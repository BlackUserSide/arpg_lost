# Warrior at levels 1–20 · December 25, 2026

Comparison with 7597e81. Goal — fewer kills per hit and longer boss fights while maintaining passability and rare item advantages. Design reference [map design](../design/maps.md) — 180–300 seconds together with the boss.

## Results

| Levels and kit | Per hit | Boss, s | Entire map, s | Wins |
|---|---:|---:|---:|---:|
| 1, start | 47 → 25% | 35 → 47 | 133 → 150 | 6 → 6 of 6 |
| 3, 5, 6, 8, standard | 47 → 24% | 35 → 47 | 125 → 158 | 35 → 34 of 36 |
| 3, 5, 6, 8, rare | 96 → 72% | 14 → 22 | 78 → 96 | 36 → 36 of 36 |
| 10, 12, 15, 18, 20, standard | 32 → 20% | 39 → 48 | 157 → 179 | 60 → 59 of 60 |
| 10, 12, 15, 18, 20, rare | 84 → 58% | 15 → 24 | 95 → 116 | 60 → 60 of 60 |

Ratio — number of common mobs killed by a single hit / total deaths of common mobs, including lost maps. Time — median win time across level, kit, and specialization combinations. On standard kits all 102 attempts reached the boss after patching. Three boss losses, no timeouts. Rare kits still finish faster than target and pass too confidently. Further overall damage reduction risks worsening performance with the Guardian.

## What Changed

×0.5 multiplier on three attacks reduces flat damage contributions. Base melee damage ranges are now 16–22, 24–34, and 39–54, without gear 13–19. Melee bonus up to multiplier equals 2 × max(0, L − 10) + 3.5 × max(0, L − 15). This compensates for damage drop on later maps. Regeneration increased from 1.5 to 2 per second. Summon reduces incoming damage by 40% during buff duration. Changes apply to existing swords. [Old audit](warrior-balance-analysis.md) refers to previous parameters.

## Repetition

Run `npx vitest run --config tools/sim/vitest.config.ts warrior --silent=false` with the variables below. For the original series, use the same simulator with data 7597e81. Map equals hero level. Seed = 20261224 + 7919 × (W_START + i). Both specializations at level 6. Item selection by score may change the chosen base. Standard selects from 3–6 items per slot, rare from 25 rare items. These are separate builds, without campaign loot accumulation.

- Table — W_START=340, W_N=6, W_LEVELS=1,3,5,6,8,10,12,15,18,20,30,40, W_TRIALS=live. Duplicate starts without gear are excluded. At level 30 and 40, standard achieves 9 → 14 wins out of 24, rare 24 → 23 out of 24. At level 40, standard remains heavy, 4/12.
- Other levels — W_START=500, W_N=4, W_LEVELS=2,4,7,9,11,13,14,16,17,19. After correction 72/72 in each profile.
- W_GEAR=standard, W_START=700, W_N=16, W_LEVELS=5,20, W_TRIALS=live,basic. At level 5 with skills 14/16 versus 2/16 with only base attack. At level 20 berserker 16/16, guardian 15/16, without skills both 0/16.
- W_GEAR=standard, W_START=810, W_N=8, W_LEVELS=20, W_TRIALS=live,rank1,broadsword,war_sword. With the same supports and passives, first rank of all skills gave 4/16, third rank 13/16. Separately, on third rank switching only the sword base from broadsword to war_sword gave 11 → 13 wins out of 16. Median map of berserker dropped from 201 to 182, guardian from 225 to 213. Guardian won 5/8 with the best sword, result is sensitive to map set.

4–6 maps per combination are used for detecting major shifts across the entire range. On problematic levels, an additional 16 maps and 8 for paired comparisons are used. One outcome out of six changes the evaluation by 17 pp. Minor differences in victories are unreliable. The bot uses core combat logic and a fixed tactic. The enjoyment of control and the real pace of item acquisition require game testing.
