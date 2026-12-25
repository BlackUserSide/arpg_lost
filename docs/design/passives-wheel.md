# Passive Wheel: Specific Layout

**Status:** approved (2026-10-22). Key nodes №5–6 selected (Bloodsucker, Glass Cannon) — need to add them to the wheel with numbers. → Added (numbers PROPOSAL).
**Stage:** M3 (version 0.3)
**Base:** `passives.md` (rules and approved key nodes). Here only specific nodes, numbers, and connections.

## Summary
- **Wheel: 63 nodes** (48 minor, 9 notable, 6 key) + 3 starting points (free, no bonus).
- **Cost:** minor = 1, notable = 2, key = 3. **Total wheel cost: 84 points.** 39 points at level 40 ≈ **46% of cost**, ~30 out of 63 nodes.
- **What gives 39 points:** entire class zone (13) + both adjacent hybrid zones (7 each) + 1–2 key nodes with part of the inner ring. Examples below.
- **First key node** reachable at 7–10 points, i.e. at levels 8–11 (free reset still active until level 10).
- **Specializations:** 6 branches of 7 nodes each, each node costs 1 specialization point. 5 points → entry (level 6), key (level 14), then 3 of the remaining 5 nodes.
- **Minor nodes use only core stats** (`src/core/stats/types.ts`), so the wheel (without key nodes) can be implemented without new mechanics.

## Strength Benchmark (what to compare against)
Item affixes (`src/data/items.ts`), tier T1 → T5:

| Affix | T1 | T5 |
|---|---|---|
| % damage to attack / spell | 10–15% | 45–55% |
| % life | 4–6% | 16–18% |
| % ES / % armor | 10–15% | 39–46% |
| element resistance | 6–11% | 30–36% |
| % crit chance | 10–19% | 50–60% |
| + crit multiplier | +0.10 | +0.30–0.35 |
| attack / cast speed | 5–7% | 17–20% |
| movement speed | 5–8% | 21–25% |

**Minor node ≈ half of a T1 affix.** The entire wheel (39 points) provides roughly the same damage as 2 T5 affixes (see "Number Verification").

## Standard values of minor nodes
| Stat | Value | Core stat |
|---|---|---|
| damage per tag (melee, projectiles, spells, area, attacks, physical, fire, cold, lightning) | +8% | `damage` increased + tag |
| damage without tag | +5% | `damage` increased |
| life | +4% | `life` increased |
| ES | +8% | `energyShield` increased |
| armor | +10% | `armour` increased |
| resistance to all elements | +5% | 3 × `*Resistance` flat |
| crit chance | +12% | `critChance` increased |
| crit multiplier | +0.08 | `critMultiplier` flat |
| attack / cast speed | +4% | `attackSpeed` / `castSpeed` increased |
| movement speed | +3% | `movementSpeed` increased |
| cooldown recovery | +4% | `cooldownRecovery` increased |
| resource (luster / energy / mana) | +10 | `resource` flat |
| life regeneration | +0.6/s | `lifeRegen` flat |
| resource regeneration | +1/s | `resourceRegen` flat |

## Wheel schema

Angles: Warrior 90° (top), Ranger 330° (bottom right), Mage 210° (bottom left). Hybrid zones between them: Warrior+Ranger 30°, Ranger+Mage 270°, Mage+Warrior 150°. Specializations grow **outward** from the start, the center is the inner ring with key nodes.

```
                       Berserker          Guardian
                           \             /
                          ( START WARRIOR )
                     _____/      |      \_____
                    /          spoke          \
         MAGE+WARRIOR (mw)       w_a1..a3       WARRIOR+RANGER (wr)
               \                 |                 /
                \             [i_w]               /
                 [i_mw]--------------------[i_wr]
            {Blood for  /                \  {Steady Hand}
               mana}      /     CENTER        \
                     [i_m]                    [i_r]--{Swift Feet}
                          \                  /
                           [i_rm]-----------
                         {Crystal Shell}
                /                 |                   \
       ( START MAGE ) ------ RANGER+MAGE (rm) ------ ( START RANGER )
          /       \                                        /       \
    Pyromancer   Cryomancer                              Sniper     Trapper

[ ] node of inner ring     { } key node (dead end, cannot pass through it)
```

The inner ring has 6 positions, 4 occupied by keystones. The positions near `i_w` and `i_m` are **available for the 5th and 6th keystones** (`passives.md` allows another 1–2 later).
→ Occupied (2026-10-22): **Bloodsucker** next to `i_w`, **Glass Cannon** next to `i_m`. The scheme above shows the old layout with 4 key nodes.

