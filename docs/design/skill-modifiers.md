# Skill modifiers (support stones)

**Status:** draft
**Stage:** M3 (version 0.3)

## Goal
The second axis of builds alongside passives and items: the same skill behaves differently depending on two modifiers (more projectiles, wider area, burning, etc.). Modifiers are loot, so each run can provide a new idea for a build.

## Rules

### Slots and insertion (interview 2026-10-22)
- Each skill has **2 modifier slots**. Base attack slots do not exist (`classes.md`).
- Modifiers **drop as items** and are stored in the inventory.
- Modifiers **can be freely inserted and removed** without loss or cost. Players can experiment with builds.
- Modifiers **change only in the hub**. A run is a check of the assembled build; a modifier found in a run can be tried after returning.
- **Two identical modifiers cannot be inserted into the same skill** — only different ones.
- **Tag compatibility:** a modifier can only be inserted into a skill that has the required tags (e.g., "Extra Projectiles" — only in skills with the `projectile` tag). A modifier that provides nothing to a skill cannot be inserted.

### Cost
- Each modifier **increases the mana cost of the skill by +X%** (baseline +20–40%). Two strong modifiers require investment in mana.
> PROPOSAL (agent): the bonuses from two modifiers multiply (×1.3 × 1.4), not add; numbers are in data, selected by balance-analyst.

### Tiers
- A modifier has a **tier** (1–3), depending on the map level, as in affixes. Higher tier gives a stronger effect. Levels and experience in modifiers do not exist.

### Storage and removal
- Modifiers are stored in a **separate slot** (next to skills), and do not take up inventory space.
- **Each hero has their own set** of modifiers, just like items.
- Extra modifiers (duplicates, lower tiers) **are split into fragments**, like items.

### Drop Rate
- Drops **rarely from all mobs, more frequently from elites and bosses**. Benchmark: **~1 modifier per run**.
> PROPOSAL (agent): tier is determined by map level just like affix tiers; exact chances — balance-analyst.

## Content
- **10–12 modifiers at start**: 3–4 per skill type (melee / projectiles / spells) plus general ones.

Starting set (interview 2026-10-22) — **14 modifiers**, slightly above the 10–12 benchmark:

| Group | Modifier | Effect (benchmark) | Required tags |
|---|---|---|---|
| Melee | Wider Swing | larger swing range / attack zone, slightly less damage | melee |
| Melee | Stun | chance to stun on hit | melee |
| Melee | Bleed | hit applies physical damage over time (**new status**) | melee |
| Melee | Knockback | enemies are pushed back from hit | melee |
| Projectiles | Extra Projectiles | more projectiles (5→7 for volley, 1→2 for single), each weaker | projectile |
| Projectiles | Pierce | projectile passes through 1 enemy | projectile |
| Projectiles | Faster Projectiles | higher flight speed and range, +damage | projectile |
| Spells | Increased Area | +radius of explosion / AoE / traps | area |
| Spells | Ignite on Hit | chance to ignite, part of damage → fire | spell |
| Spells | Chain Lightning | hit launches lightning that jumps over 2–3 enemies | spell |
| Spells | Faster Casting | +cast speed / attack speed for this skill; only skills without cooldown | spell, melee, projectile |
| General | Pure Power | high damage, mana cost | any |
| General | Vampirism | part of damage from this skill heals | any |
| General | Echo | chance that a skill activates twice | any |

Rejected: ricochet, fast recovery (−cooldown).
> PROPOSAL (agent): "On-hit burn" and "Cast speed boost" should be allowed for attacks (tags `spell` or `melee`/`projectile` — based on context), so that mages are not the only ones possessing them; final tags and values — balance-analyst.

## Edge Cases
> PROPOSAL (agent): modifier that lost compatibility (skill tags changed in data) is returned to the tab.
> PROPOSAL (agent): inserted modifier cannot be removed; first, it must be extracted.

## Open Questions
- [ ] Exact numbers (mana bonus, strength of effects per tier, drop chances) — balance-analyst, PROPOSAL.
- [x] "Stun" in Guardian fills its stun meter more strongly; in others — stun chance.
- [x] Maximum modifier tab size — 30 (see solution below).

## Decisions (2026-10-23)
- [x] Resource cost bonuses from two modifiers **multiply** (×1.3 × ×1.4 = ×1.82).
- [x] "On-hit burn" is inserted into any skill that deals damage (attacks and spells); "Cast speed boost" — into spells and attacks.
- [x] "Luna" is not inserted into movement skills (dash, roll, teleport) or buffs. Free repeat with short delay.
- [x] Modifier tab — **30 slots**; anything that doesn't fit is automatically split into fragments (like inventory items).
- [x] Bleeding: **up to 3 stacks**, each hit adds a stack and resets the timer.
- [x] Ejection **does not affect bosses**; elites recoil less.
- [x] Chain lightning deals **partial damage of the skill** (like lightning damage), so it scales with skill level and passives.
- [x] New hero **has no** starting modifiers — only loot.
- [x] Agent proposals accepted: modifier that lost compatibility is returned to the tab; a inserted modifier cannot be disassembled, first you must extract it.

## Decision (2026-10-23, part two)
- [x] "Vampirism" without healing keystone — **no limit** per second; with keystone — shared node limit.
- [x] Bleeding **ignores armor**; 4th stack replaces the **oldest** one.
- [x] "Wider swing" is applied to "Shielded Rush" (wider attack range).
- [x] "Part of damage → fire" in "Ignite" — this is **damage transformation** into fire; total damage does not increase.
- [x] "Chain lightning" starts with **every hit** (each small bullet). Placed **only on spells**: not on "Arrow Blast" (decision 2026-10-23).
- [x] Modifiers that fell during a run **are lost** if the hero dies.

## Decision (2026-10-23, simulation balance)
These decisions replace the guidelines from the "Content" table for corresponding modifiers.
- [x] Reduced Pierce to **1 additional** enemy (previously 2). Volley against dense packs went from +197..256% to ≈ +100..140% (T1..T3). Boss damage is unchanged (+0/+10/+20%).
- [x] "Extra projectiles": "Arrow Blast" **+2**, "Fireball" **+1** (count = (base + 1) × 1.2, down); spread +10°; damage penalty −25 / −20 / −15% per tier.
- [x] "Cast speed boost" **is not inserted** into skills with cooldown where it provides no benefit ("Shielded Rush", "Frost Nova", "Teleport"). Remains "Hammer Strike", "Arrow Blast", "Fireball". Already inserted modifiers are returned to the tab upon loading.
