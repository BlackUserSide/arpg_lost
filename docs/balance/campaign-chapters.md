# Eight chapters for the first hero

**Project for testing in the simulator.** Game rules and saving remain unchanged. Time until first victory on map 40 is estimated at **20.52–24.29 hours** with an average pause of 15 seconds. This is a forecast based on previous battles. Experience calculation is done separately.

[Plan of all 40 maps](../simulations/chapter-plan.csv) · [Calculation for six specializations](../simulations/chapter-time.csv) · [Initial audit](pace-audit.md)

## What changes for the player

The first two maps introduce combat and boss immediately. Before the third boss, the hero chooses the first quest. Subsequently, victory over the boss unlocks the next map, and on the map, the path to the first boss encounter goes through quests. The boss remains a separate short run. In total, you need to win **315 quests and 40 battles on boss maps**. A loss counts as one attempt. Completed quests and accumulated experience are saved.

This changes the [current access rule](../design/maps.md). Today, after a victory, you can immediately proceed to the next boss. If all quests are left voluntary, a fast hero can skip them and the 20–25 hour forecast will no longer work. Therefore, for testing, a mandatory number of victories with free quest selection is proposed. Skipping already completed stages upon re-engaging a defeated boss is always allowed. There is no minimum level requirement.

## Route

Each chapter contains five boss maps. In the "Quests" column, the volume is indicated **for the entire chapter**. Quest time serves as a guideline for room composition. The timer for each run remains 300 seconds. Hours include the forecast for failed attempts and pauses.

| Chapter and maps | Player's main task | Quests | Rooms in the quest | Goal on the quest | Average hours |
|---|---|---:|---:|---:|---:|
| I · 1–5 · Shrine | Master the altar, choose a weapon, bypass the shield bearer | 5 | 5 | 3 min | 0,45 |
| II · 6–10 · Shrine | Choose specialization, learn to approach archers | 15 | 6 | 3 min 30 s | 1,13 |
| III · 11–15 · Crypt | Divide groups and exit the dangerous zone of the gravekeeper | 25 | 7 | 3 min 30 s | 1,77 |
| IV · 16–20 · Crypt | Break through to the cultist and disrupt reinforcements pressure | 35 | 7 | 3 min 40 s | 2,47 |
| V · 21–25 · Shrine | Choose battle order with archers and front line | 45 | 7 | 3 min 45 s | 3,23 |
| VI · 26–30 · Shrine | Select defense against various elite combinations | 55 | 7 | 3 min 45 s | 3,92 |
| VII · 31–35 · Crypt | Test the build against fast and explosive elites | 70 | 6 | 3 min 25 s | 4,77 |
| VIII · 36–40 · Crypt | Use the final specialization node and complete the build | 65 | 6 | 3 min 10 s | 4,63 |
| **Total** | **355 wins** | **315** | | | **22,36** |

The five tasks of the first chapter are distributed before bosses as 0, 0, 1, 2, 2. Later, the map contains 3, 5, 7, 9, 11, 14, and 13 tasks respectively. In later chapters, rooms are reduced from seven to six to leave room for dangerous battles. Part of the time is shifted from the final stage to the middle of the campaign. Originally, the last chapter was planned to take 6 hours.

Current zones and enemies are used [current zones and enemies](../../src/data/maps.ts). The shield bearer, bone thrower, gravekeeper, and cultist appear at level areas 5, 10, 15, and 20. No new enemy types after level 20 or new bosses are included. Currently, there are four standard room templates and one necromancer. For a long campaign, monotony risk will remain even with precise duration matching.

## How to structure task selection

On each step, two options with different objectives and equal contribution to progression are available. One of them changes the type of the task relative to the previous victory. Both options display enemy composition, reward, and remaining mission count. After victory, the choice updates. After defeat, you can switch options without penalty. There is no entry fee, series reset cost, or enemy bonus for hero lag.

| Type | Battle Solution | Win Condition |
|---|---|---|
| Hunting | Choose which of the two marked elites to target first | Eliminate both targets and complete the clearing |
| Seals | Choose the order of the two altars. The first determines which group emerges earlier | Activate both seals and repel their waves |
| Breakthrough | Choose the branch with a dense front line or the branch with archers | Traverse the selected branch and clear the exit |
| Defense | Choose a position at one of two entrances and intercept groups from both sides | Survive the final wave and eliminate attackers |

All actions take place within a set number of rooms. Targets are drawn from regular waves. Additional waves beyond the calculated composition, timer waiting, and allies with separate health bars are not needed. The total number of enemies in branches is equal for the first check. The impact of composition and wave order on classes is tested separately.

