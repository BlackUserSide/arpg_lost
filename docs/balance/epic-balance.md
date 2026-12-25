# Balance for first playthrough · solution for general epic

**Main risk — variability in time between waves.** All 16 new series ended with victory on map 40 at level 40. In 14 control series, eight finishes occurred before 20 hours, four between 20–25 hours, and two after. Two additional series test cryomancer changes. Total of 6,053 attempts, 201 deaths, and 172 time-outs. Of the 11,866 items distributed, none were inaccessible by level. Additionally, 498 isolated battles were analyzed. The game code has not changed at this stage.

**Solution for alignment.** In one experimental mode, combine main progression, protection against repeated time-outs, and alternative combat objectives. Compare within the mode early cryomancer slowdown and weaker crown. Until testing across multiple builds, keep current parameters in the main game. Do not increase enemy health or reduce damage for all ranged classes.

## Six specializations

Clocks with conditional 15-second intervals between attempts, standard selection. One playthrough per cell. On the first start number, all heroes had a crown for a certain period; on the second start, no one had it. Random items, number of defeats, and hero routes vary. The last two columns isolate one change on identical heroes. A positive value indicates a longer clear time.

| Hero | Index 1, h | Index 2, h | Without key node effect | Crown +30% instead of +50% |
|---|---:|---:|---:|---:|
| Berserker | 17,68 | 21,04 | +0,7% | +4,0% |
| Guardian | 18,07 | 24,23 | −2,4% | +8,8% |
| Sniper | 13,76 | 16,99 | +1,2% | +6,6% |
| Trapper | 15,85 | 21,07 | +2,6% | +4,0% |
| Pyromancer | 15,17 | 19,62 | +7,6% | +5,2% |
| Cryomancer | 21,90 | 27,47 | 0,0% | +10,9% |

- **Berserker.** Keep the warrior's already applied growth. Two series without death. The health loss bonus provides little value in this strategy. Replace the low-health acceleration node with a crit node, giving −1.5% time. A separate gameplay style with controlled health expenditure is needed to evaluate this branch.
- **Guardian.** The defensive node can extend combat duration and still be useful. In three trials of stage 29, abandoning counterattacks in favor of armor and resistances increased time by 7.1%. Keep counterattacks and resolve time-outs through mission structure. Do not enhance the base damage of either warrior.
- **Sniper.** Leader even without a crown. In trial 2, the hero achieved 2,899 hits out of 355 attempts, and the guardian achieved 92,924 hits out of 381. The bot maintains good distance control. Without a distance bonus, final map victory distance decreased from 3 to 2, and the time of two pairs increased by 19.1%. Keep maximum +50% and five bolts. Check pressure on distant enemies and moving targets. In [the previous trial](focus-audit.md), applying 65% of all burst damage to total damage gave +7.3% time. Changing the formula without verification of catch risk is risky.
- **Trapper.** Replacing explosion radius with fire damage in three trials provided +0.6%. Keep three charges and chain reaction. A bot that pre-deploys multiple traps is needed to evaluate the chain's value.
- **Pyromancer.** Small spheres have been adjusted to 35% of total damage. In trial 2, a regular selection took 19.62 hours, while defensive selection took 19.87 hours. Without explosions, cleanup takes noticeably longer. Replacing b1 with expanded explosion a2 accelerated six pairs by 5.6% median. Keep burning and explosions at 30% health. Check builds with radius before further modifying the fire sphere.
- **Cryomancer.** In series 1 throughout the campaign no freezing or explosions were recorded. The passive requires slowing **until** the new attack hits. Its own 3.5 s of slowing with a 3 s recharge leaves a narrow window for reuse. The main path allows a slowing attack from the staff.

### Cryomancer and control cost

| Build, index 2 | Time, h | Deaths | Timeouts | Freezes | Explosions |
|---|---:|---:|---:|---:|---:|
| Normal | 27,47 | 27 | 36 | 17 | 62 |
| Normal, early slowdown | 22,40 | 6 | 8 | 953 | 2 238 |
| Protective | 25,27 | 34 | 18 | 70 | 121 |
| Protective, early slowdown | 32,16 | 44 | 66 | 2 485 | 3 620 |

With fixed gear across nine quests, incoming hits fell from 256 to 188. Freezes reached 18 from 0 and explosions reached 50 from 0. Time changed by only +0.1%. In the defensive series with the change, 41 timeouts occurred in the last two chapters. The current shortening rule excludes layouts with five or six rooms. Early fights affect later loot, so crowd control alone cannot explain the time difference.

