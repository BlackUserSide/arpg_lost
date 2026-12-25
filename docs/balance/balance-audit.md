# Class balance and enemy balance · December 24, 2026

Audit of combat logic based on ae77777. Game parameters remained unchanged. [114 series in CSV](../simulations/balance-runs.csv) · [Simulator](../../tools/sim/classAudit.sim.ts) · [Graphs](../visualizations/balance-growth.svg)

## What to fix first

1. **P0. Winning on the last map guarantees an uncraftable reward.** Maximum character level is 40, and the chest drops items at levels 41–43. This applies to legendary items as well if they drop. On maps 38–39, a quick win can also ruin the reward.
2. **P1. Berserker loses run advantage in waves.** On map 40 with rare drops, two stones, and a dash, the berserker reached the boss 4 times out of 24, winning only once. The long-range sniper and pyromancer won all 24. Increasing rage flow in a separate experiment did not resolve the issue.
3. **P1. Ranger's performance is especially dependent on control.** On the same map and with rare items, a shift in strategy changed the long-range sniper's win rate from 2 to 24 wins. In melee, "Barrage" deals significantly more damage, but contact with crowds is risky.
4. **P2. General mob growth adjustment affects classes differently.** A smoother growth curve gave long-range classes 21–23 wins on map 40, while the berserker only achieved 2. First, check melee defense and item availability.

All percentages below refer to the bot, with 24 attempts per condition combination. One outcome changes the percentage by 4.2 pp. A one- to two-win difference is considered indeterminate.

## 1. Maps, experience, and loot availability

![Left: enemy HP growth and calculated DPS of the main skill. Right: character level after each map](../visualizations/balance-growth.svg)

| Map | Enemy HP × | Damage × | Boss HP | Hero level after win without repeats | Runs until same level achieved during farming |
|---:|---:|---:|---:|---:|---:|
| 1 | 1,00 | 1,00 | 600 | 2 | 0 |
| 5 | 2,93 | 1,46 | 1 756 | 4 | 6 |
| 10 | 6,00 | 2,15 | 3 601 | 6 | 27 |
| 15 | 9,98 | 3,00 | 5 990 | 8 | 67 |
| 20 | 15,08 | 4,03 | 9 048 | 10 | 127 |
| 25 | 21,55 | 5,28 | 12 929 | 11 | 206 |
| 30 | 29,69 | 6,79 | 17 816 | 12 | 307 |
| 35 | 39,89 | 8,61 | 23 931 | 14 | 431 |
| 40 | 52,57 | 10,79 | 31 544 | 15 | ≈577 |

Two different routes. In the first model, the hero hypothetically wins each map on the first try. We calculate expected XP for three rooms, 75 regular mobs, 4.5 elites, the boss, and a bonus of 7%. In the second model, the hero repeats maps of his current level until leveling up. Until level 40, it takes approximately 38.5 hours with four minutes per run without menu. Losses also retain earned experience, and penalties start on maps two levels below the hero's level. These are benchmarks; actual speed depends on the route.

[Design](../design/progression.md) assumes long-term leveling. [Maps](../../src/core/run/progress.ts) open upon victory, regardless of level. Already during a fast first run through map 1, the hero typically reaches level 2 and gets gear of level 4. This creates a motivation to slow down progression for access to better equipment.

### Chest check

Numbers — levels of all regular items in the chest. Bolded are unattainable requirements. Time is given with a 300-second limit.

| Map | >240 s, 2 items | >180 and ≤240 s, 3 items | ≤180 s, 4 items |
|---:|---:|---:|---:|
| 37 | 38 | 39 | 40 |
| 38 | 39 | 40 | **41** |
| 39 | 40 | **41** | **42** |
| 40 | **41** | **42** | **43** |

Verified through [planRunRewards](../../src/core/run/rewards.ts), [generateItem](../../src/core/items/generate.ts) and [canEquip](../../src/core/items/equipment.ts). Upon defeat in the boss room on map 40, a consolation item of level 40 is obtained. It can be equipped with a suitable class. Upon victory, loot and storage remain.

