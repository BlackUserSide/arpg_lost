# Campaign lasting 20–25 hours for the first hero

[Compare scenarios and time in menu](../visualizations/pace.html) · [Summary](pace-summary.csv) · [Stages](../simulations/pace-stages.csv) · [New runs](../simulations/pace-runs.csv) · [Initial series](../simulations/campaign-runs.csv)

**Alternating three maps is closest to the target, but it shouldn't be fully implemented into the game.** Heroes reached the final stage in 19.33–23.41 hours within maps. Out of 4,538 attempts, 4,280 completed on already defeated maps. This took 118.83 out of 126.62 hours, or 93.8% of the time.

For the next check, I would keep equipment requirements, take the fifth specialization point at level 36 as a benchmark, and check late repetition reduction. Before changing game coefficients, we need to determine what players do between the first victories. A single increase in mob health and level cost does not solve the repetition issue.

## How long do maps take

The first four columns show hours spent inside maps without menu access. A ≥ sign indicates a stop due to attempt limit reached on map 40. The last column is an arithmetic evaluation described below.

| Specialization | Current game | By level | Alternating | Free assault | Adjusted forecast |
|---|---:|---:|---:|---:|---:|
| Berserker | 8,57 | 15,98 | 20,35 | 25,55 | 21,89 |
| Guardian | 9,55 | 16,17 | 20,01 | 23,52 | 21,58 |
| Sniper | 4,33 | 13,12 | 19,33 | 20,08 | 20,83 |
| Trapper | 5,13 | 15,12 | 23,41 | 30,60 | 24,72 |
| Pyromancer | 6,84 | 15,49 | 21,28 | ≥45,44 | 22,68 |
| Cryomancer | 15,22 | 17,36 | 22,25 | ≥51,04 | 23,68 |

In the current game on the selected series, 662 out of 772 items are unavailable by level. If voluntarily progressing through levels, all 958 items become accessible, but the campaign takes 580–592 attempts, sometimes with 32 consecutive runs on a single map. Even with 15 seconds on the menu, all six runs finish before 20 hours.

**Free assault with penalty should be excluded.** Pyromancer did not take map 38 within 1,200 campaign attempts, despite reaching level 40. He died in all 68 attempts to complete this map at hero level 38, when the penalty stopped applying. The bot last changed equipment on attempt 611 and ended with 15,328 shards. Cryomancer spent 22.14 hours on one stage 34 and still did not complete map 35 by the end of the series. In total, 631 out of 764 rewards from first victories remain closed due to level restrictions among six heroes on this route. The scenario shows a risk of dead ends for specific builds. Reducing this risk to just mob strengthening is insufficient.

## Time spent during alternating phases

| Maps | Target, h | Inside maps, average | With 10-second pauses, average | Compare to |
|---|---:|---:|---:|---|
| 1–5 | 0,50 | 0,32 | 0,34 | On average about 19 minutes inside maps |
| 6–10 | 1,00 | 0,82 | 0,90 | First specialization point at level 6 |
| 11–15 | 1,50 | 1,30 | 1,45 | Second point at level 14 |
| 16–20 | 2,00 | 1,92 | 2,13 | Guardian 2.19 h, sniper 1.56 h without pauses |
| 21–25 | 3,00 | 2,68 | 2,97 | Third point at level 22 |
| 26–30 | 4,00 | 3,39 | 3,75 | Fourth point at level 28 |
| 31–35 | 5,00 | 4,58 | 5,02 | From 3.92 to 5.50 h without pauses |
| 36–40 | 6,00 | 6,10 | 6,65 | From 4.49 to 8.46 h without pauses |
| **Total** | **23,00** | **21,10** | **23,20** | **5 out of 6 hits the target in both cases** |