### Class zone shape (same for all three; X = w / r / m)
```
special A     special B            (named)
                         \       /
to hybrid <- X_b2 - X_b1 - [START X] - X_c1 - X_c2 -> to hybrid
                               |           |
                             X_a1        X_d1
                               |           |
                X_n1 - X_a4 - X_a2       X_n2
                               |
                             X_a3
                               |
i_X  (inner ring, toward center)
```
`b`-hand goes counterclockwise, `c`-hand goes clockwise:
- Warrior: `w_b2` → zone Mage+Warrior, `w_c2` → zone Warrior+Ranger.
- Ranger: `r_b2` → zone Warrior+Ranger, `r_c2` → zone Ranger+Mage.
- Mage: `m_b2` → zone Ranger+Mage, `m_c2` → zone Mage+Warrior.

### Hybrid zone shape (H between classes X and Y)
```
X_b2 -> H_1 - H_2 - H_3 <- Y_c2      (outer ring)
                |
H_4 - H_5 - H_n        (H_n — notable node)
                |
i_H                    (inner ring)
```
- `mw`: `w_b2` → `mw_1`, `m_c2` → `mw_3`.
- `wr`: `r_b2` → `wr_1`, `w_c2` → `wr_3`.
- `rm`: `m_b2` → `rm_1`, `r_c2` → `rm_3`.

### Inner ring
`i_w — i_wr — i_r — i_rm — i_m — i_mw — i_w` (in a circle). Key nodes are dead ends: `k_blood` from `i_mw`, `k_precise` from `i_wr`, `k_swift` from `i_r`, `k_crystal` from `i_rm`, `k_leech` from `i_w`, `k_glass` from `i_m`.

- Foreign starting node is impassable (no path can be laid through it).

## Wheel nodes

### Warrior zone (11 nodes, 13 points)
| id | Name | Type | Cost | Effect | Links |
|---|---|---|---|---|---|
| w_a1 | Keen Blade | small | 1 | +8% melee damage | start, w_a2 |
| w_a2 | Sturdy Frame | small | 1 | +4% life | w_a1, w_a3, w_a4 |
| w_a3 | Heavy Blow | small | 1 | +8% physical damage | w_a2, i_w |
| w_a4 | Battle Tempo | small | 1 | +4% attack speed | w_a2, w_n1 |
| w_n1 | **Blade Master** | significant | 2 | +16% melee damage, +6% attack speed | w_a4 |
| w_b1 | Steel Plates | small | 1 | +10% armor | start, w_b2 |
| w_b2 | Endurance | small | 1 | +4% life | w_b1, mw_1 |
| w_c1 | Second Wind | small | 1 | +0.6 life regen per second | start, w_c2, w_d1 |
| w_c2 | Combat Training | small | 1 | +8% attack damage | w_c1, wr_3 |
| w_d1 | Chainmail | small | 1 | +10% armor | w_c1, w_n2 |
| w_n2 | **Iron Skin** | significant | 2 | +20% armor, +6% life, +1 life regen per second | w_d1 |

### Ranger Zone (11 nodes, 13 points)
| id | Name | Type | Cost | Effect | Links |
|---|---|---|---|---|---|
| r_a1 | Taut String | small | 1 | +8% projectile damage | start, r_a2 |
| r_a2 | Watchful Eye | small | 1 | +12% crit chance | r_a1, r_a3, r_a4 |
| r_a3 | Quick Hands | small | 1 | +4% attack speed | r_a2, i_r |
| r_a4 | Weak Spot | small | 1 | +0.08 crit multiplier | r_a2, r_n1 |
| r_n1 | **Deadeye** | significant | 2 | +25% crit chance, +0.15 crit multiplier, +10% projectile damage | r_a4 |
| r_b1 | Light Feet | small | 1 | +3% movement speed | start, r_b2 |
| r_b2 | True Aim | small | 1 | +8% projectile damage | r_b1, wr_1 |
| r_c1 | Hardiness | small | 1 | +4% life | start, r_c2, r_d1 |
| r_c2 | Wanderer | small | 1 | +5% resistance to all elements | r_c1, rm_3 |
| r_d1 | Tracker | small | 1 | +3% movement speed | r_c1, r_n2 |
| r_n2 | **Trapper's Instinct** | significant | 2 | +6% movement speed, +6% life, +0.8 life regen per second | r_d1 |