**Suggestion.** Separate the hero requirement from generation level. Limit the requirement to min(item level, 40), keep the generation level and speed bonus. Apply this to already saved items, interface, and equipment wearing checks. Verify 12 table cells, legendary items, and persistence after restart. Individually test the map level requirement for normal loot from a chest to prevent speed delay in item usage. Keep the experience curve as is.

## 2. Game Runs

In each win cell from 24 and the median time of successful run in seconds. In these runs heroes use normal movement, attack skills, and potions. Movement stones and skills are disabled for comparison. At levels 1 and 5, specialization skills are not available. Starting at level 6, Berserker, Sniper, and Pyromancer are selected.

| Map | Warrior | Ranger (distant) | Ranger (close) | Mage |
|---:|---:|---:|---:|---:|
| 1 | 24 · 130 | 24 · 127 | 22 · 100 | 24 · 76 |
| 5 | 17 · 159 | 22 · 149 | 20 · 101 | 24 · 127 |
| 10 | 19 · 124 | 24 · 110 | 22 · 72 | 24 · 96 |
| 15 | 10 · 161 | 13 · 111 | 13 · 76 | 24 · 86 |
| 20 | 0 | 5 · 130 | 7 · 85 | 21 · 114 |
| 30 | 0 | 1 · 147 | 0 | 3 · 108 |
| 40 | 0 | 0 | 0 | 0 |

Map 5 introduces a shieldbearer. By the 10th level, all characters unlock third-level skill effects and new base weapons. At level 15, a gravekeeper is added. At level 20, the distant sniper reaches the boss 20 times and wins 5 times, while the Berserker reaches the boss only twice. In the first case, the boss must be studied, in the second — room traversal. Short times of rare victories on higher maps reflect the selection of lucky runs.

### Influence of build and control

Stones in all rows — "Pure Power" and "Vampirism II" on the first skill. Standard selection takes the best of six available items on a slot, enhanced selection takes from 25 rare items. In both groups, item level equals hero level. Here, the ranger uses distant tactics.

| Conditions | Warrior 20 / 40 | Ranger 20 / 40 | Mage 20 / 40 |
|---|---:|---:|---:|
| Standard selection | 3 / 0 | 8 / 0 | 21 / 1 |
| Standard + movement | 8 / 0 | 21 / 9 | 24 / 9 |
| Enhanced selection | 23 / 1 | 22 / 2 | 24 / 22 |
| Enhanced + movement | 23 / 1 | 24 / 24 | 24 / 24 |
| Standard + movement + softened growth | 16 / 2 | 24 / 21 | 24 / 23 |

On 40th with standard selection and movement, the ranger has 9 deaths and 6 timeouts, the mage has 13 and 2, and the warrior has 24 and 0. Extending the timer will leave the main cause of warrior's losses. On enhanced selection with movement, the median battle time against a boss for the sniper is 35 seconds, for the pyromancer 40.6 seconds. For the melee sniper it's 19.1 seconds, but only 12 wins.

**Experience with enemy growth.** In the copy of the rules, only exponential HP coefficients have been changed from 3% to 2% and damage from 2.5% to 1.2% per level. At level 40 this amounts to approximately −32% HP and −39% damage. Introducing such a general patch entirely is risky. It nearly eliminates losses for ranged classes under standard selection.

## 3. Classes and skills

### Single target

A stationary target with radius 26, no armor, weapon of class, no gear or stones. In the main rotation, the first skill and base attack are used, when no resource is available. Comparison with one base attack. One fixed stream of random numbers, so tenths should not be interpreted as precise differences.