**Example for map 37.** There will be 13 quests on level 36 area and a battle on map 37. The route variant consists of three groups of four quests and a final breakthrough. In each group, the player alternates hunting, defense, sealing, and breakthrough in a selected order. Rewards for quests 3, 6, 9, and 12 can be obtained for the required slot. After losing to the boss, the player must only repeat the battle on map 37. Groups are needed for progress display, and save points are preserved after each quest.

## Character Progression

- Set [level cost](../../src/data/progression.ts) equal to the rounded value `180 × L^1,2 × (1 + 0,15 × (L − 1))`. A more expensive curve was used in the preliminary experiment with alternating maps. Quests provide a different amount of kills, so the calculation has been redone here.
- Before boss M, the quest uses level M − 1. The boss and three rooms before him have level M. The item requirement level equals the area level. Penalties for low area and an upper level limit on item level are set to three levels above the area level.
- Check specialization points at levels **6, 14, 22, 28, 36** instead of 6, 14, 22, 30, 40. Standard passives are issued as before. Continue bot routes after exhausting its list of 25–26 standard keystones until class comparison is completed.
- Victory bonus on boss map and in quests I–VI equals 7% of kill experience. In quests VII–VIII, a **27%** bonus is offered for the first successful completion of each step. The additional 20 percentage points applies only to the hero's experience from the current quest. It does not apply to skills, retries, defeats, or regular boss battles. For example, 2,000 kill experience yields 540 bonus instead of 140.

### What does late-quest bonus provide

Checked 1,000 pairs of calculated runs with the same wave composition in each pair. In all attempts, the hero wins. This check verifies the availability of rewards by level without additional experience from losses.

| Rule | Level after map 40 | First wins where level is insufficient for boss items |
|---|---|---:|
| 7% along the entire path | 999 heroes at level 39, one at level 38 | 3,830 out of 40,000 |
| 27% in tasks VII–VIII | 1,000 heroes at level 40 | 0 out of 40,000 |

The problem starts at map 37 with a normal bonus. In the proposed variant, the average level after maps 5, 10, 15, 20, 25, 30, 35, and 40 was respectively 6, 10.92, 16, 21, 25.95, 30.03, 35.99, and 40. Before the first boss, a level 1 hero becomes level 2 after victory. Level availability does not guarantee suitable weapons or useful properties.

## Rewards and crafting

1. **Boss maps.** Leave a [chest](../../src/core/run/rewards.ts) with 2–4 items and current boundaries of 180 and 240 seconds. Preserve a special chance for a unique item and a separate chance for a legendary item on map 30. With 11 mandatory wins from map 30 to map 40, the chance of at least one successful roll at 0.2% totals only 2.18%. A legendary item should not be a requirement for progression.
2. **Tasks.** After a win, give one item of the region's level. If the time is not above the boss's target plus 30 seconds, give a second item. If the time is not above the target, increase the level of both items by one. Example for boss VI — one item for 256–300 seconds, two items up to 255 seconds inclusive, two items with increased level up to 225 seconds inclusive. No special boss roll. Items are given upon completion, as in the current game.
3. **Slot selection.** Every third task within the map allows selecting the slot for the first item before entering. The counter resets before each boss. Throughout the campaign, there are 90 target items, including 40 in the last two chapters. When selecting a weapon, the class is taken into account. For target items, use regular, magical, and rare bases with relative weights of 55 / 33 / 11. Rarity and properties are chosen randomly. Unique and legendary items are not reworked or created through slot selection.
4. **Defeat.** Keep experience from kills, fragments from passed rooms, and essence from elite encounters. The comfort item remains only upon reaching the boss room. Preserve support stone rules for death and time expiration.
5. **Economic check.** On the direct path, there are 2,165 combat rooms. With two fragments per room, you get 4,330 fragments before item disassembly. With an average of 1.5 elites per room, at stakes of 0.1 per elite and 0.5 per boss, approximately 345 essence is obtained. Defeats will add income. The previous bot hardly spent resources after property completion. Before price changes, compare it with a bot that replaces undesirable properties on rare items and improves values.

According to [current prices](../../src/data/crafting.ts), the first three property changes on a fresh rare item cost a total of 38 fragments and 4 essence, including rounding. Even 20 such items require only 760 fragments and 80 essence. This is a budget example, not a spending forecast. If most late-game loot is immediately sent for disassembly, first check candidate quality for replacement and target reward frequency. The last existing property threshold is item level 30.

## What will result by class

Prediction uses speed and battle outcomes from the [map rotation log](../simulations/pace-runs.csv). In numerical values, 15-second pauses between attempts are accounted for. The number of attempts and deaths are individually rounded.