**Candidate for testing.** Move the base staff shot slowdown by 20% to 2 s from cr_a2 into cr_entry at level 6. In cr_a2 test the enhancement of this same slowdown to 30% for 3 s without a second independent stacking. Update a2 has not been modeled yet. Keep the new freeze at 1 s, replacing the boss slowdown with 0.3 s, +25% damage to frozen targets, and explosion at 20% health. "Heart of Winter" retains full conversion of fire ball and its own slowdown. Do not require a unique staff for class functionality.

## Gear, stones and opponents

| Experiment | Wins on missions | Mission time | Wins on map 40 | Map 40 time |
|---|---:|---:|---:|---:|
| Crown +50% → +30%, incoming damage still +40% | 53 → 52 out of 54 | +5,4% | 16 → 16 out of 18 | +8,7% |
| Cost of "Pure Power" ×1.40 → ×1.30 | 54 → 53 out of 54 | −2,5% | 16 → 14 out of 18 | 0,0% |
| Thick Elite ×12 → ×8 health of regular mob | 54 → 54 out of 54 | −1,2% | 16 → 17 out of 18 | −2,4% |

**Crown.** The reduction affected the cryomancer and guardian more than the snipe. Check +30% separately. With the k_glass keystone, the current multiplier pair gives ×2.10 outgoing and ×1.96 incoming damage; after the change, ×1.82 and ×1.96. The influence of the other nine unique items and three legendary items individually is not measured. Priority for checking includes weapon resource return, crit healing with guaranteed crit, triple trap with charges, and teleport without cooldown. Keep drop weights unchanged.

**Stones and passives.** "Pure Power" and "Vampirism" together multiply base cost by 1.68. For the fire orb, this is 15.12 mana instead of 9 before other effects. The price reduction also accelerates the snipe and pyromancer. Keep ×1.40 and ×1.20. When evaluating the other stones, consider that the bot evaluates unused variants. Regular nodes and six key nodes of the general tree did not undergo full permutation. Their numbers cannot be changed based on the frequency of such bot selection.

**Enemies and bosses.** In the new series, only 9 out of 373 defeated enemies occurred on boss maps, including the path to the altar. In the old series, out of 32 such defeats, only nine had a boss appear. Keep [curved growth](../../src/data/maps.ts), elite rank ×4 health and ×1.5 damage, speed, fire, and explosion modifiers. Reducing elite health has little impact on typical clearing. For necromancer, preserve damage and health. To assess difficulty, separately consider time after the altar, hits from dangerous attacks, and the proportion of deaths from each enemy type. The single boss on 40 maps and the absence of new enemy types after area 20 remain a risk to variety.

## Campaign and rewards

Currently, [map unlock rules](../../src/core/run/progress.ts) grant access to the next boss immediately after victory. In the [old linear path test](campaign-audit.md), 30 heroes completed at levels 18–32. Median times by specialization were 5.01–8.82 hours per map. This is a historical benchmark before the last mage adjustment. All new series now play under **experimental** rules of the [campaign simulator](../../tools/sim/campaign.sim.ts). This mode does not yet exist in the game.

I suggest keeping 40 maps, with the first two without preconditions. Before the first call of the remaining bosses, count area quests at one level lower. Preserve victory counts for death and timeout, allow immediate re-engagement with previously defeated bosses. The counter resets on each map. Five maps form a chapter.

| Chapter | Missions per map | Rooms | Speed goal, s | Experience bonus for clearing | Level after chapter¹ |
|---|---|---|---|---|---|
| I | 0, 0, 1, 2, 2 | 5 | 180 | 7% | 6 |
| II | 3 | 6 | 210 | 7% | 10–11 |
| III | 5 | 7 | 210 | 7% | 16 |
| IV | 7 | 7 | 220 | 7% | 21 |
| V | 9 | 7 | 225 | 7% | 25–28 |
| VI | 11 | 7 | 225 | 7% | 30–32 |
| VII | 14 | 6 | 205 | 27% | 36–37 |
| VIII | 13 | 5 | 190 | 52,4% | 40 |

^ Ranges among those who reached [original 60 series](journey-audit.md). A total of 315 tasks and 40 boss map victories. Specialization points at 6, 14, 22, **28, 36** instead of 6, 14, 22, 30, 40. Thus, the hero manages to play through the fifth keystone until the final stage. The experience curve is preserved according to the [formula](../../src/core/progression/levels.ts) round(180 × L^1,2 × (1 + 0,15 × (L − 1))), maximum 40.