| Hero and distance | DPS in first 10 seconds, level 1 | DPS from 30–120 seconds, level 1 | Only base attack, level 1 | DPS from 30–120 seconds, level 20 | Only base attack, level 20 |
|---|---:|---:|---:|---:|---:|
| Warrior, 55 | 19,3 | 20,2 | 22,6 | 45,2 | 43,0 |
| Ranger, 55 | 42,0 | 35,8 | 14,1 | 79,0 | 22,9 |
| Ranger, 110 | 25,0 | 23,2 | 14,1 | 50,5 | 22,9 |
| Ranger, 280 | 8,8 | 10,5 | 14,1 | 24,7 | 25,9 |
| Ranger, 480 | 8,8 | 10,6 | 14,0 | 32,4 | 33,5 |
| Mage, 280 | 34,7 | 25,4 | 12,0 | 65,0 | 13,6 |

**Warrior.** Basic attacks have 130% weapon effectiveness compared with 100% for Cleave. Basic attacks are better against a single target early on. At the third skill level, 1.2 × 1.2 gives 144%, and every third swing covers a full circle. Each basic hit grants 5 Rage and Cleave costs 6. The three-gain cap rarely matters because basic attacks hit one target. Battle Cry adds to the increased damage total for 6 s on a 12 s cooldown. Saving 15 Rage for it competes with Shield Charge and Cleave.

| Separate change regarding the series with movement | Wins at 20, standard | At 40, standard | At 40, enhanced |
|---|---:|---:|---:|
| Control | 8 | 0 | 1 |
| Rage per hit 5 → 7 | 9 | 0 | not tested |
| Up to three targets for basic attack | 7 | 0 | 0 |
| Movement around target | 8 | 0 | 1 |
| Incoming damage ×0.8 | 15 | 0 | 5 |

Defense showed the greatest effect in the mid-game. At level 40, even with reduced damage and strong gear, 8 out of 24 reached the boss. The next experiment — separately test the "Cleave" radius 95 → 115 and defense at 2 seconds after a rush with incoming damage multiplier ×0.7. Do not combine them during testing. Compare the number of survivors to the boss, potion consumption, and room time.

**Ranger.** "Burst" fires five bolts dealing 65% of weapon damage with independent hits. At distances of 55 / 110 / 280 / 480, it hits 5 / 3 / 1 / 1 bosses. The maximum sniper bonus of +50% at long range does not compensate for the fivefold difference in hit count. In groups, level 3 penetration allows exceeding five hits per application. Melee tactics in full runs also alter trap frequency. To test the sniper role, try 100 / 70 / 40 / 40 / 40% normal damage from a single burst against the same target, while preserving full damage on new targets. First, recheck battle time in close range. Total bolt damage remains unchanged.

**Mage.** Fireball starts strong with a blast radius of 80 and three secondary projectiles dealing 35% each from level 3. Burning enemies explode for 30% of their maximum life as area damage for Pyromancers, so the effect scales with mob HP. Single-target DPS misses this benefit. The 40-point shield regenerates at 4/s even in combat. Teleport has two charges at the third skill level. A base damage nerf would also hurt Cryomancers. First measure damage from chain explosions and recovery from gems separately.

### Six specializations

On map 20 in the base scenario, Berserker and Guardian won 0 and 0, Sniper and Trapper at distance won 5 and 6, Pyromancer and Cryomancer won 21 and 14. At level 40, Cryomancer won once out of 24 with standard selection. No specialization won when only one item is on a slot.

- Guardian gains a stun scale; boss fill-up is half as fast, stun lasts 0.4 seconds. For Berserker to achieve maximum +45%, it must lose 75% of health. Equal hit counts do not prove equal specialization performance.
- The trap has three charges, chain reaction, and dependency on hitting the trap radius after activation. The bot does not plan chains. Based on this data, there is no basis for strengthening this branch.
- The cryomancer requires a slowed target to freeze. The bot applies "Ring of Ice" near three or more enemies, does not prepare combinations in advance. The comparison favors the pyromancer.
- The passive k_precise fixes a critical multiplier of 1.3 and a 100% chance. After that, bonuses to chance and multiplier lose direct effect. Check the warning when selecting. k_crystal leaves 1 HP and converts healing into a shield. The comparison based on HP alone distorts survivability.

## 4. Monsters, elites, and bosses

