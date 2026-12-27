# Naga campaign comparison

The warrior won 21 of 21 control runs, 4 of 21 with the Naga and 15 of 21 with the Naga and a sidestep from the exact centre of a pool. Both ranged classes won every run. Test melee play around pillars and overlapping pools before tuning damage. The warrior's result depends strongly on movement.

Each triple below gives the control, the new pool with the standard bot, then the new pool with the sidestep. Kill times only have the two Naga cases. Times are in seconds. Wins are out of seven per case.

| Map | Class | Wins | Naga kill | Incoming DPS | Winning run including boss |
|---|---|---|---|---|---|
| 35 | Warrior | 7 / 1 / 4 | 14.7 / 10.5 | 27.9 / 45.4 / 31.6 | 137.4 / 173.6 / 152.3 |
| 35 | Ranger | 7 / 7 / 7 | 4.3 / 4.1 | 2.0 / 4.3 / 1.7 | 107.6 / 115.7 / 110.7 |
| 35 | Mage | 7 / 7 / 7 | 5.3 / 6.0 | 4.2 / 6.3 / 5.1 | 116.2 / 130.0 / 123.2 |
| 36 | Warrior | 7 / 1 / 5 | 15.0 / 9.4 | 30.0 / 48.3 / 31.3 | 144.8 / 177.4 / 152.8 |
| 36 | Ranger | 7 / 7 / 7 | 4.4 / 4.4 | 2.4 / 3.0 / 1.8 | 112.4 / 116.4 / 109.2 |
| 36 | Mage | 7 / 7 / 7 | 5.3 / 4.9 | 2.0 / 5.8 / 9.6 | 126.5 / 134.6 / 129.7 |
| 37 | Warrior | 7 / 2 / 6 | 15.1 / 8.7 | 33.4 / 68.0 / 33.4 | 142.0 / 186.0 / 146.3 |
| 37 | Ranger | 7 / 7 / 7 | 4.1 / 4.1 | 1.3 / 5.2 / 3.8 | 118.2 / 114.5 / 117.6 |
| 37 | Mage | 7 / 7 / 7 | 5.7 / 6.0 | 7.0 / 11.7 / 8.5 | 131.1 / 142.0 / 136.2 |

Use the [Bone Berserker protocol](bone-berserker.md) with filter `-t 'compares Naga'`. Run once with `$env:AUDIT_SIDESTEP='0'` and again with `'1'`. Each class uses level-matched equipment on seeds 104729 × 1 through 7. The control removes only the Naga from weighted draws, so the rest of the wave can change. The standard bot flees zones by moving away from their centre. At the exact centre this produces zero movement. The second policy chooses positive world X in that case for pulsing pools only.

Values use the middle sorted observation (upper middle for even counts). Incoming DPS sums mitigated hero hit and damage-over-time event amounts divided by elapsed time per run. Kill time spans first observation to death of ordinary Nagas, including time spent fighting others. Seven paired seeds match previous audits and yield 11–58 kills per cell, enough to flag a melee risk but too few to estimate player win rates. Failed runs contribute to DPS and completed kills only. All winning durations shown fall below the 180–300 s target except the standard warrior on map 37, where only two runs succeeded.
