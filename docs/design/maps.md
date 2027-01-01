# Maps and Run

**Status:** draft
**Stage:** M3 (M1 uses a test arena with infinite waves)

## Goal
A 3–5 minute run with a clear rhythm: sprint through rooms, preparation, battle with the boss, reward.

## Rules

### Run Structure
The rules below describe the current run. For [the open temple prototype](temple-route.md) in #139, see the owner decisions on free movement, encounters without waves, altar access, kill rewards and timing. The prototype is in design review.

- The run consists of **several small rooms in sequence**; the last one is the boss room.
- **The number of rooms depends on the dungeon's difficulty.** Currently static.
> PROPOSAL (agent): currently 3 rooms + boss room (~40–60 seconds per room). Number in data.
- **Clear a room** by killing all its mobs (2–3 waves). The doors to the next room then open.
- Decision 2026-10-23: **rooms are from a set of hand-crafted templates** (shape, obstacles, mob spawn points), randomly selected for each run using a seed. Templates are data, new ones are added without code.

### Boss
- **The boss does not appear on its own.** In the boss room, there is an **altar**: the player approaches and activates it when ready.
- During activation in the boss room, the player can calmly rest (can recover breath, potions do not get consumed).

### Time Limit
- **Strict time limit: 5 minutes.** Failure to defeat the boss = run failed.
- The timer is visible constantly.

### Reward
- **Equipment rewards stay in the end-of-run treasury** (owner decision, [#62](https://github.com/BlackUserSide/arpg_lost/issues/62)). Mobs and bosses do not drop equipment for players to pick up during combat.
- Experience is awarded for kills throughout the run.
- **Chest quality** = map level + **bonus for speed** (the more time left on the timer, the better).
- **Death or time failure:** the player retains experience and receives a **comforting reward**. Decision 2026-10-23: **fragments for each completed room**; if the player reaches the boss room — additionally **1 item of map level**. Essence is only partial for elite kills (`crafting.md`).

- Decision 2026-10-23: **skill modifiers**, found in a run: remain if the run times out — **they stay**; if the player dies or exits via "Finish Run" — **they are lost** (closes "escape before death").
- Decision 2026-10-23: **Essence** is calculated in parts (0.1 for elite, 0.5 for boss) and displayed as a decimal number ("2.7"); crafting requires whole units.
- Agreed 2026-10-23: the timer runs even in the calm boss room; shards are awarded for room completion; a hero who dies at the exact same moment as the boss — loses.

### Map Level
- Maps have a level; higher levels provide better loot (from briefing).
- Decision 2026-10-23: **up to map level 40, progression is linear.** Map list: 1, 2, 3…; defeating the boss on map N → unlocks map N+1. Any opened map can be returned to.
- Decision 2026-10-23: **map progress is individual per hero.** New heroes start at map 1. Heroes created before maps existed receive unlocked maps up to their level (save migration).
- **Map selection in camp:** the dungeon shortcut shows the highest unlocked number and name and starts it immediately. With multiple maps unlocked, tap a number in Maps to preview its name and description, then confirm entry. The run briefly shows the same text on arrival. Pause to read it again. Victory includes the cleared destination name. See [campaign lore](campaign-lore.md) for the narrative sequence.
- Decision 2026-10-23: **monsters grow stronger with map level** — health, damage, and armor increase with each level, and at certain levels, **new monster types** are added (details in `mobs.md`).
- Decision 2026-10-23: **an item from a map cannot exceed map level + 3** (all bonuses combined: boss, speed, etc.).

### Zones (surroundings)
- Decision 2026-10-27: **maps 1–40 are divided into zones of 10 levels each**, zones alternate:
  - 1–10 — **Sunken Ruins of the Temple**;
  - 11–20 — **Crypt** (current dark dungeon);
  - 21–30 — Sun Ruins of the Temple;
  - 31–40 — Crypt.
Zone boundaries and order — data, not code.
- **Sun Ruins of the Temple:** bright zone — light stone, grass between tiles, golden accents, daylight (no darkness around the hero). Contrast to the crypt: the game starts in light and descends into darkness.
- Decision 2026-10-27: **outside ruin rooms — sand and dunes** (semi-eroded fragments, dry bushes, warm palette) instead of an empty expanse. **Inside rooms — subtle decoration with no combat impact:** fragments, bushes, flowers, vases, sun rays with dust.
- Decision 2026-10-27: **bring the crypt to life too.** Outside rooms — **rocky terrain and caves:** the room is carved into dark stone, cracks, stalagmites, occasional collapses into voids with barely noticeable light. Inside — **decor with no combat impact:** bones and skulls, torn fabric, old weapons; candles and torches (warm islands of light in darkness); webs in corners, cracks and puddles; low mist in corners and greenish flickering flames.
- Decision 2026-10-27: **for now, the zone changes only appearance** (floor, walls, columns, lighting). Room templates, enemies, and boss (necromancer) — remain the same. Unique enemies and boss for zones — later (0.7 «Content»).
- We're doing **up to ZBT-1**.

## Open Questions
- [ ] How does underground difficulty affect room count (later).
- [ ] Formula for bonus based on speed and size of reward (balance-analyst).