Map 40, one initial target at 280 units from a stationary hero, standard selection without stones. The hero does not retaliate. HP and shield are replenished every tick to measure damage beyond lethal. In cells, the median damage per 12 seconds / maximum sliding second, in percentages of initial HP and shield. Both metrics are calculated separately from 24 sets. Ammo and tags are intentionally omitted here.

| Enemy | From map | Speed | HP on 40 | Warrior, % | Ranger, % | Mage, % |
|---|---:|---:|---:|---:|---:|---:|
| Zombie | 1 | 75 | 841 | 43 / 8 | 62 / 11 | 57 / 10 |
| Runner | 1 | 150 | 473 | 35 / 7 | 52 / 10 | 51 / 10 |
| Archer | 1 | 90 | 631 | 39 / 9 | 54 / 13 | 49 / 11 |
| Shieldbearer | 5 | 60 | 1 157 | 60 / 12 | 83 / 17 | 76 / 15 |
| Bonebreaker | 10 | 85 | 736 | 35 / 13 | 50 / 18 | 45 / 16 |
| Necromancer | 15 | 85 | 946 | 58 / 25 | 79 / 34 | 70 / 29 |
| Cultist with summon | 20 | 80 | 946 | 79 / 18 | 113 / 29 | 99 / 26 |
| Necromancer with summon, phase 1 | 1 | 80 | 31 544 | 158 / 35 | 232 / 51 | 198 / 43 |

**Normal waves.** Zombies set a baseline threat. The runner first links the hero in combat; his speed with the fast modifier reaches 195 from a warrior's base speed of 200. The archer is forced to reduce distance. On the map at 20 and beyond, five out of eleven portions of the pool go to shield bearers and three new types, including two shield bearer weights. On average, about 7.2 cultists appear per run, distributed across waves.

**Shield Bearer** is the only unit with non-zero armor. On map 5, he has 77 armor. Physical damage at 20 loses about 44%, at 80 — 16%. All mobs have zero resistance to elements. This asymmetry exists between small physical hits and elemental damage. I suggest keeping the shield bearer role for now and separately comparing weight 2 → 1 on maps 5–9.

**Bone thrower and gravekeeper.** A three-throw volley is more dangerous in close range. The gravekeeper's mark grants a second to exit after placement; its maximum damage on map 40 is 194 before armor, 291 for elites. When multiple zones coincide, it's more important to track their total damage per second than the average hit.

**Cultist** spawns two zombies at once, with a maximum of four living ones. They disappear upon the host's death and do not grant experience, stones, or potion charges. When the summon is disabled on 20th victory, the berserker/far-range sniper/pyromancer win changes from 0/5/21 to 1/5/18. Disabling the summon does not resolve the issue. In the test, targets change and subsequent random events occur, so the mage's difference cannot be definitively attributed to explosions.

### Elite modifiers

1–2 elites appear in each combat room. Overall multipliers — HP ×4, damage ×1.5, experience ×5, radius ×1.3. Four equally probable modifiers are available from map 1.

| Modifier | Risk and action |
|---|---|
| fast | Movement and action speed ×1.3. The duration of the ability warning is preserved. Do not reduce it. |
| fat | Final HP ×12. The shield bearer at level 40 has approximately 13,880 HP, 44% of the boss's health, plus 361 armor. Check ×3 → ×2.5 for the modifier if room time heavily depends on this combination. |
| fiery | Complete conversion to fire, 25% chance of burning for 3 seconds. Normal armor does not protect against fire. Burning does not stack on itself. |
| explosive | Explosion with radius 90 after 1 second, maximum 291 fire damage at level 40 before defense. For a hero at the center, approximately 108 units must be traversed, taking into account the body radius. At speed 200, about 0.46 seconds remain for reaction. |

### Necromancer

After losing half HP, 1 second of invulnerability occurs, then the multiplier for new recharge and recovery is 0.75. The summon provides up to six simultaneously living allies. Nova activates at a gap of up to 90 and deals damage in a radius of 150 plus the hero's radius. Maximum on map 40 — 324 cold damage before defense or 81 with 75% resistance.

