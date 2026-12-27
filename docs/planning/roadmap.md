# Roadmap and Backlog

Living list of tasks. Each task has **version**, **priority**, and **size**. Here we record and track everything to ensure nothing is lost.

## Readiness for MVP · December 25, 2026

**Game loop implemented. Next step — ZBT-1 on PC and mobile.** For public Basic Launch, player testing results, balance checks, and CrazyGames Preview launch are still missing. There is no separate MVP acceptance criterion in the plan, so readiness for these two stages is evaluated separately.

Commit `main` at [da47717](https://github.com/BlackUserSide/arpg_lost/commit/da4771768c602e41def8342d3f51ff2e35ddc98c), package version **0.4.2**. Phase 0.5 is ongoing. In the backlog below, all **10 out of 10 P0 tasks** are marked as completed. This count does not include P1 checks on real devices.

| Direction | What already exists | What to verify or complete |
|---|---|---|
| First run | [Tutorial](../design/tutorial.md) leads from character creation through combat to inventory, talents, and re-login. There is a skip and a retry. | On a clean profile, verify that the player independently starts a second run after a win and after a loss. |
| Combat and progress | [3 classes, 9 skills](../../src/data/classes.ts), passives, modifiers, crafting, [24 affixes, 10 unique and 3 legendary items](../../src/data/items.ts). | Verify the pace of all three classes. In the [warrior simulation](../balance/warrior-early.md) at selected levels 10–20, the median time to win on standard gear is 179 seconds, on rare gear — 116 seconds. Target: 180–300 seconds. |
| Campaign | [40 level maps](../../src/data/maps.ts), two zones, 7 types of enemies in waves, 3 rooms and one boss necromancer. | [Basic Launch minimum](../design/campaign-variety.md) includes new rooms, zone-specific waves, a second boss and visual polish for environments and gates. Decide post-40 progression after playtesting. [Chapters with tasks](../../src/experiment.ts) are available only in dev build via `?campaign=chapters` with a separate profile. Keys after level 40 are postponed until the completion of ZBT-1. |
| Phone and saving | Touch control, compact interface, local progress. [Save overwrite protection](../../src/render/app.ts) for new saves works. | On a real phone, verify aiming, readability, and 60 FPS in combat. Add a warning about read-only mode. |
| Public collection | [SDK v3 adapter](../../src/platform/crazyGames.ts) sends load and game start events. A local mode without SDK is available. | In CrazyGames Preview, verify load volume until first `gameplayStart`, pause/resume events, and save after restart. Login, cloud, and ads are scheduled for Full Launch. |

**Local check [release build](release.md)**

Passed 951 tests in 63 files, lint and `npm run build -- --mode crazygames` with type checking, no beta lock or QA. In `dist/` there are 194 files, 16.65 MB. ZIP — 14.41 MB, `index.html` in the root. In headless Chrome with external SDK disabled, the game unpacked in iframe from a subfolder reached the menu without loading local resource errors. Vite warns about the main JS file size (2.08 MB). [Moving battle atlas loading into run](https://github.com/BlackUserSide/arpg_lost/pull/18) is still under review and not included in these metrics.

**Check sequence**

1. **ZBT-1.** Before testing starts, add [new wave enemy types](https://github.com/BlackUserSide/arpg_lost/issues/72). On PC and phone, complete training, battle, obtain rewards, and repeat run. Reload the page and verify the character, inventory, and open map. Record device, FPS, class, run time, and reasons for losses.
2. **After ZBT-1.** Based on results, adjust balance and repeat problematic scenarios on ZBT-2. Individually verify late maps and experience gain tempo.
3. **Until Basic Launch.** Verify remaining stages 0.6–0.8, especially content, playtests, and DE/PL analysis. Check candidate 0.9 in Preview on PC and phone.

## Gradation

### Versions (`0.MINOR.PATCH`, until release 1.0)
- **MINOR** — game stage (major new feature). **PATCH** — fixes and minor improvements within a stage.
- Current version is displayed in the main menu and live in `package.json`.

| Version | Name | Description | Status |
|---|---|---|---|
| 0.1 | Core prototype | battle, stats, arena, one class | ✅ |
| 0.2 | Classes and loot | 3 classes, 9 skills, items with affixes, inventory, account, UI | ✅ |
| 0.3 | Progression | experience and levels, passives, class resources, skill levels, skill modifiers, localization, crafting | ✅ |
| 0.4 | Run | linear maps (3 rooms + boss), altar, timer, chest, elites, new mobs, mob growth; unique and legendary; potions; save protection (keys after 40 — after ZBT-1) | ✅ |
| **0.5** | **Mobile and optimization** | touch control, sprite and weight optimization, performance | 🔄 |
| **ZBT-1** | Closed test | designers and QA play the game (desktop and phone); afterwards — **major rebalance based on feedback**, then small **ZBT-2** verifies it | ⬜ |
| 0.6 | Appearance and polish | character customization, environment, sound, VFX, lore and story, tutorial, first 60 seconds | 🔄 |
| 0.7 | Content | more maps, mobs, bosses, affixes, unique items | 🔄 |
| 0.8 | Maintenance and Testing | achievements, daily tasks, profile statistics, playtests with live people | ⬜ |
| 0.9 | Candidate for Basic Launch | SDK adapter and ZIP packaging prepared, Preview portal remains, balance and fixes left | 🔄 preparation |
| 1.0 | Full Launch | CrazyGames SDK: advertising, cloud saving, login | ⬜ |
| 1.x | Post-Launch | mobile stores, backend, leaderboards, trading | ⬜ |

### Priority
- **P0** — blocks the version or game (critical bug, without this it doesn't work).
- **P1** — important for the version.
- **P2** — desired, can be moved to the next version.
- **P3** — idea / future.

### Size
- **S** — within one working session. **M** — 2–3 sessions. **L** — 4+ sessions.

### Status
⬜ not started · 🔄 in progress · ✅ ready · ⏸ postponed · ❓ needs designer decision

## Backlog

### 0.2 — Classes and Loot
| Side | Priority | Size | Status |
|---|---|---|---|
| Loot core: bases, 24 affixes, tiers, generation, equipping | P0 | M | ✅ |
| Inventory: doll, hiding place, hints, disassembling | P0 | M | ✅ |
| Should loot drops be tuned per class? | P2 | S | ❓ |
| Names of magical items "Prefix Base Suffix" | P3 | S | ❓ |
| Attacks are clipped at high attack speed | P2 | S | ⬜ |

### 0.3 — Progression
| Side | Priority | Size | Status |
|---|---|---|---|
| Experience and character levels; enable level requirement for items (`enforceLevelRequirement`) | P0 | M | ✅ |
| "You have N talent points" tooltip — together with passive tree | P1 | S | ✅ |
| Arena: zone level = character level (temporary, until maps in 0.4); item level reward = zone level + up to 3 per wave | P1 | S | ✅ |
| Experience bonus for completing a map — together with maps | P1 | S | ✅ |
| Interview: endgame (where does experience go after level 40) — `endgame.md` | P1 | S | ✅ |
| Specializations: 2 per class, branch of tree, at level 6 (`passives.md`) | P1 | M | ✅ |
| Skill levels 1–3 with 3rd-level effect | P1 | M | ✅ |
| Interview + passive tree (~60 nodes): design in `passives.md`, wheel layout approved in `passives-wheel.md` | P1 | L | ✅ |
| Class resource: Rage (Warrior) / Energy (Ranger) / Mana (Mage), all "mana-based" → "resource" (`classes.md`); implement BEFORE skill modifiers and crafting | P1 | M | ✅ |
| Skill modifiers (2 slots): design in `skill-modifiers.md` (14 modifiers, tab, breakdown) | P1 | M | ✅ |
| "Extra ammo" tooltip shows "Ammo +1, +20%" — rewrite clearly (ranged +2, single +1) | P3 | S | ⬜ |
| Localization: English (default), Ukrainian, German, Polish (designer's decision 2026-10-23); language by browser setting + switcher in main menu (selection is saved); all texts via translation files | P1 | L | ✅ |
| Crafting: currency, transfer / add affix / increase rarity | P1 | M | ✅ |
| Essence icon (currently temporary glyph ✦) — ui-designer | P2 | S | ⬜ |
| What happens to items when a hero is deleted | P2 | S | ❓ |
| Critical on arena is not visually highlighted (larger number / color / sound) — especially noticeable with "Precise Hand" | P2 | S | ⬜ |
| Talent screen on mobile: tooltip at bottom overlaps node labels | P2 | S | ⬜ |
| Verify glyph ♥ (skill cost in life) in UI font on iOS Safari / Android | P3 | S | ⬜ |
| Main menu: hero next to the fire doesn't sit, but continuously plays animation (regression, reported by designer 2026-10-23) | P1 | S | ✅ |
| Thin dark lines around sprites when many mobs die together (adjacent atlas frames "bleed" through?). Observed in headless browser, verify in regular browser; healing — gaps between frames (extrude) or pixel-aligned targets | P2 | S | ❓ |
| Long chain of "Graveyard Fire" affecting 20+ mobs fills the screen with orange — possibly suppress | P3 | S | ❓ |

### 0.4 — Run ✅ (closed 2026-10-26, v0.4.0; small items moved to 0.5 / 0.6 / rebalance)
| Side | Priority | Size | Status |
|---|---|---|---|
| Rooms, doors, boss altar, 5-minute timer, chest, consolation reward (replaces temporary arena reward) | P0 | L | ✅ |
| Boss: 2–3 attacks with warning, minions, 2nd phase; boss model | P0 | L | ✅ |
| Elite with 4 modifiers | P1 | M | ✅ |
| "You have N talent points" banner in run hangs in the middle of the screen under the boss bar — remove or reduce in run | P2 | S | ✅ |
| Life potion: attack-based charges, one button (`combat.md`); interaction with Bloodsucker (×0.5) and Crystal Armor (ES) | P1 | M | ✅ |
| Map selection in hub: "Underground" → highest open + list of open maps; map progress per hero is individual | P0 | S | ✅ |
| New mobs every 5 map levels: in 0.4 — 4 (shieldbearer at 5, metallurgist at 10, gravekeeper at 15, cultist at 20; `mobs.md`) | P1 | M | ✅ |
| Essence in chest: 0.1 for elite + 0.5 for boss (~1 per map), on failure — only partial elite (`crafting.md`) | P1 | S | ✅ |
| "Special effects" in core → 10 unique items — 10 out of 10: 6a (model, drop rate, legendary threshold, Crown, Splitter, Heart of Winter, Harvester), 6b (Oath, Zinica, Horn, Gloves, Boots, Ring) | P1 | L | ✅ |
| 3 legendary: Eye of the Void, Clock of the Last Hour, Crown of the Devourer — Crown ✅ (6c), Clock ✅ (6d), Eye ✅ (6e) | P1 | L | ✅ |
| Unique weapon drops only to its class (designer decision 2026-10-26) | P1 | S | ✅ |
| Unique and legendary items are not disassembled during full hiding — overflow / "Mail", until player frees space (designer decision 2026-10-26) — core and save (v8); "Mail" tab in inventory (button "Mail: N", "Take"), row in summary screen, auto-fill on entering hub / inventory | P1 | M | ✅ |
| Monster life and damage growth with map level (currently only experience grows; without this, tree ×2–3 and items make late runs too short for 3–5 min format, see `passives-wheel.md`) | P1 | M | ✅ |
| Save validation on load: invalid values (level, affixes/tiers of items, currency, modifiers) are discarded; for passives tree already exists (designer decision 2026-10-22) | P2 | M | ✅ |
| Save checksum: `{data, sig}`, sig = hash(JSON + salt in code), in save adapter (local and cloud). Mismatch → rollback to backup (last clean save). Old saves without sig are accepted once and signed; order: check → migration → sign. Protection against accidental cheaters, not against serious ones; true protection — only on server (designer decision 2026-10-22) | P2 | S | ✅ |
| Modifier not present in data, upon loading, currently silently disappears — split it into fragments (together with save validation) | P2 | S | ✅ |
| Exiting via "End Run" loses found modifiers, like death; on time failure — modifiers remain (designer decision 2026-10-23, `maps.md`) | P2 | S | ✅ |
| Bloody Zinica: limit healing (e.g. once every 0.2s), because with "Precise Hand" each hit heals 2% — healing no more than once every 0.2s (6b) | P2 | S | ✅ |
| Madman’s Gloves + Minefield. The cap of 3 active traps also applies to a fan of 3 traps. The second fan removes the 3 oldest traps (6b) | P2 | S | ✅ |
| Endgame: hero key +N (level gain +1/+2/+3 over time, failure −1, button −1), 4–6 affixes on key, reward for experience scale after 40 (`endgame.md`) — **moved to after ZBT-1** (designer decision 2026-10-26: ZBT won't reach level 40) | P1 | L | ⏸ |

### 0.5 — Mobile and optimization
| Side | Priority | Size | Status |
|---|---|---|---|
| Sprite optimization: frame cropping, atlas, compression, lazy loading (was ~243 MB GPU and 26.5 MB bundle → now 45–84 MB GPU in run, bundle 8.8 MB; v0.4.1) | P0 | M | ✅ |
| Load mob sprite sets by map pool (`mobPoolAt`): currently new mobs (~4.9 MB) load on map 1 | P2 | S | ✅ |
| Mob projectiles appearance — field in data (`projectileLook`) instead of lists of IDs in RunScene | P3 | S | ⬜ |
| After necromancer, bundle size 21 MB (boss +5.6 MB, 288-px frames; already in baker has `trim: true` → atlases). Full palette compression (pngquant) of all sprites, cropping for remaining sets, boss — load only before boss room | P0 | M | ✅ |
| Skeleton sprites: `death` and `spawn` cropped to frame edges (Death_C shifts, spawn visible under floor); heroes `death` — partially. Rebuild with larger frame / `trim` and `clipBelowGround` | P2 | S | ✅ |
| Touch controls: scroll, skill buttons, auto-aim (`controls.md`, v0.4.2) | P0 | M | ✅ |
| `gameplayStop` is called twice on exit from run with pause — protection in `src/platform/` until real SDK | P2 | S | ✅ |
| Sensor: manual aiming starts only when the finger exits the button, so the shortest trigger pull for a shot/teleport ≈ 30% of distance (button radius 38 from 120 px). Option — count the trigger from the edge of the button. Check on ZBT | P3 | S | ❓ |
| Full screen, only portrait orientation on mobile, home icon on screen, fixed height on iOS (branch `feat/fullscreen`) | P1 | S | ✅ |
| Compact interface on mobile: density along the short screen side (≤ 480 px), camera run at 0.65, pause/skills icons, hero stats in inventory (branch `feat/compact-phone-ui`, designer decision 2026-10-27) | P0 | M | ✅ |
| Mobile adaptation work: designer noticed nuances on mobile (2026-10-27) — ask and fix. Already known: hero light at camera 0.65 illuminates almost the entire room (leave or reduce the circle?); eye icon overlaps the skills icon; Polish "Odporności" in inventory stats is less than 14 px; slot labels for gear are 12 px; stacking of fallen modifier names at 0.65 not verified; drag aiming (shot/teleport/charge) check by finger | P1 | S | ⬜ |
| "Sunken Temple Ruins" zone (lighted): maps 1–10 and 21–30, crypt — 11–20 and 31–40; currently only visual — floor, walls, columns, lighting; rooms, mobs and boss are the same (`maps.md` "Zones", designer decision 2026-10-27, before ZBT-1; branch `feat/temple-ruins-zone`: zones in `data/maps.ts`, visual in `data/environments.ts`, `core/run/zones.ts` zoneAt) | P1 | M | ✅ |
| Custom mobs and boss for "Sunken Temple Ruins" | P2 | L | ⬜ (0.7) |
| Performance on mid-range mobile device (60 fps) | P1 | M | ⬜ |
| QA popup for ZBT: QA popup in all builds, enabled by 7 clicks on version number in menu; late game starts with one click (level 30, maps up to 30, unique and legendary items, skills at max), character level, maps, unique set, skills (designer's decision 2026-10-27) | P1 | S | ✅ |
| QA popup only in closed beta: present in `npm run dev` and in test build on Pages (with beta lock), no code in ZIP for CrazyGames (`__QA_MODE__` in `vite.config.ts`, in release `QA_MODE=0`) | P1 | S | ✅ |
| Message when a save from a newer game version is opened in an older version (currently — silent read-only mode): "Progress saved in a newer version — refresh the page". Cooldown after tampering — silent (designer's decision 2026-10-26) | P1 | S | ⬜ |
| GitHub Actions (`.github/workflows/ci.yml`) — checks on PR, test build with beta lock on Pages after push to main, ZIP without lock on GitHub Release by tag `v*`. [Configuration](release.md) | P1 | S | ✅ |
| Loading screen in menu style: title, golden bar with sparks, percentages; appears before JS loading (inline in `index.html`), stages: bundle → language and fonts → menu resources; `loadingStart`/`loadingStop` via platform (designer's decision 2026-10-27) | P1 | S | ✅ |
| Beta lock for test build (Pages): "Closed beta test — do not share; progress may be lost" + access code, 4 languages; code — secret `BETA_CODE` in GitHub, in build only salted SHA-256; correct code is remembered on device. No lock in CrazyGames build or locally. This lock is for random visitors, not protection (designer's decision 2026-10-27) | P1 | S | ✅ |
| **Balance** — **after ZBT-1 based on feedback** (designer decision 2026-10-26; previously: end of 0.5, earlier 0.4): passive tree, class resources, modifiers, skill levels, crafting and mob scaling with map level — all together; target run time 3–5 min (designer decision 2026-10-22) | P1 | L | ⬜ |
| In balance (from 0.4): Items end at level 30 (no tier affixes or base values above): from map ~33 average hero doesn't invest in 5 min. Tier 6 and new bases 35+ or softened curve after 30 — in balance after ZBT-1 (`tools/sim/mobScaling.sim.ts`) | P1 | M | ⬜ |
| In balance (from 0.4): Mob growth curve — table / piecewise by map instead of formula: jump in hero strength between maps 5 and 10 gives heavier segment 3–7 and lighter segment 8–15 | P2 | S | ⬜ |
| In balance (from 0.4): Experience pace: in run ~75 kills, data calculated for ~280 (arena) — level 10 after ~27 runs instead of ~15; modifier chance too. Review in balance after ZBT-1 | P1 | S | ⬜ |
| (from 0.4) The "Unbreakable" tag may stack on "Phase 2" banner when boss is in the center of screen | P3 | S | ⬜ |
| (from 0.4) Names of elites standing next to each other slightly overlap on phone (offset removes name from health bar strip — reverted) | P3 | S | ⬜ |
| (from 0.4) Event `hit` without damage type: fire sparks when hitting fire elite into hero play on its attack, not on hit | P3 | S | ⬜ |
| (from 0.4) Increase threshold for entrance hint (after boss / rare item) | P2 | S | ⬜ |
| (from 0.4) Old skeletons (warrior, archer, minion): death animation, likely clipped by 128 px frame edge — verify / reanimate | P3 | S | ⬜ |
| (from 0.4) "Reflection" on the pet at limit 1 replaces the original (currently unreachable: no keystone with limit 1). If it appears — the reflection bypasses the limit or does not spawn | P3 | S | ⬜ |
| In rebalance: "Fireball" + "Extra Ammo" deal boss damage with both balls (+46…71%, from "Power" to +147%) — verify on actual bosses; "Extra Ammo" on "Whip" is weak at level 20 (0…+13%) (designer decision 2026-10-23) | P2 | S | ⬜ |
| Affix "+N to resource reserve" → "+% to reserve" (currently too strong for Energy 40 and too weak for Mana 150); migration of saves. Together with rebalance (designer decision 2026-10-22) | P2 | S | ⬜ |

### 0.6 — Appearance and polishing
| Side | Priority | Size | Status |
|---|---|---|---|
| (from 0.4) Boss sounds (new, lists, lifting, grave circles, phase roar) | P2 | S | ✅ |
| **Hero customization from items** (see below) | P1 | L | ⏸ |
| KayKit Dungeon skinning (replace Flare tiles, remove CC-BY-SA) | P1 | M | ⬜ |
| [Sound and music](sound-progress.md) | P1 | M | ✅ |
| [First run tutorial](../design/tutorial.md) in camp and in battle | P1 | M | ✅ |
| Verify first 60 seconds with new players on PC and phone | P1 | S | ⬜ |
| Lore and story: interviews about the world, map names and descriptions, bosses, intro, plot between maps (designer decision 2026-10-23: all in 0.6, will be expanded) | P1 | L | ⬜ |
| Game name and logo | P1 | S | ❓ |
| SHI tools for icons / cover / boss (`docs/design/art.md`) | P2 | M | ⏸ |

**Hero customization (decision 2026-10-21: postponed):**
- Renderer renders layers (body + parts) on a shared KayKit skeleton; parts can be borrowed between models (barbarian's helm on a knight, etc.). Body — invisible "occluder" to properly hide parts under the body.
- Stage 1: base gear, shield, rare glow. Stage 2: body replacement by equipment type (armor / ES / hybrid). Unique and legendary items — custom appearance.
- Prerequisite: sprite optimization (0.5), otherwise +~25 MB. Load only equipped parts.

### 0.7 — Content
| Side | Priority | Size | Status |
|---|---|---|---|
| Variety of existing 40-level maps, add enemies and bosses. There is [Naga model](../../art_src/Naga.blend), but it's still missing from the enemy pool | P1 | L | ⬜ |
| More affixes for keys and unique items | P1 | M | ⬜ |

### 0.8 — Maintenance and Testing
| Side | Priority | Size | Status |
|---|---|---|---|
| Interview: achievements, daily tasks that keep players engaged (retention — a key criterion for Full Launch) | P1 | S | ⬜ |
| Achievements, daily tasks, profile statistics | P1 | M | ⬜ |
| Playtesting with real people, adjustments based on results | P1 | M | ⬜ |
| English names for passives, specializations, skills, and modifiers were created by an agent — designer will review in-game and send revisions | P2 | S | ⬜ |
| Inventory: hero sprite in equipment grid covers the slot label above it ("Gloves") | P3 | S | ⬜ |
| German and Polish translations by the bearer (translated by agent, designer's decision 2026-10-23) — until Basic Launch | P1 | S | ⬜ |

### Pending Decisions
| Question | When to resolve |
|---|---|
| Engine: stay on Phaser or switch to Unity / Godot (impacts customization and mobile support) | before 0.5, while rendering is limited |
| Mobile store port (Capacitor) | after 1.0 |