**Protection against getting stuck.** In the old log of 752 time-outs, 449 occurred on stages 21–23 immediately after the cultist appeared in area 20. A stage match does not prove fault of a single mob type. In 470 out of 663 time-outs on seven-room tasks, the hero managed to pass six rooms. After two time-outs on current map tasks, even with a break, the next seven-room tasks should be reduced to six rooms to win the boss battle. Count experience for victory with multiplier 1,07 × 7/6 instead of 1,07. Do not recalculate experience upon killing a second time. In [10 comparisons of the Guardian](../simulations/journey-guard-pairs.csv) the number of time-outs decreased from 482 to 112, with 10 completions instead of 9. In two series, time-outs increased. Reducing does not guarantee victory.

**Gear and economy.** The model rewards one item per victory, another item after 30 seconds before the target is reached, and +1 generation level upon hitting the target. Every third victory within the map replaces one item with a piece of equipment of a matching type in a specified slot. A total of 90 such rewards are available. The proportion of common, magical, and rare items in this slot is 55/33/11 out of 99. The requirement remains at the region level. In Chapter VIII, there are additionally 2 shards and 0.15 essence per quest. The boss retains 2–4 items and its chances for rare loot. In the old 59 full series, all 44 444 items were accessible by level. Requirements for foundations are not reduced again.

The bot quickly fills the gear. By Chapter II, the median number of attempts reaches 8 rare items and 48 affixes. In Chapter VII, 287 replacements were recorded on 9,020 issued items, and in Chapter VIII, only 165 replacements on 8,506 items. This ratio of actions to items is not the chance of improvement. The bot consumes its free reserve of 70 shards for candidates, fills slots, and disassembles excess stones. Test the second strategy with a reserve of 70 and replacement of only one weak line in a new item. Keep [prices](../../src/data/crafting.ts) of 5/12 for rarity upgrade, 8 for addition, 10 and 1 essence for property change, and a 25% growth rate for each considered operation. For late-game, evaluate the time until useful replacement, the number of actually used target rewards, and the reserve currency of the frugal hero.

## Duration variants

In four existing room templates, 315 mandatory cleans are at risk of becoming monotonous. [Calculation](../simulations/epic-duration.csv) replaces only the time of **victory** tasks from chapters III–VIII with a conditional active defense duration. The task number is counted within the map. Failures, routes, loot, and experience are recorded. One incomplete guardian is excluded. This is a sensitivity test of the old 59 runs, not a wave simulation.

| Variant | Replacements from 315 | Without pauses | With 15-s pause | With 30-s pause | Longer than 25 h at 15 s |
|---|---|---|---|---|---|
| Only cleanup | 0 | 17 | 25 | 33 | 7 |
| Every third task every 240 s | 85 | 24 | 35 | 44 | 8 |
| Every second task every 240 s | 135 | 28 | 44 | 45 | 8 |
| Every second task every 255 s | 135 | 36 | 47 | 38 | 8 |
| Every third task every 270 s | 85 | 27 | 41 | 39 | 8 |

For the prototype, I propose a range of **240–255 seconds** on every second task from map 11. At 240 seconds, there is less risk of delaying defensive formations and more buffer until the 300-second limit. At 255 seconds, the result is better with 15-second pauses. In both cases, different objectives are needed, for example rune holding and escort with active combat until completion. Exclude waiting in an empty arena. Preserve the experience, elite, and reward budget of regular tasks. Link the bonus chest duration to fulfilling additional conditions; otherwise, defense systematically removes the hero's speed bonus. Test in combat before inclusion in the main campaign.

On **14 new control series**, the same calculation with 15-second pauses yields 7 hits at 240 seconds and 8 hits at 255 seconds instead of 4. In both cases, three heroes now exceed 25 hours instead of two. The fastest sniper even completes at 255 seconds within the calculated 18.45 hours. Task duration itself does not resolve the gap.

## What to transfer into development as a single package