[Fan](../../src/core/world/abilities.ts) against a stationary warrior at distances 45 / 55 / 90 / 110 / 280 gives 5 / 3 / 3 / 1 / 1 hits. Five maximum copies on map 40 — up to 755 physical damage before armor. Armor is calculated per copy. In the second phase, three circles may intersect, each dealing up to 281 damage before armor. Intersection of three gives an upper bound of 842 by unrounded values. This is an estimate of the risk of a burst; the frequency of deaths from it was not measured.

Before the boss weakens, check in telemetry the percentage of deaths within 0.5 seconds from a single ability. A candidate for checking — the second and subsequent copies of one fan hitting the hero deal 50%. For a berserker, wave priority remains.

## 5. Resources, stones and crafting

| Class | Base reserve and regeneration | Starting rotation without gear, until full reserve is depleted | Steady coverage of consumption at level 20 with typical gear |
|---|---|---:|---:|
| Warrior | 100, start 0, +5 per base hit | 8 seconds with artificially full start | 47% |
| Ranger | 40, +10 per second | 5 seconds | 66% |
| Mage | 150, +7.5 per second | 13 seconds | 43% |

This scenario [resource.sim.ts](../../tools/sim/resource.sim.ts) includes the full rotation. The Warrior additionally gains up to 50 rage per full HP and shield loss from attacks. At level-up, all characters restore HP and shield, and Rangers and Mages also replenish resource. Late maps lose this frequent early regeneration.

- **Stones.** [supports.sim.ts](../../tools/sim/supports.sim.ts) at level 20 measures application frequency relative to zero-cost mode. With a costly pair, it drops from 56% to 39% for "Splitting" (power and echo), from 70% to 38% for "Barrage" (power and additional projectiles), and from 52% to 28% for the sphere (power and chain lightning). This is frequency, not final DPS. Traps and ice nova have stronger cooldown limitations.
- **Vampirism.** On dense group with unlimited resource, the III stone for pyromancer restores up to 30% HP per second, compared to 5% for berserker in the crowd scene and 5% for sniper on dense group. Scene geometry differs. On a solo distant target, mage gains 4%, sniper 1%. The stone itself does not introduce a limit. Passive k_leech grants 5% vampirism, caps total regeneration from it at 20% per second, disables life regeneration, and halves the effectiveness of potions. Check separately the variant with a total cap of 20% per second and compensation for the passive.
- **Accessibility.** For a full map, the expected value is 75 × 0.003 + 4.5 × 0.03 + 0.2 = 0.56 stones of any type. Out of 15 maps, about 12% have III tier, meaning on average one such stone every 15 full maps until type selection. Stones disappear upon death, but are preserved during timeout. Two specific II-tier stones — a controlled condition.
- **Crafting.** Three cleaned rooms yield 6 fragments upon disassembly; victory brings on average 0.95 ES. According to [crafting.sim.ts](../../tools/sim/crafting.sim.ts), at level 20, upgrading a rare item from 3 to 6 properties costs 30 fragments, and upgrading a common item to rare with 6 properties — 81. This is 5 and 13.5 full maps based on base income without disassembly. Replacing one property after the second path requires an additional 25 and 3 ES. Enhanced selection from 200 rare items per set — checking the upper boundary, not economic forecasting.
- **Potions.** Three charges of 40% per second, refill takes 15 points, elite grants 5. Most refills occur during waves. Killing summoned allies in boss fights does not refill potions. This further increases the value of dodging and healing on hits.

## 6. What to check after edits

1. Chest — all 12 combinations of time and map, saved items 41–43, unique and legendary rewards. Goal — zero unreachable requirements.
2. Warrior — test the proposed radius and defense separately, then together on maps 10, 20, 30, and 40 in both branches. Primary benchmark for a strong build — reaching the boss in at least 18 out of 24 runs without accelerating the first map by more than 10%.
3. Sniper and pyromancer — verify on groups and boss with manual aiming and touch control. Compare number of hits per volley, damage percentage from explosions, healing per second, and number of cooldowns.
4. After that, review mob growth. To make a release decision, repeat the comparison on at least 100 new initial values and on actual runs with accumulated loot. Proposed thresholds — working benchmarks.

