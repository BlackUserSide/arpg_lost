# Dark Priest campaign comparison

All 84 paired scenarios ended in victory with both pools. The largest shift was on map 33 for warriors (+14.2 s despite lower incoming DPS). Warriors took longer to reach and kill priests than the ranged classes. Check melee exposure in player tests. All medians including the boss remain below the 180–300 s target with these well-equipped bots.

| Map | Class | Priest kill (s) | Incoming DPS before → after | Run (s) before → after |
|---|---|---:|---:|---:|
| 30 | warrior | 7.1 | 19.7 → 17.1 | 127.1 → 132.7 |
| 30 | ranger | 2.8 | 0.9 → 2.1 | 93.2 → 92.4 |
| 30 | mage | 3.7 | 2.3 → 2.2 | 102.6 → 107.6 |
| 32 | warrior | 7.3 | 23.9 → 22.7 | 134.4 → 135.3 |
| 32 | ranger | 2.8 | 1.7 → 2.0 | 97.0 → 93.7 |
| 32 | mage | 4.3 | 3.4 → 3.1 | 111.1 → 110.0 |
| 33 | warrior | 8.7 | 24.6 → 22.4 | 128.4 → 142.6 |
| 33 | ranger | 3.4 | 1.5 → 1.8 | 99.0 → 102.4 |
| 33 | mage | 4.4 | 3.0 → 4.4 | 112.6 → 113.9 |
| 38 | warrior | 8.0 | 33.9 → 30.8 | 145.0 → 150.7 |
| 38 | ranger | 3.8 | 1.6 → 2.3 | 125.0 → 116.6 |
| 38 | mage | 5.4 | 6.1 → 5.5 | 137.0 → 142.9 |

Use the [Bone Berserker protocol](bone-berserker.md) with the test filter `-t 'compares Dark'`. Seven seeds per class and map give 55–58 ordinary priest deaths per cell, enough for a directional comparison only. Median kill time includes time from first observation to death, including other fights. Incoming DPS is total mitigated hit and damage-over-time loss divided by elapsed seconds, reported as the median across runs. The control removes only the priest pool entry. This changes weighted draws, so the comparison includes wave composition and cannot isolate healing alone.