### Mage Zone (11 nodes, 13 points)
| id | Name | Type | Cost | Effect | Links |
|---|---|---|---|---|---|
| m_a1 | Spark | small | 1 | +8% damage of spells | start, m_a2 |
| m_a2 | Shimmering Shield | small | 1 | +8% ES | m_a1, m_a3, m_a4 |
| m_a3 | Swift Words | small | 1 | +4% cast speed | m_a2, i_m |
| m_a4 | Sweeping Gesture | small | 1 | +8% area damage | m_a2, m_n1 |
| m_n1 | **Archmage** | notable | 2 | +16% damage of spells, +6% cast speed | m_a4 |
| m_b1 | Winter's Breath | small | 1 | +8% cold damage | start, m_b2 |
| m_b2 | Smoulder | small | 1 | +8% fire damage | m_b1, rm_1 |
| m_c1 | Deep Well | small | 1 | +10 mana | start, m_c2, m_d1 |
| m_c2 | Discharge | small | 1 | +8% lightning damage | m_c1, mw_3 |
| m_d1 | Clear Mind | small | 1 | +1 mana regen/sec | m_c1, m_n2 |
| m_n2 | **Still Waters** | notable | 2 | +16% ES, +2 ES regen/sec, +1.5 mana regen/sec | m_d1 |

### Hybrid Mage+Warrior (6 nodes, 7 points)
| id | Name | Type | Cost | Effect | Links |
|---|---|---|---|---|---|
| mw_1 | Wide Swing | small | 1 | +8% area damage | w_b2, mw_2 |
| mw_2 | Steadfast | small | 1 | +4% life | mw_1, mw_3, mw_4 |
| mw_3 | Flaming Weapon | small | 1 | +8% fire damage | mw_2, m_c2 |
| mw_4 | Runic Armour | small | 1 | +8% ES | mw_2, i_mw, mw_5 |
| mw_5 | Elemental Ward | small | 1 | +5% resistance to all elements | mw_4, mw_n |
| mw_n | **Battlemage** | notable | 2 | +6% life, +12% ES, +12% area damage | mw_5 |

### Hybrid Warrior+Ranger (6 nodes, 7 points)
| id | Name | Type | Cost | Effect | Links |
|---|---|---|---|---|---|
| wr_1 | Trapper's Arms | small | 1 | +8% attack damage | r_b2, wr_2 |
| wr_2 | Cold Calculation | small | 1 | +12% crit chance | wr_1, wr_3, wr_4 |
| wr_3 | Rhythm | small | 1 | +4% attack speed | wr_2, w_c2 |
| wr_4 | Deep Wound | small | 1 | +0.08 crit multiplier | wr_2, i_wr, wr_5 |
| wr_5 | Agility | small | 1 | +3% movement speed | wr_4, wr_n |
| wr_n | **Thrill of Battle** | significant | 2 | +20% critical chance, +10% attack damage, +3% movement speed | wr_5 |

### Hybrid Ranger+Mage (6 keystones, 7 points)
| id | Name | Type | Cost | Effect | Links |
|---|---|---|---|---|---|
| rm_1 | Fluid Motion | small | 1 | +4% cast speed | m_b2, rm_2 |
| rm_2 | Tailwind | small | 1 | +3% movement speed | rm_1, rm_3, rm_4 |
| rm_3 | Flying Shot | small | 1 | +8% projectile damage | rm_2, r_c2 |
| rm_4 | Thin Barrier | small | 1 | +8% ES | rm_2, i_rm, rm_5 |
| rm_5 | Static | small | 1 | +8% lightning damage | rm_4, rm_n |
| rm_n | **Stormcaller** | significant | 2 | +12% projectile damage, +12% lightning damage, +5% movement speed | rm_5 |

### Inner Ring (6 small keystones)
| id | Name | Effect | Links |
|---|---|---|---|
| i_w | Warrior's Heart | +5% damage | w_a3, i_wr, i_mw, k_leech |
| i_wr | Hardened | +4% life | wr_4, i_w, i_r, k_precise |
| i_r | Trapper's Heart | +5% damage | r_a3, i_wr, i_rm, k_swift |
| i_rm | Flow | +4% cooldown reduction | rm_4, i_r, i_m, k_crystal |
| i_m | Mage's Heart | +5% damage | m_a3, i_rm, i_mw, k_glass |
| i_mw | Vitality | +4% life | mw_4, i_m, i_w, k_blood |

### Keystone Nodes (6 × 3 points)
All six are located at the center on a radius of 75 (inner ring at 150), each at the same angle as its inner ring node (every 60°).