## Methodology and reproduction

[Simulator](../../tools/sim/classAudit.sim.ts) calls createRun and stepRun with a step of 1/60 s. In CSV there are 114 rows with 24 runs, **2,736 runs**. Identical initial values: 20261224 + 7919 × i, i from 0 to 23. Geometry and wave composition are identical for one map; further actions and random numbers may differ. Variants use local data copies. User saves are not used.

Each map starts separately, hero level equals map number, experience within level is zero. Skills I at 1 and 5, III at 10 in tested series. Passives are taken by route from standard model, specialization in order entry, key, a1, b1, c1 when points are available at levels 6, 14, 22, 30, 40. On the first map there are no items, on the fifth — selection from three, then from six, except explicitly stated scenarios. The generator uses luck 0.15 without unique items, maintains weapon level and type. Item evaluation is approximate, considers damage, speed, HP, shield, armor, and resistances, does not optimize specific tags or critical hits.

Bot attacks the nearest enemy, bypasses obstacles, exits zones, and moves sideways from the close-range cone. The potion checks its reserve level once per second below 62% of total reserve. When mobility is enabled, the warrior reduces distance with a sudden leap; ranged classes retreat from threats toward the center of the room. The near variant changes the desired range of the ranger from 290 to 60. The bot does not guarantee optimal gameplay and may lose time at obstacles, reacting to warnings without human delay. Medians — upper values when the sample size is even. Time of victory and boss battle is counted only for victories. In CSV pool — initial HP + shield, largestHitPercent — median of the maximum single hit relative to the current maximum, hitsPerVolley accounts for all targets.

Specialization codes bz / gd — berserker / guardian, sn / tr — sniper / trapper, py / cr — pyromancer / cryomancer. Until specialization is chosen, the code indicates the future branch. base and early — base series, summons disables summoning of cultist. gems adds gems, mobility — gems and movement. rare and curve are compared with gems, rareMove and curveMove with mobility. Variants rage, guard, orbit and arc change respectively rage, incoming damage, movement around enemies, and number of targets of the base attack relative to mobility. Suffix Rare is compared with rareMove.

~~~powershell
$env:AUDIT_N = '24'
foreach ($scenario in 'base','early','summons','gems','mobility','rare','rareMove','curve','curveMove','rage','orbit','guard','orbitRare','guardRare','arc','arcRare') {
  $env:AUDIT_CASE = $scenario
  node node_modules/vitest/vitest.mjs run --config tools/sim/vitest.config.ts tools/sim/classAudit.sim.ts --disable-console-intercept -t 'full map'
}
$env:AUDIT_CASE = 'base'
node node_modules/vitest/vitest.mjs run --config tools/sim/vitest.config.ts tools/sim/classAudit.sim.ts --disable-console-intercept -t 'progression|gate|sustained|fan|pressure'
$env:SIM_ONLY = 'pace,hero,curve,maps,newmobs,drops,resource,leech'
node node_modules/vitest/vitest.mjs run --config tools/sim/vitest.config.ts tools/sim/mobScaling.sim.ts tools/sim/resource.sim.ts tools/sim/supports.sim.ts tools/sim/crafting.sim.ts --disable-console-intercept
Remove-Item Env:AUDIT_CASE,Env:AUDIT_N,Env:SIM_ONLY
~~~

[Standard model](../../tools/sim/mobScaling.sim.ts) was used for the growth graph and performance evaluation, with 60 samples per point. It assumes 2 hits of "Volley" on the boss, 55% of attack time directed at the boss, and does not account for resource depletion in DPS evaluation. The geared profile provides gear three levels above the map in bypassing requirements. Win outcomes are based solely on actual in-game actions with allowable gear. Full combination of stone pairs has been halted; individual scenarios of cost, drop, and recovery have been checked. There are no manual gameplay sessions or player statistics from audits.