1. **Progress and saving.** Introduce a clear distinction between regular missions and boss maps. Store the hero's current target, win counters, timeouts, and the fact of defeating the 40th boss. During migration, preserve unlocked maps and access to the current boss, apply requirements from the next new map. On the 40th map of an old profile, preserve access and victory without recording it. Link counters to specific targets, eliminate redundant reward issuance. Do not transfer into the game the mechanic of a simulator with forced status change of active run.
2. **Combat and reward distribution.** Implement basic chapters and protection against getting stuck under a switch for testing. In [finishRun](../../src/core/run/finish.ts), only victory over the required boss unlocks the map. In [reward plan](../../src/core/run/rewards.ts), separate rewards for missions and bosses. Check stone transfer after timeout, absence of legendary reward for a mission, full inventory, repeat after exit, level boundaries 28/36, and loading of old heroes. In the interface, display progress, target, and reward conditions.
3. **Comparison of options in the simulator.** First, fix control of the new version for both equipment strategies. Check early slowdown separately, the crown +30% separately, and both changes together. Recalculate the crown rating taking into account incoming damage from a specific strategy. Compare priority gems with the version without the second gem and with one area support on a compatible skill. Test targets at 240/255 with real enemy flow, without artificial idle periods. For weak builds, check reduction from 6 → 5 after two timeout events in Chapter VII with experience compensation ×6/5. This is a new hypothesis. Do not transfer it into the game yet.
4. **Release conditions.** Minimum 6 specializations × 2 strategies × 5 identical starting numbers on the final variant and control, up to 500 attempts. Proposed threshold — 60 finishes, at least 48 hits in 20–25 hours, medians of each specialization within this interval, and maximum-to-minimum ratio ≤1.20 in each strategy. Monitor level 38–40, 350–400 attempts, availability of items, separately deaths and timeouts, crown-free battles, freeze contributions, and time until useful replacement. Manually verify pauses, control of melee and ranged heroes, wave duration, and progress readability. If thresholds are not met, keep the experimental mode disabled.

## Methodology and limitations

- [Run-throughs](../simulations/epic-journeys.csv) and [chapter breakdown](../simulations/epic-chapters.csv) are obtained from temporary diagnostic copies of the [campaign](../../tools/sim/campaign.sim.ts) and [map management](../../tools/sim/mapPolicy.ts) scripts. In all series P_SHORTEN=1, P_LIMIT=500. Indices 1 and 2 are used for chapters across all six branches, with defensive branches having index 2 for both mages. For cr with index 2, both selections are repeated with the addition of cr_a2 mechanics to cr_entry (cold=1). The standard cr_a2 route is not taken. Battles are launched with seed = 20261224 + 7919 × index + 104729 × attempt number. The generator and post-split harvesting may diverge. Comparing two indices does not isolate a single item.
- hours — time spent in maps, with15 adds 15 seconds between attempts. Medians fieldSec and bossSec are calculated based on victories, bossSec starts from boss appearance. crownAfter — number of attempts after which the hero receives a crown. Freeze and burst counters indicate status and area events of deathExplosion. A status event may not appear upon fatal hit, the boss is considered and included in case of replacement slowdown. For pyromancer, the explosions are fire-based. In the third and half columns, the duration calculation is shown when every third or second task on map 11 is replaced.
- [Individual battles](../simulations/epic-pairs.csv) and [effects](../simulations/epic-effects.csv) use the hero from series 1 before the first attempt of stages 16, 29, 38, 40. Areas 15, 28, 37 and boss map 40. Rooms 7, 7, 5 and 3 before the boss. New numbers 84561 + 7919 × stage + 104729 × j, j from 0 to 2. Results are not returned to the campaign. medianPct — median of 100 × (variant time / control time − 1) upon two victories. Negative numbers indicate acceleration. bossMap includes the path to the boss. Comparisons within a build are dependent.
- live — current battle parameters. fat2 changes the life of elite thick units from ×3 to ×2 above rank. power130 reduces the cost multiplier of "Pure Power" from 1.40 to 1.30 on all skills. noKey disables only the specialization keystone mechanic, leaving descendants. alt replaces the fourth node a2 with b1 for warriors and hunters, b1 with a2 for others. Trials before the fourth node and duplicate b1 for guards and hunters on stages 38 and 40 are excluded. early grants a slowdown to the cryomancer's staff from the first node, early130 combines it with power130.
- For crown30, control is only crown50. In both cases, the same test helmet of level 14 is worn with +15% increased damage, +25% increased crit chance, and +12 resources. Only the more multiplier is changed. This is a sensitivity test to the bonus for the bearer, not a comparison with an equivalent rare helmet. For all other variants, control is live.
- The bot stays at a distance of about 290 and usually applies new attacks only closer than 135 when there are three or more enemies. Its gear prioritization considers crown damage output and ignores its penalty to incoming damage. Passive node paths and gem selections are restricted. It is not possible to declare an optimal build or consider all untried nodes as weak based on these trials.
