# Bone Berserker campaign comparison

The new pool cleared 105 of 105 runs. The original pool cleared 104, with one warrior loss on map 37. All winning medians were below the 180–300 s design target in both groups, including the boss. These highly geared bots cannot establish difficulty for first-time players. On map 39 the warrior took 3.2 more damage per second while the ranger took 2.2 less. Check late-map melee exposure in playtests before changing damage.

## Paired results

Arrows compare the original pool with the approved pool. Kill time measures seconds from first observing a living ordinary Bone Berserker until death, including approach and any time fighting other targets. Incoming DPS sums hero hit and damage-over-time amounts after mitigation across the entire run and divides by elapsed seconds, including losses. It covers all enemies. Winning times include the boss. Each column reports the middle sorted observation (upper middle for even counts).

| Map | Class | Spawn to kill (s) | Incoming DPS | Win time (s) |
|---|---|---:|---:|---:|
| 25 | warrior | 3.9 | 14.6 → 15.8 | 126.0 → 123.6 |
| 25 | ranger | 3.0 | 0.7 → 1.1 | 93.3 → 92.1 |
| 25 | mage | 2.8 | 1.4 → 1.8 | 103.2 → 103.6 |
| 26 | warrior | 4.0 | 16.1 → 15.6 | 128.6 → 114.1 |
| 26 | ranger | 3.0 | 1.2 → 1.6 | 89.9 → 99.4 |
| 26 | mage | 3.8 | 3.8 → 2.2 | 107.4 → 103.8 |
| 29 | warrior | 4.0 | 19.9 → 19.3 | 134.0 → 126.8 |
| 29 | ranger | 2.5 | 0.7 → 1.5 | 99.6 → 105.6 |
| 29 | mage | 3.2 | 5.2 → 4.1 | 104.3 → 109.3 |
| 37 | warrior | 3.6 | 33.0 → 33.4 | 144.8 → 142.0 |
| 37 | ranger | 2.6 | 2.5 → 1.3 | 122.3 → 118.2 |
| 37 | mage | 4.8 | 4.8 → 7.0 | 135.9 → 131.1 |
| 39 | warrior | 3.1 | 33.4 → 36.6 | 147.5 → 139.6 |
| 39 | ranger | 3.2 | 4.0 → 1.8 | 137.5 → 126.6 |
| 39 | mage | 4.8 | 8.2 → 8.8 | 145.8 → 147.3 |

## Reproduction and limits

Run the following in PowerShell from the repository root.

```powershell
$env:AUDIT_CASE = 'rareMove'
$env:AUDIT_N = '7'
node_modules/.bin/vitest.cmd run --config tools/sim/vitest.config.ts tools/sim/classAudit.sim.ts -t 'compares Bone' --disable-console-intercept
```

The [class audit](../../tools/sim/classAudit.sim.ts) uses seeds 104729 × 1 through 7 for each class and map. This provides 55–58 ordinary kills per class per map for a directional check. Seven paired runs per cell are too few to estimate rare deaths. Each pair uses the same level-matched gear (best of 20 rare candidates per slot), supports, movement policy and starting seed. The warrior uses bz at close range, the ranger sn and mage py at distance. The bot uses mobility but has no dedicated response to the new warning. Removing the new entry for the control changes the weighted draws, so differences reflect the whole wave mix. No balance values were tuned from this sample.
