# Progression: Experience and Character Levels

**Status:** draft
**Stage:** M3 (version 0.3)

## Goal
The feeling that the hero grows with every run. A quick start hooks the player in the first minutes, then progression slows down and becomes a long-term goal. Leveling unlocks better items and grants passive points.

## Rules

### Hero Level
- **Maximum level: 40.** Passive points are fewer than the number of nodes in the tree (40–60), so the tree cannot be fully filled — a choice is required.
- Experience and level belong to the hero (not the account). After death, experience **is not lost** (see `maps.md`).

### Pace
- **Fast start, then slower.** Benchmarks: level 2–3 after the first run, ~10 after the first hour of gameplay, 40 after tens of hours.
- The experience curve increases with level; exact numbers are in `src/data/`, determined by the balance-analyst.
- **Principle: level is what the player returns to.** We do not rush progression: if content is lacking, we add more maps, not speed up leveling. Players who are quickly pushed into the endgame (who don’t exist yet) will be lost.

### Experience Sources
- **Killing monsters.**
- **Bonus for map completion** (boss / chest): **~7%** of run experience. Intentionally small: the main source of experience is killing monsters.

### Penalty for low map level
- If the map level is **2 or more levels below the hero's level**, experience is reduced.
- The penalty **grows gradually** with each level of difference (not a sudden drop, but a smooth scale).

- Scale: difference of 2 → −20%, 3 → −40%, 4 → −60%, 5 → −80%, 6+ → 10% of experience remains (not zero, to prevent runs from feeling pointless). Exact numbers in data.

### What level grants
- **1 passive point** (see `passives.md`).
- **More base health.** A warrior also gains armor, and from level 11 — additional physical damage in melee combat.
- Level requirement in items starts to apply (`enforceLevelRequirement` in `src/data/items.ts`).
- From level 6 — specialization and specialization points on peaks (see `passives.md`).

### Level-up moment
- Spark, sound, text + **full life and mana regeneration**.
- A badge **"You have N talent points"** appears; it stays until unused points are consumed.
- The passive tree **can be opened directly in battle**, not just in the hub.

### After maximum level
- At level 40, experience goes into **endgame**: each filled stat bar gives crafting currency or a chest, no stats are awarded (see `endgame.md`).

## Implementation (0.3)
- Numbers — in `src/data/progression.ts` (PROPOSAL for balance): level 2 after approximately 64 kills, level 3 after ~210, level 10 after ~4100 (~15 runs), level 40 after ~95 thousand (~30 hours).
- Mob experience grows with zone level (+15% per zone level); the experience curve grows with it.
- From the second level onward, Mages and Rangers gain 4 life per level. Warriors gain 7 life and 5 armor. From level 11, Warriors also gain 2 physical damage per level. From level 16 this totals 5.5 per level for actions tagged `melee`. Class resource capacity does not increase with level.
- Arena currently has no level: zone level equals character level, so no penalty exists there. Map completion bonus will appear together with maps (0.4).
- Level-up sound — combined with game sounds (0.6).

## Edge Cases
- Multiple levels at once (e.g., large map completion bonus): each level grants its own point and stats.

## Open Questions
- [x] What does experience give after level 40 → `endgame.md`.