- **Warrior.** Berserker and Guardian completed 743 runs without a single death. The Guardian's last five stages are approximately four hours faster than the trapper's. Based on these data, there is no basis to further enhance the warrior's defense.
- **Ranger.** All 62 sniper deaths and all 84 trapper deaths occurred on stages 37–40. The trapper lost 3.14 hours on these stages, including failed retries. Before mob weakening for all classes, it is necessary to check the ranger's defensive builds.
- **Mage.** Alternating pyromancer and cryomancer resulted in 8 and 14 deaths, respectively. For both, the last two equipment changes during stages 36–40 occurred at attempt 576. A significantly worse result in free assault requires checking item selection and passives.
- **Rewards.** All 960 items from early victories progress to level. All six heroes achieved the fifth specialization node on stage 36 and finished at level 40. From the final stage, 5 to 8 rare item slots are occupied. Throughout the campaign, 2,406 out of 97,460 obtained shards were spent on six heroes. On stages 36–40, across 1,168 attempts, 19 equippings occurred, 24,327 shards were obtained, and 18 were spent. Increasing crafting costs by itself will not create new reasons to change gear.

## How stable is the target 20–25 hours?

Without breaks, the spread between extreme results is 21.1% with a benchmark of 20%. The sniper finishes in 19.33 hours. If adding 10 seconds between runs reduces the spread to 19.3%, the trapper exceeds the upper limit at 25.60 hours. All six finish within the range only if the common average pause for all lies approximately between 3.1 and 7.3 seconds. The actual time in the menu is still unknown.

**Hypothesis to be tested for the next series** — reduce the volume of repetitions on stages 36–40 by 10%, while keeping attack time to the next map unchanged. With even experience distribution, this corresponds to approximately +11.1% experience per such repetition. The observed speed, hit frequency, and item quality are preserved in the calculation. Each repetition on these stages is assigned a weight of 0.9, while all other attempts receive a weight of 1. The formula for the prediction in hours for a pause of d seconds is `(Σᵢ wᵢ × (tᵢ + d) − d) / 3600`, where wᵢ is the attempt weight and tᵢ is its duration in seconds. In the first table, d = 10.

| Average pause | Alternation by log, ch | Predicted with correction, ch |
|---|---:|---:|
| 0 seconds | 19,33–23,41 | 18,76–22,58 |
| 5 seconds | 20,40–24,51 | 19,80–23,65 |
| 10 seconds | 21,46–25,60 | 20,83–24,72 |
| 15 seconds | 22,52–26,70 | 21,87–25,79 |

At 10 seconds the prediction gives a spread of 18.6%. This is a recalculation of already recorded attempts. With real experience acceleration, enemy drops and loot sets will change. Even the calculated variant leaves approximately 725–769 runs per hero.

## How to obtain duration without hundreds of identical repetitions

At [timer of 300 seconds](../../src/data/maps.ts) 40 victories with the first attempt take a maximum of 3 hours 20 minutes within maps. In the alternating scenario, the first victories took on average only 72 minutes per hero. The remaining time must be filled with in-game tasks.

1. Leave 40 maps as campaign milestones. For the next model, check chapters with five maps between bosses, each with different tasks, such as elite hunting, clearing, and battle for reward on a selected slot. Do not require consecutive victories over the same boss.
2. Compare short runs with more substantial quests. With an average time of 3 minutes 30 seconds within a quest and 15 seconds between them, 368 attempts will be needed over 23 hours. This serves as a content volume benchmark until such quests have been tested in simulation.
3. Before changing game coefficients, measure live players' pauses, check alternative armor sets, and track shard consumption for property replacement. Repeat the comparison across several initial values with identical rules for all classes, and separately test a player who always goes to the last open map.

## What was specifically tested

First hero, empty inventory, first victory on map 40. One run per scenario for each of the six specializations. Of 24 series, 22 ended in victory. The log contains 13,767 new attempts, plus 1,413 taken from the control series. Battle logic, gear, item requirements, rewards, crafting, and map opening order are taken from the game. Experimental parameters exist only in [simulator](../../tools/sim/campaign.sim.ts).