| Specialization | Attempts | Deaths | Timer | Without pauses, h | With pauses, h | Of which Chapter VIII, h |
|---|---:|---:|---:|---:|---:|---:|
| Berserker | 363 | 0 | 8 | 20,11 | 21,62 | 3,36 |
| Guardian | 367 | 0 | 12 | 20,21 | 21,74 | 3,15 |
| Sniper | 385 | 30 | 0 | 18,92 | 20,52 | 5,62 |
| Trapper | 397 | 39 | 3 | 22,64 | 24,29 | 7,11 |
| Pyromancer | 369 | 4 | 10 | 20,51 | 22,05 | 4,35 |
| Cryomancer | 383 | 8 | 19 | 22,39 | 23,98 | 4,22 |

Overall spread equals 18.4% relative to the fastest completion. Within the final stage, the difference is much greater. The Trapper's estimate is 2.26 times higher than the Guardian's. Zero warrior deaths are inherited from the old log. The model cannot predict a new cause of death in long-term missions.

| Assumption Check | Range, h |
|---|---:|
| Pause 10 seconds | 19,98–23,74 |
| Pause 15 seconds | 20,52–24,29 |
| Pause 20 seconds | 21,05–24,84 |
| Tasks shortened by 5%, pause 15 seconds | 19,62–23,13 |
| Tasks lengthened by 5%, pause 15 seconds | 21,41–26,25 |

### How to verify the calculation

**Duration.** 4,538 rows with policy `circuit` are taken. The chapter is determined by the number of the next uncompleted map `frontier`. For each chapter, the average time to victory for all specializations is calculated. For each task, the original attempt duration is multiplied by the ratio of the target task duration to this average. For boss maps, the multiplier is one. The original death remains a death if the timer does not expire earlier. A result over 300 seconds is considered a defeat at the 300-second mark.

Within each pair «chapter and specialization» attempts, seconds and defeats are multiplied by the required number of wins divided by the number of remaining wins in the sample. The calculation is performed separately for quests and bosses, then summed. The sum of seconds plus 15 seconds per attempt, except the first in the campaign, is divided by 3600. In the [time table](../simulations/chapter-time.csv) the initial sample size, average win time per chapter, and fractional ratings before rounding are specified.

**Experience.** In the [map plan](../simulations/chapter-plan.csv) the area level, room, target time, bonus, and average levels are listed. The columns standardLocked and proposedLocked count cases of level shortage after a corresponding boss from 1,000 routes. For each room, 2–3 waves of 8–12 mobs and 1–2 additional elites with fivefold experience are randomly selected. Weights and thresholds from the [enemy pool](../../src/data/maps.ts), [base experience](../../src/data/mobs.ts), 90 for necromancers, and [current growth and penalty rules](../../src/core/progression/levels.ts) are applied after each kill. Normal room mobs are first calculated, then elites. Separate number streams are used for both series, with the same starting value 87547 and step `x = (1664525 × x + 1013904223) mod 2^32`. Combat, additional summons, item selection, and player actions in this check are not included.

Experience and time calculations are independent. Previous battles used a different experience curve and higher mob health. New time targets were selected for design purposes. There is no confirmation that the specified number of rooms will achieve such speed or that the player will find 315 quests interesting. This can only be verified on a prototype.

## Check order before transfer to game

1. **Start with Chapter VII–VIII in the simulator.** On identical gear and initial stats, compare 5, 6, and 7 rooms, three variants of defense selection, and the current enemy health curve versus the experimental one. Count separately deaths, timer, damage before death, boss fight duration, and number of upgrades. For hunters, check retreat upon trap placement; for mages, check cleanup speed; for warriors, check pressure from ranged attacks. Do not change class coefficients across one series.
2. **Then the full route with an empty profile.** Five initial stats per specialization, standard and defense-oriented item selection. Also check the hero's path with a shared inventory separately from the first hero. Desired median values for the first hero — 20–25 hours, 350–400 attempts, finish at level 38–40, at least 95% of first boss rewards available by level. Median time variation across specializations up to 20%. For the final chapter, separately verify the benchmark to be within 1.5 times the range between extremes. The current forecast for Chapter VIII does not meet this condition.
3. **Short gameplay prototype before releasing all chapters.** Check the first five maps and one late route. Measure pauses, task switching frequency, and repetitions. If selection does not affect movement, target priority, or rewards, do not increase task count for the sake of hours.
4. **Compatibility.** Quest progress is stored in the character. Only defeating a boss opens the next map. When continuing an old save, keep access to all unlocked bosses, including the last available one. Do not re-pay for previous stages. Simultaneously save the number of completed steps, experience, and rewards to prevent duplicate reward distribution upon reprocessing. Verify loading after a defeat, character change, full inventory, and repeated victory on map 40.
