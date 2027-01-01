# Sunken Ruins hunt versus room runs

**Recommendation for [#142](https://github.com/BlackUserSide/arpg_lost/issues/142): iterate in isolation.** The [hunt](../design/temple-route.md) gives a meaningful choice between chests, shards and XP. Even a full clear shortened map 1 by 24% on average (124.7 → 95.4 seconds). The shortest route killed one warrior in five, while both ranged classes won every attempt. Check the pace, melee risk and readability with players before considering adoption. No rule, reward or rollout changes.

## What pays for the extra fights?

The table uses totals divided by total active minutes, including failed attempts. Chests count wins. Every win earned two extra items. Loading, menus, loot management and restarts cost zero in this comparison, favouring short runs.

| Class | Route | Wins / 60 | Seconds / attempt | Shards / attempt | Shards / min | XP / min | Chests / min |
|---|---|---:|---:|---:|---:|---:|---:|
| Warrior | Rooms | 60 | 152.7 | 6 | 2.36 | 149 | 0.39 |
| | Rush | 48 | 94.2 | 3.72 | 2.37 | 138 | 0.51 |
| | Cap | 60 | 122.3 | 6 | **2.94** | 154 | 0.49 |
| | Full | 60 | 131.2 | 6 | 2.74 | 156 | 0.46 |
| Ranger | Rooms | 60 | 139.6 | 6 | 2.58 | 163 | 0.43 |
| | Rush | 60 | 83.0 | 4.52 | 3.27 | 191 | 0.72 |
| | Cap | 60 | 93.6 | 6 | **3.85** | 200 | 0.64 |
| | Full | 60 | 100.2 | 6 | 3.59 | 204 | 0.60 |
| Mage | Rooms | 60 | 81.7 | 6 | 4.40 | 279 | 0.73 |
| | Rush | 60 | 43.7 | 3.75 | 5.15 | 331 | 1.37 |
| | Cap | 60 | 50.5 | 6 | **7.13** | 371 | 1.19 |
| | Full | 60 | 54.7 | 6 | 6.59 | 374 | 1.10 |

- **Rush for chests.** All 180 rushes activated below 53 kills. Pursuers brought 16 to six shards by the end. Warriors died 31–69 seconds into the boss phase on 12 seeds. Their successful rushes averaged 95.2 seconds. The slight chest advantage over cap assumes immediate retries.
- **Stop at the cap for shards.** The sixth shard requires 53 of 70 originals. Reaching it before heading to the altar added 28.1, 10.6 and 6.8 seconds per attempt respectively over rush. It raised shard throughput by about 24%, 18% and 38%. The boss phase shortened as more enemies died on the approach.
- **Finish for XP per attempt.** Beyond the cap, clearing everything added 6.6 seconds and 28 XP on average, with no more shards or better chest tier. Full beat cap on XP per minute by just 1–2%. Full was slower on 51, 52 and 56 of 60 paired seeds respectively. Eight cap attempts killed all 70 anyway.

## Bot measurements

Means over 60 attempts per row. Travel, combat and idle partition run time. Altar is elapsed time at accepted activation. Boss spawn followed 1.5 seconds later on every attempt. Fight measures spawn to win or death, including any remaining packs. Kills include the boss on victory and exclude summons. Damage totals use hit and damage-over-time events against mobs and the player.

| Class | Route | Travel s | Combat s | Idle s | Altar s | Fight s | Kills | XP | Dealt | Taken | Peak active¹ |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Warrior | Rooms | 15.0 | 132.5 | 5.2 | 105.6 | 45.5 | 82.2 | 380 | 2596 | 437 | 14 |
| | Rush | 14.1 | 80.1 | 0.02 | 34.0 | 58.7 | 37.3 | 217 | 1690 | 471 | 34 |
| | Cap | 21.5 | 100.8 | 0.03 | 65.9 | 54.9 | 62.0 | 314 | 2184 | 522 | 34 |
| | Full | 25.3 | 105.9 | 0.02 | 82.4 | 47.3 | 71.0 | 341 | 2329 | 529 | 34 |
| Ranger | Rooms | 6.9 | 127.6 | 5.0 | 99.7 | 38.3 | 82.2 | 380 | 2821 | 78 | 14 |
| | Rush | 7.0 | 75.9 | 0 | 28.0 | 53.5 | 46.3 | 264 | 2237 | 58 | 46 |
| | Cap | 8.5 | 85.0 | 0 | 49.7 | 42.4 | 61.5 | 313 | 2541 | 46 | 46 |
| | Full | 11.2 | 89.0 | 0 | 61.4 | 37.3 | 71.0 | 341 | 2776 | 54 | 46 |
| Mage | Rooms | 6.7 | 70.1 | 4.9 | 58.8 | 21.4 | 82.2 | 380 | 2869 | 61 | 14 |
| | Rush | 8.3 | 35.4 | 0 | 18.4 | 23.9 | 38.5 | 241 | 1812 | 42 | 28 |
| | Cap | 9.9 | 40.6 | 0 | 29.9 | 19.1 | 61.0 | 312 | 2328 | 21 | 28 |
| | Full | 12.4 | 42.3 | 0 | 35.8 | 17.3 | 71.0 | 341 | 2545 | 11 | 28 |

¹ Maximum awake mobs in a single post-step snapshot across the row, including summons and the boss. Mean run peaks were 12.7 in rooms and 19.4–19.5 across hunt routes. Active originals from multiple packs coexisted in 173/180 rush, 178/180 cap and 179/180 full attempts, up to six groups. This counts distant stragglers too.

**Timing and tiers.** All 180 room victories (64.3–179.2 s) and 528 hunt victories finished below the [3–5 minute target](../design/maps.md), including the boss. The longest hunt took 159.5 s. Room timeouts were 0/180. Hunt finishes past 300 s were 0/540, with no bot cutoffs. Top / lower / base chests were 180 / 0 / 0 in rooms and 528 / 0 / 0 in hunts. The 12 deaths had no chest. The sample cannot estimate how removing the timer affects slower players.

### Mark count

Each row combines all three classes. Kills here count only originals at activation and at the end. The same 10, 31 and 19 seeds recur across routes and classes.

| Marks | Route | Wins / attempts | Seconds | Altar s | Fight s | Kills at altar → end | Shards | XP |
|---:|---|---:|---:|---:|---:|---:|---:|---:|
| 2 | Rush | 30/30 | 77.5 | 20.4 | 55.6 | 15.7 → 35.0 | 3.53 | 229 |
| 2 | Cap | 30/30 | 93.1 | 52.4 | 39.2 | 55.5 → 59.9 | 6 | 311 |
| 2 | Full | 30/30 | 99.3 | 63.4 | 34.4 | 70 → 70 | 6 | 340 |
| 3 | Rush | 87/93 | 71.3 | 26.5 | 43.3 | 24.2 → 37.1 | 3.72 | 232 |
| 3 | Cap | 93/93 | 89.7 | 48.7 | 39.6 | 55.1 → 60.8 | 6 | 314 |
| 3 | Full | 93/93 | 95.4 | 60.1 | 33.8 | 70 → 70 | 6 | 342 |
| 4 | Rush | 51/57 | 75.4 | 30.6 | 43.3 | 31.6 → 46.6 | 4.68 | 262 |
| 4 | Cap | 57/57 | 85.0 | 46.2 | 37.3 | 55.3 → 60.3 | 6 | 312 |
| 4 | Full | 57/57 | 93.2 | 57.6 | 34.1 | 70 → 70 | 6 | 340 |

Two marks gave the earliest rush activation but the longest mean boss phase. Mark count varies with seed, layout, XP earned before the boss and surviving pursuers. These groups do not isolate its causal effect.

## Navigation and performance

**Bots.** No locked altar visits or unfinished marks across 540 hunts. Bots know the live coordinates of every mark. No awake enemy stayed within five units of its sampled position for five seconds while at least 520 units away and outside a cast. This screen misses short stalls, local congestion and circling. The [core tests](../../src/core/run/temple.test.ts) also exercise the eastern crossing, blocked shots and backtracking.

**Scripted navigation in Chrome.** On seed 1, place the invulnerable warrior at entry, fork, locked altar, dry pool, colonnade, junction and altar in order. Sample the HUD after one simulated second at each stop. In both viewports, all 28 expected cue placements were present, inside the screen and at least 22 pixels apart within each snapshot. At the fork, all four cues were edge arrows on the phone layout versus two on desktop. The two landmark pulls left 20 awake enemies at the altar. After forcing the four marked deaths and returning to the fork, each layout showed one altar cue. Position changes bypassed walking and input.

**Frame intervals in Chrome 159 on Windows, WebGL development build.** One sample of 360 consecutive requestAnimationFrame intervals per cell, about 2.18 seconds each. Values are median / p95 in milliseconds. Desktop was 1280×720 at DPR 1. Phone was Chrome landscape emulation at 568×264, DPR 2, touch enabled, same host and no CPU throttling.

| Seed 3 warrior fixture | Active | Desktop | Emulated phone |
|---|---:|---:|---:|
| First campaign wave | 13 | 6.1 / 6.1 | 6.1 / 6.2 |
| Courtyard pull | 10 | 6.1 / 6.2 | 6.1 / 6.1 |
| All seven packs | 70 | 6.1 / 6.1 | 6.1 / 6.1 |
| 68 originals + boss + four summons | 73 | 6.1 / 6.1 | 6.1 / 6.1 |

For reproduction, use a disposable development session, set the run seed at scene creation and keep the hero invulnerable without attacking. Sample the wave at entry and the first pack at its centre after at least three seconds. Then move to the junction, force all groups active and clear sleeping flags. Allow 15 simulated seconds for convergence. For the final sample set the two marks to zero life, move to the altar, activate after unlock and wait for summons (nine seconds from setup). Count awake mobs each frame. No interval exceeded 16.7 ms. Refresh cadence dominated these short, warmed samples. They cannot establish GPU headroom, sustained thermal performance, attack effect costs or a physical phone frame budget.

**Uncoached players and physical phones: zero samples.** Before adoption, give new players the map without explaining the marks or the 75% threshold. Record the first objective they pursue, missed targets, locked altar returns, recovery from converging packs, interaction attempts and final kill count. Ask why they stopped clearing after the run. Repeat the stress cases on a physical phone and capture sustained frame intervals. Whether players understand the arrows and choose the trade-off remains open.

## Reproduction and scope

Run from the repository root against game revision `091eb1b` with the comparison tools in this change.

```sh
npx vitest run --config tools/sim/vitest.config.ts tools/sim/temple.sim.ts
```

The [simulation](../../tools/sim/temple.sim.ts) writes one record per attempt to local `docs/simulations/temple.json`. Set `TEMPLE_SEEDS=3` for a smoke test. The default 60 consecutive seeds (1–60) give 720 attempts across four routes and three classes. This covers each mark count with at least ten distinct seeds and resolves one failure per class and route to 1.7 percentage points. It is a descriptive comparison with shared seeds. Even 0/60 failures is compatible with an underlying failure rate near 5% under independent sampling (rule of three).

- Start each attempt at hero and map level 1 with the default class weapon, zero XP, empty equipment and no passives or supports. Keep normal in-run progression. Rooms planned 60–99 originals (mean 81.23) including 3–6 elites (mean 4.65). The hunt always had 70 including four elites. The boss and summons are additional. Equal seeds do not equalize composition, spawn order or subsequent RNG. The full-clear gap includes population and encounter changes.
- Reuse the [campaign input policy](../../tools/sim/mapPolicy.ts) with mobility, close mode for warriors and no optional orbit or adaptive mode. Rooms target the nearest enemy and follow doors. Hunts target the nearest living mark first, using core terrain detours. Rush then heads to the altar. Cap and full target the nearest remaining original until six shards or all 70 respectively. All routes interact immediately when eligible and fight nearby active enemies during summoning and the boss phase. Full means all originals killed, with no requirement to visit every tile.
- Run core at 60 Hz. Count a step as combat on an action, hit or damage tick and for the following 59 steps, including concurrent movement. Otherwise count displacement as travel and stationary time as idle. This proxy includes dodges in combat and can classify slow firing gaps as travel or idle. The campaign clock omits the lethal step on death. A hunt still active at 600 s is censored without settlement.
- XP sums kill XP and the completion bonus. Use [core reward planning](../../src/core/run/rewards.ts) for shards and chest tiers. Room shards come from cleared rooms. Hunt shards are capped at six and accrue in eighths of the original roster, rounded down. Exclude item salvage. The raw tier field records extra items on victory and −1 otherwise.