| Scenario | How the bot selects a map | Parameters |
|---|---|---|
| Current game · mixed | Goes to the last open map. After two failures, makes up to five attempts lower or until level increases | Unchanged |
| By level · level | Waits for the next map's level, repeating the highest suitable one | Unchanged |
| Rotation · circuit | Also waits for level, cycles through up to three of the last suitable maps | New level cost, enemy health, and specialization durations |
| Open assault · open | Tries the last map without waiting for level. After two failures, retreats according to the mixed with rotation rule | Circuit parameters plus enemy strength boost for hero lag |

On retry, the bot takes the upper bound as the smaller of two values — the hero's level and the number of the last completed map. After a failed retry, it may drop even lower. This is the bot's decision. [Game](../../src/core/run/progress.ts) advances to the next map after defeating the boss, regardless of level. Therefore, the circuit result cannot be guaranteed by simply replacing the [experience table](../../src/data/progression.ts).

### Experiment Formulas

- To transition from level L to the next, the game rounds `180 × L^1,20 × (1 + 0,15 × (L − 1))`. In circuit and open, the first two parameters are 245 and 1.15. The cost is increased by 36% at the beginning and approximately by 13% at level 39. Monster experience growth is preserved, with a victory bonus of 7%. A map two levels lower provides 80% of normal experience for killing. This further slows the alternation.
- On map M at n = M − 1, the enemy health multiplier changes from `(1 + 0,40n) × 1,03^n` to `(1 + 0,46n) × 1,03^n`. On map 40, this increase is about 14%. Base armor and damage curves are preserved. Only in open, when falling behind by G levels at entry, health is additionally multiplied by `1,45^G`, and damage by `1,35^G`. At G = 3, this becomes ×3.05 and ×2.46.
- In two experimental scenarios, the specialization point thresholds are shifted from 6 / 14 / 22 / 30 / 40 to 6 / 14 / 22 / 28 / 36. This allows using the last node until the final stage. The individual contribution of each change in these series is not measured.

### How to read the results

- Time includes all runs with transitions between rooms, death, and timer expiration. A scenario with a pause of d seconds adds `(attempts − 1) × d / 3600` hours. This is an estimate of sensitivity to menu interaction. Player manual measurements are not available. Spread is calculated as maximum time divided by minimum time, minus one.
- Stage time is attributed to the next unreached map (frontier). For example, all retries after opening map 36 until victory on it are counted in stage 36. A loss on a retry counts in both retry time and lost time. These metrics cannot be summed. Heroes still gain experience from losses.
- A closed reward means that when an item is given to the hero, the hero's level is insufficient. Weapon compatibility and usefulness of properties are checked separately upon equipping. Fragments come from dismantling as well. The bot improves equipped items and adds properties, but does not re-select individual properties. Player spending may exceed.
- The [combat bot](../../tools/sim/mapPolicy.ts) from the [previous audit](campaign-audit.md), step 1/60 seconds, is used. The path of regular passives is fixed and may end before level 40. Choosing items based on property evaluation does not guarantee good defense. A single series on a route shows a possible outcome but does not provide a reliable class rating.
- Control taken from [original log](../simulations/campaign-runs.csv) for mixed with index 0. The index of new series is also 0. Initial number is 20261224, to which 104729 × attempt number is added. When route differs, the same map may appear on different attempts. The order and fields of the log are described in [methodology](campaign-audit.md#what-do-the-columns-mean). In the summary and stages, complete = 1 means victory on the last specified map. plus15 within a single stage excludes the pause before its first battle, so for the entire campaign use the summary.

### Re-run

In PowerShell from the project root, one route can be launched with the following command. For the rest, P_POLICY and P_SPEC change. Specializations are denoted in the order of the table above — bz, gd, sn, tr, py, cr. Attempt limits for level, circuit, and open are 820, 1100, and 1200 respectively.

```powershell
$env:P_POLICY = 'circuit'
$env:P_SPEC = 'gd'
$env:P_INDEX = '0'
$env:P_LIMIT = '1100'
node node_modules/vitest/vitest.mjs run --config tools/sim/vitest.config.ts tools/sim/campaign.sim.ts --disable-console-intercept
```

The COLUMNS line defines the header, ROW defines the next run. A successful test exit confirms the integrity of the state. The finish is checked separately based on victory on map 40.