| id | Name | Nearby | Effect | Penalty | Core Mechanic |
|---|---|---|---|---|---|
| k_blood | **Blood Magic** | i_mw | Skills cost **life instead of mana, 1 life for 1 mana** | max mana = 0; mana, mana regeneration, and mana potions do nothing | **NEW:** skill cost in life |
| k_precise | **Precise Hand** | i_wr | **all hits are critical** (critical chance = 100%) | **fixed critical multiplier ×1.3**, critical bonus multipliers do not apply | **NEW:** flag "always critical + fixed multiplier" |
| k_crystal | **Crystal Shell** | i_rm | **base life (class + level) becomes flat ES** (added to ES before % bonuses); life regeneration is added to ES regeneration | maximum life = 1; life from gear and % life are lost | **NEW:** pool transformation |
| k_swift | **Swift Feet** | i_r | while moving: **+30% more damage (more)** | if standing ≥ 0.5 s: **−30% less damage (more)** | **NEW:** condition "moved in last 0.5 s" |
| k_leech | **Bloodsucker** | i_w | **5%** of damage from all hits (attacks, projectiles, traps, explosions) instantly restores life; no more than **20% max life per second** (PROPOSAL) | **no life regeneration** (−100% more); potions heal health **×0.5** (PROPOSAL; applies when potions appear, 0.4) | **NEW:** vampirism with per-second limit. With Crystal Armor, restores ES |
| k_glass | **Glass Cannon** | i_m | **+40% more damage (more)** (PROPOSAL) | **+40% more received damage (more)** (PROPOSAL), after armor and resistances, before ES/life distribution | new stat "received damage" |

Explanation and calculations:

**Blood Magic.** Comparison for a Warrior at level 40, spamming a hammer attack (6 mana × ~2.1 hits/s ≈ 13 resource/s):

| | Pool | Regen/s | Net/s | Time to zero |
|---|---|---|---|---|
| normal (mana) | ~120 mana | ~8 | −5 | ~24 s |
| Blood Magic (life) | ~690 life | ~8 | −5 | ~140 s + potions |

Plus: nearly unlimited skill usage for Warriors. Risk: walking half-dead. Mages barely fit (low life, fire bullet ≈ 15 resource/s).
> The synergy with **Madness** (Berserker) is deliberate. Spending life increases damage. Watch the balance.

**Precise Hand.** A multiplier ×1.3 per strike compared to crit investments (base 6% chance, ×1.5):

| Crit investment | Chance | Multiplier | Average damage multiplier | Precise Hand is better by |
|---|---|---|---|---|
| none | 6.0% | ×1.50 | ×1.03 | **+26%** |
| only tree (ranger) | 10.1% | ×1.81 | ×1.08 | **+20%** |
| tree + average crit affixes | 14.9% | ×2.03 | ×1.15 | **+13%** |
| tree + maximum crit affixes | 21.8% | ×2.45 | ×1.32 | −1% |
| maximum + Sniper | 23.3% | ×2.75 | ×1.41 | −8% |

The formula is `1 + chance × (multiplier − 1)`. This keystone benefits builds that do **not** invest in critical strikes. Dedicated critical strike builds skip it. Keep ×1.3 as intended.

**Crystal Armor.** Mage level 40, base life 80 + 39×4 = 236:

| Variant | Life | ES | Total |
|---|---|---|---|
| standard hybrid (+150 life and +150 ES from gear, +14% life, +112% ES) | ~440 | ~400 | ~840 |
| Crystal Armor, same gear | 1 | (40+236+150)×2.12 ≈ 900 | ~900 (+7%) |
| Crystal Armor, gear converted to ES (+300 ES) | 1 | (40+236+300)×2.12 ≈ 1220 | ~1220 (+45%) |

The key node rewards those who fully shift to ES. It only boosts the **base life**, not the total: otherwise, the ES percentage would multiply both life and gear, and the pool would double.
- **Decision (2026-10-22):** With Crystal Armor, **health regeneration restores ES instead of life**.
- **Decision (2026-10-22):** **Blood Magic and Crystal Armor are incompatible** (cannot pay for a skill with 1 life). Taking one blocks the other.

**Fast Feet.** Movement is counted if the hero moved during the last 0.5 seconds (a slide and teleport also count). The core already allows movement during attacks and casts, so this bonus is real for all classes. Expected gain in movement time share:

| Movement time share | Average multiplier |
|---|---|
| 50% | ×1.00 |
| 70% | ×1.12 |
| 90% (archer's dodge) | ×1.24 |

## Number verification (39 points at level 40)

**Wheel cost:** 48 small × 1 + 9 major × 2 + 6 keystone × 3 = **84 points**. 39 points ≈ 46%. (With 4 keystones it was 78, 39 points = half.)

**Cheapest path (points from start):**

| Target | Warrior | Ranger | Mage |
|---|---|---|---|
| Blood Magic | **8** | 10 | **8** |
| Precise Hand | **8** | **8** | 10 |
| Crystal Shell | 10 | **8** | **8** |
| Swift Feet | 9 | **7** | 9 |
| Bloodsucker | **7** | 9 | 9 |
| Glass Cannon | 9 | 9 | **7** |
| Own major (defensive / offensive) | 4 / 5 | 4 / 5 | 4 / 5 |
| Hybrid major (adjacent) | 8 | 8 | 8 |
| Major of another class | 10–15 | 10–15 | 10–15 |

Each class has two "close" keystones (8 points) and two distant ones (9–10). The farthest is to major of another class (up to 15), so true hybrid is very expensive.

**Example builds at 39 points (verified by script, all paths connected):**

| Build | What taken | Keystones | Base skill damage (increased) | Other |
|---|---|---|---|---|
| Warrior, Blood + Precise Hand | Full warrior zone, both warrior hybrids, i_w/i_wr/i_mw/i_r/i_m/i_rm, 2 keystones | 31 | +93% (bludgeon strike) | +32% life, +40% armor, +14% attack speed |
| Ranger, Precise Hand + Fast Feet | Ranger zone, both ranger hybrids, part of ring, 2 keystones | 29 (37 points) | +74% (arrow shot) | +69% crit chance, +26% movement speed |
| Mage, Crystal Armor | mage zone, both mage hybrids, ring part, 1 keystone | 28 (34 points) | +98% (fire ball) | +52% ES, +14% spell cast speed, +2.5 mana/s |

**Total damage multiplier from tree** (damage × speed × crit, without items):

| Class | Without keystones | With keystones |
|---|---|---|
| Warrior | ×2.28 | ×2.86 (Precise Hand) |
| Ranger | ×2.03 | ×2.44 (Precise Hand); on run ×3.17, standing ×1.71 (Swift Legs) |
| Mage | ×2.32 | ×2.32 (Crystal Armor — defensive) |

Ranger without keystones lags by ~11%, which is compensated by distance. For comparison, items with three affixes T5 "% damage" provide +150%; the tree does not surpass items and stands by them.

> Risk for format 3–5 minutes: the data still lacks **mob life growth with map level** (only experience growth is present). The tree up to level 40 provides ×2–3 damage, items still provide the same. Until mobs grow, late runs will become extremely short. Required life/damage curve of mobs by map level: recorded in `roadmap.md` (0.4, P1).

## Specializations

### Rules
- Two branches grow externally from the start class. After choosing the first branch, the player closes the other (`passives.md`).
- **Each node in a branch costs 1 specialization point.** Branch: 7 nodes, player has 5 points.
- Branch structure:
```
[START] - Entry (level 6) - KEYSSTONE (level 14) -+- A1 - A2
                                                   +- B1 - B2
                                                   +- C1
```
- After entry and keystone, 3 points remain for 5 nodes: possible sets {A1,A2,B1}, {A1,A2,C1}, {B1,B2,A1}, {B1,B2,C1}, {A1,B1,C1}. Choice is noticeable.
- Specialization node is stronger than a small wheel node (≈ 2–3 small ones) because only 5 points are available.
- Total: 6 branches × 7 = **42 specialization nodes**.

- **Decision (2026-10-22):** At level 6, the entry node with theme is taken, and **the keystone is at level 14**. "Splitting" works due to freezing of the entry node of the Cryomancer.
- **Solution (2026-10-22):** keystones for specializations **without penalty**: risk is already built into the mechanics (Frenzy — low life, Long Range — need to maintain distance).

### Berserker (Warrior)
| id | Name | Type | Effect | Mechanics |
|---|---|---|---|---|
| bz_entry | Bloodlust | entry | +15% melee damage, +5% attack speed | stats |
| bz_key | **Frenzy** | keystone | +0.6% more damage for each 1% life lost, max +45% (at ≤ 25% life) | **NEW:** modifier based on % life |
| bz_a1 | Thick Hide | A1 | +10% life, +1 life regen/sec | stats |
| bz_a2 | Relentless | A2 | while life < 50%: +15% attack speed, +10% movement speed | condition "low life" (same as in Frenzy) |
| bz_b1 | Carnage | B1 | +0.25 multiplier to melee crit chance | stats |
| bz_b2 | Blood Cry | B2 | Battle cry lasts 9 s instead of 6 and grants +20% attack speed | **NEW:** passive alters skill parameters |
| bz_c1 | Hardened | C1 | +10% resistance to all elements | stats |

Madness grants a bonus at 50% life of +30% and at 25% life of +45%.

### Guardian (Warrior)
| id | Name | Type | Effect | Mechanics |
|---|---|---|---|---|
| gd_entry | Iron Wall | entry | +25% armor, +5% life | stats |
| gd_key | **Stun Gauge** | keystone | Each hit fills the enemy's stun scale by **10% + (damage / enemy max life) × 100%**; full scale → stun for **1.0 s**, scale resets. Boss: filling ×0.5, stun duration 0.4 s | **NEW:** stun scale |
| gd_a1 | Heavy Hand | A1 | +30% scale fill, +30% stun duration (rush from 1.2 → 1.56 s) | **NEW stats:** scale fill, stun duration |
| gd_a2 | Counterattack | A2 | Counter a melee hit with a basic attack (100%), limited to 1 attack per 1 s | **NEW** trigger on hit |
| gd_b1 | Bastion | B1 | +20% armor, +8% resistance to all elements | stats |
| gd_b2 | Kick Them While Down | B2 | Unconscious enemies take +25% more damage from you (more) | **NEW:** damage based on target state |
| gd_c1 | Shield at the Ready | C1 | Shield rush: cooldown 4 → 3 s | skill parameter |

Common mobs die in 1–2 hits, so the health scale is important for elites (×3 life) and bosses. Elite: ~3–4 hits to knock out; boss: depends on its health (not yet set).

### Sniper (Ranger)
| id | Name | Type | Effect | Mechanics |
|---|---|---|---|---|
| sn_entry | Hawk Eye | entry | +25% chance to crit, +10% damage from projectiles | stats |
| sn_key | **Far Shot** | key | Projectiles deal more damage (more) based on distance traveled: **0% at 150 units, linearly increasing to +50% at 450+ units** | **NEW:** damage based on distance |
| sn_a1 | Piercing Bolt | A1 | Projectiles pierce +1 target | skill parameter (pierce) |
| sn_a2 | Lethal Precision | A2 | +0.3 crit multiplier for projectiles | stats |
| sn_b1 | Composure | B1 | +15% damage from projectiles, +5% attack speed | stats |
| sn_b2 | Long Range | B2 | +25% range and +20% projectile speed | skill parameters |
| sn_c1 | Fall Back | C1 | +6% movement speed, +6% life | stats |

Long-range shot: formula `more = clamp((d − 150) / 300, 0, 1) × 0.5`. Bow mob stays at 280 units → +22%. Bolt range 620, wail range 520.
> Verify on playtest: mobs run toward player, typical hit distance is unknown. Check thresholds 150 / 450 via playtest telemetry.

### Traiper (Ranger)
| id | Name | Type | Effect | Mechanics |
|---|---|---|---|---|
| tr_entry | Sapper | entry | +20% damage in area, +10% cooldown recovery | stats |
| tr_key | **Minefield** | keystone | trap has **3 charges** (each recharges every 5 s cooldown), **up to 3 traps active at once**; trap explosion after 0.15 s detonates other your traps within 250 radius | **NEW:** skill charges, active limit, chain detonation |
| tr_a1 | Quick Arming | A1 | construction time reduced from 0.5 to 0.25 s, area of effect increased by +25% | skill parameters |
| tr_a2 | Shrapnel | A2 | explosion radius of trap increased by +25% (110 → 137) | skill parameter |
| tr_b1 | Incendiary Mix | B1 | +20% fire damage | stats |
| tr_b2 | Lure | B2 | detonated trap slows enemies in radius 150 by 30% | **NEW:** trap aura |
| tr_c1 | Light Step | C1 | +6% movement speed; roll cooldown reduced from 3 to 2.5 s | stats + skill parameter |

Important: currently trap cooldown is 5 s, and it lasts 8 s, so even without active limit there are at most 2 traps active at once. Without charges "up to 3 traps" does nothing, so charges are mandatory (**accepted 2026-10-22**). Average damage per minute does not increase (same cooldown per charge); only the burst increases (3 traps together ×3).

### Pyromancer (Mage)
| id | Name | Type | Effect | Mechanics |
|---|---|---|---|---|
| py_entry | Smoulder | entry | fire hits have **30% chance to ignite**: ignition deals 50% of hit damage in fire over 3 s; does not stack, only the strongest effect applies | **NEW status:** ignition (damage over time) |
| py_key | **Pyre** | keystone | enemy that dies from ignition (or from hit that ignited them) explodes: radius 100, fire damage equal to **30% of its max life**, guarantees ignition of affected units | **NEW:** explosion on death |
| py_a1 | Kindling | A1 | chance of burning +20% (30 → 50%), +30% damage of burning | **NEW stats:** chance and damage of burning |
| py_a2 | Inferno | A2 | radius of fireball explosion and fire bursts +20% (80 → 96) | skill parameter |
| py_b1 | Heart of Flame | B1 | +20% fire damage, +6% cast speed | stats |
| py_b2 | Ashes to Ashes | B2 | enemies on fire receive +15% more damage (more) | damage by target status (like Guardian) |
| py_c1 | Fireskin | C1 | +20% fire resistance, +12% ES | stats |

Chains: explosion = 30% of enemy's life, i.e. less than neighbor's life of the same type. The chain itself is not infinite: neighbors die from explosion only together with burning and player attacks. Elite (×3 life) explodes at ~90% of normal mob's life.

### Cryomancer (Mage)
| id | Name | Type | Effect | Mechanics |
|---|---|---|---|---|
| cr_entry | Icy Grip | entry | Frost Grip **freezes already slowed enemies for 1.0 s** (boss: 0.3 s); slowed duration increases by +40% (2.5 → 3.5 s) | **NEW status:** freeze |
| cr_key | **Shatter** | keystone | Frozen enemies take **+25% more damage (more)**. On death, they shatter and deal **20% of their maximum life** as cold damage within radius 90. Shards cannot freeze. | Conditional damage and explosion on death |
| cr_a1 | Permafrost | A1 | duration of freeze +50% (1.0 → 1.5 s) | **NEW stat:** freeze duration |
| cr_a2 | Cold Blood | A2 | basic attack slows enemy by 20% for 2 s (then first new freeze applies) | skill parameter (add status) |
| cr_b1 | Cold Heart | B1 | +20% cold damage, +10% ES | stats |
| cr_b2 | Blizzard | B2 | Frost Grip: radius 150 → 180, cooldown 3 → 2.5 s | skill parameters |
| cr_c1 | Frost | C1 | +15 mana, +1 mana regen/sec | stats |

**Found issue:** The delay of a new ability lasts 2.5 seconds, while its cooldown is 3 seconds. The second new ability appears after the delay has expired, and the combo "two new abilities in a row" without bonuses does not work. Therefore, the input node extends the delay to 3.5 seconds (**approved 2026-10-22**).

## Reset (approved 2026-10-22)
Crafting currency is still not available; the only currency currently is **shards** from disassembling (common 1, magical 3, rare 8, unique 25). A chest gives 2–4 items, on average ~2.7 shards per item → **~8 shards per run**, if disassembling everything.

| Action | Cost | Level 20 | Level 40 |
|---|---|---|---|
| up to level 10 (anything) | free | — | — |
| remove one node (rest remains connected) | 1 + level / 10 (down) shards | 3 (~0.4 runs) | 5 (~0.6 runs) |
| remove entire wheel | level × 1 shard | 20 (~2.5 runs) | 40 (~5 runs) |
| change specialization | level × 1.5 shards | 30 (~4 runs) | 60 (~7.5 runs) |

- **Solution:** There is no separate reset currency; we pay **shards** according to the prices in the table. We will check when crafting economy appears (0.3).

## New core mechanics (plan for core-engineer)

**Works on existing stats (only data):** all 61 wheel nodes, except 4 keystones; specialization nodes marked with "stats".

**Required in core:**

| # | Mechanic | Where needed | Complexity |
|---|---|---|---|
| 1 | Passive system: graph, connectivity check, points, reset, specialization points, blocking second branch, incompatible keystones | entire tree | M |
| 2 | Skill cost in life, mana = 0 | Blood Magic | S |
| 3 | "Always crit" + fixed multiplier | Precise Hand | S |
| 4 | Convert base life to ES, life = 1, life regen → ES; potion behavior | Crystal Shell | S–M |
| 5 | Player state-based conditional modifiers: "moved within 0.5 s", "standing ≥ 0.5 s", "life < X%", more damage based on % of life lost | Swift Feet, Madness, Unstoppable | M |
| 6 | Damage based on target state (stunned / on fire / frozen → increased damage) | Guardian, Pyromancer, Cryomancer | S |
| 7 | Passives modify skill parameters (buff duration, cooldown, radius, penetration, range, projectile speed, trap suppression, additional status on hit) | 12 specialization nodes | M (same infrastructure required for skill modifiers and 3rd-level skills) |
| 8 | Enemy stun scale (filling, draining, boss coefficient) + stats for fill amount and stun duration | Guardian | M |
| 9 | Damage from projectile travel distance | Sniper | S |
| 10 | Skill charges, active trap limits, chain detonation | Trapper | M |
| 11 | Trap aura (slowing in area) | Trapper | S |
| 12 | "On fire" status (damage over time, strongest effect) + stats for fire chance and damage | Pyromancer (and skill modifier "on fire on hit" from brief) | M |
| 13 | Death explosion (percentage of enemy life, radius, status) | Burial Flame, Shatter (and elite "Explosive") | S–M |
| 14 | "Frozen" status + condition "target already slowed" + freeze duration | Cryomancer | S |
| 15 | Trigger "when hit in melee" with internal cooldown | Counterattack | S |

## Risks and combinations to monitor
- **Precise Hand + Blooded Zinica** (unique ring: "crits restore 2% life"): each hit heals 2%, with 5 bolts — up to 10% per shot. Recommend limiting Zinica's healing (once every 0.2 s) or removing Precise Hand from the trigger. Documented in `roadmap.md` (0.4, P2).
- **Precise Hand + Tini's Boots** (guaranteed crit after a run): the boots become worn. Acceptable, but the player should be given a hint.
- **Blood Magic + Madness**: intended combo; at 25% life +45% more. The risk of death from a single hit — that is the price.
- **Minefield + Madness Gloves** (3 whips charges, cooldown ×2): 3 charges × 3 whips = up to 9 whips. Rule required: limit of active whips is 3, and here (then the whip consumes the limit). Recorded in `roadmap.md` (0.4, P2).
- **Crystal Armor + Blood Magic**: incompatible (solution, see above).

## Open Questions
- [x] Specialization Keystone → at level 14 (variant A).
- [x] Penalties for specializations keystones → none.
- [x] Health potion with Crystal Armor → restores ES.
- [x] Currency drop → shards, prices from the table.
- [x] Keystones #5–6 (interview 2026-10-22): **Bloodsucker** — massive vampirism from all damage, but no life regeneration; healing potions restore half as much; **Glass Cannon** — +40% more damage, but +40% taken damage. Numbers — PROPOSAL, balance-analyst. Place on free positions next to `i_w` and `i_m`. → Added: `k_leech` next to `i_w`, `k_glass` next to `i_m`; numbers in the "Keystones" table (PROPOSAL: vampirism 5%, limit 20% max life/s, healing ×0.5).
- [x] Boss and control (interview 2026-10-22): the boss **does not freeze or stun** — instead, it receives strong slowing. Exceptions: full Guardian scale stuns the boss briefly; for "Shatter", Frostmantra's slowed boss is considered "frozen".
- [x] Number of notable nodes remains 9.
- [x] Sniper nodes for bullets (penetration, range, speed) work on basic shot (2026-10-22).
- [x] Changed skill parameters from various sources (passives, modifiers, 3rd level) **combine**: two +25% radius = +50% (2026-10-22).
- [x] "Berserker's Madness" counts **life + energy shield** as one pool: lost = 1 − (life + ES) / (max life + max ES). Works with Crystal Armor based on ES (2026-10-22).
- [x] A cooldown-reducing node taken during combat: cooldown already active remains unchanged; new value applies from next use (2026-10-22).
- [x] Vampire effect for the Bloodsucker: only from actually taken life, not from excess damage (2026-10-22).
- [x] Burning is calculated from **total damage dealt** (after crit, before enemy defense), then reduced by fire resistance (2026-10-22).
- [x] Death-related burning and explosion effects **do not grant vampirism** (Bloodsucker) (2026-10-22).
- [x] Death explosion = fixed % of victim's life: without hero's damage bonus, without crit; bonuses "more damage on burned/frozen" do not apply to explosions or burning ticks (2026-10-22).
- [x] Killing hits also apply their status effects: a new freezing hit that kills triggers "Shatter" (2026-10-22).
- [x] Equal strength burning refreshes duration; longer burning extends the same damage (2026-10-22).
- [x] Death explosion applies only burning (damage based on hero's burning) (2026-10-22).
- [x] Chance and damage of burning from items without a burning source provide nothing; skill tags do not affect burning from explosions (2026-10-22).
- [x] "Freeze" on boss = **50% slowdown** for 0.3 s × freeze duration bonuses, separately from normal slowdown (longer slowdown doesn't disappear, stronger effect takes precedence). While active — the boss is considered frozen ("Shatter", +25%), then only slowed down (2026-10-22).
- [x] Stun meter **decreases**: after 2 seconds without your hits on this enemy, it decreases by 25% per second until reaching zero (PROPOSAL, numbers in `data`, balance-analyst) (2026-10-22).
- [x] The stun meter is filled only by direct hero hits (specifically, counterattacks); burn ticks and explosions on death — no. (2026-10-22).
- [x] Fill is calculated from actually taken life (without excess damage), just like vampirism (2026-10-22).
- [x] The stun meter fills and drains during stun; excess over 100% is lost (2026-10-22).
- [x] Normal boss stun → 50% slowdown (PROPOSAL) for the duration of the stun; while active, the boss is considered stunned ("Kill the lying one" +25%), but not frozen (2026-10-22).
- [x] Counterattack: basic attack only against the attacker, instantly and free of cost, even during a rush or cast; the form of basic attack (arc / projectile) is not counted (2026-10-22).
- [x] "Minefield": beyond the 3-charge limit, the oldest mine disappears without explosion (with smoke); the limit is shared across all mine sources (2026-10-22).
- [x] Chain detonation triggers mines that are still being deployed; each explosion occurs once (2026-10-22).
- [x] Mines taken during combat do not instantly grant all 3 charges — existing charges remain, the rest are restored in sequence (2026-10-22).
- [x] "Ranged shot" calculates the distance traveled by the projectile from the launch point; applies to attack projectiles (basic bolt, Aether), not to mines or spells (2026-10-22).
- [ ] Slowdown from mine aura is counted as "slowed" for conditions (frost freeze of Cryomancer) — verify when cross-class skill modifiers appear.
