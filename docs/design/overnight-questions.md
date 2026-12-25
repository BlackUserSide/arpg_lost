# Night Decisions (2026-10-25 → 26)

Designer is sleeping; agent takes cautious decisions that are easy to change and collects them here. **Reviewed by designer 2026-10-26:** everything confirmed, except changes below.

## Designer Changes (2026-10-26)
- **Unique weapons drop only to their class** (instead of "any class"). Regular loot remains unchanged.
- **Unique and legendary items are not auto-disassembled when inventory is full**: they wait in the overflow / "mail" until the player frees space (separate task).
- **Eye of the Void: enemies hit skeletons** — skeletons have health, they distract enemies (defensive role); rest as planned: 8 seconds, max 6, all spawn except bosses, skeleton warrior strength × map growth, resource for all classes — only 10% per skeleton kill.

## Post-Review (2026-10-26)
- [ ] **Unique weapon only for its class**: class is determined by the hero who completed the map (weapon type: sword / crossbow / staff). Filter applies to legendary items (legendary weapons currently don't exist). If no unique weapon of required level exists for the class — item becomes rare (as before, when unique item is missing). Regular loot and unique items in other slots remain unchanged.
- [ ] **"Mail" (inventory overflow) — shared across account**, like the inventory itself. Only unique and legendary items from screenshots are stored there when inventory is full; regular / magical / rare items are disassembled as before.
- [ ] **Mail limit — 20 items** (PROPOSAL, in data). Items beyond the limit are still broken into fragments (DESIGN-TBD: better to remove the oldest one / not to limit; up to 20 unique items in mail — hundreds of runs with full inventory).
- [ ] **How items return:** "Take" button for individual items (if space is available) + auto-fill: upon entering the hub / inventory or at the start of screen delivery — the oldest items fill the freed space first, only after that new loot is added.
- [ ] You cannot disassemble an item directly from "mail" — first take it from the hidden compartment (simpler; can be added later).
- [ ] **Life potion — experience from kills** (PROPOSAL, `src/data/potion.ts`): normal mob **1**, elite **5**, boss **15** (full charge); 15 points = one charge. Minions do not grant anything (like other rewards). Remaining points carry over to the next charge; at 3/3 charges, points **do not accumulate** (progress = 0).
- [ ] **Potion consumption during another potion effect:** drinking a new one **adds** another healing effect in sequence (healing amounts stack, each lasts 1 second), and does not block or reset the timer.
- [ ] **Cannot drink when life is full** (charge is not consumed, "full" event is only for visual feedback/sound). With Crystal Armor, "full" means full ES.
- [ ] **Healing amount is fixed at the moment of drinking** (40% of max life / ES at that time, × Bloodsucker); healing beyond max is lost, as if it were regeneration.
- [ ] **Drinking does not consume action time:** you can drink during attacks, casts, rushes / rolls; one click = one sip (holding the key does not drink all charges).
- [ ] **Time stop (Clock):** potion healing continues to function (the hero can act); drinking is also possible.
- [ ] **Charges and progress** carry over between run rooms; each new run (and arena) starts with 3/3.
- [ ] **Eye of Eternity (6e) — who spawns:** all except bosses, **including minions** of the necromancer (they don't grant rewards, but turn into skeletons) and those killed by skeletons. A skeleton appears at the location of death; the 7th forces the oldest to shatter.
- [ ] **Eye of Eternity — who enemies attack:** every mob (and elite) attacks the **nearest** hero or skeleton, without "memory" of target; a ranger's lure has priority over skeletons. **Boss skeletons do not choose** (they attack the hero), but their new zones and bone spears damage skeletons that are hit. Enemy projectiles hit the **first skeleton on the path** (skeletons block the hero's body). Zones and new attacks damage all skeletons within.
- [ ] **Eye of Eternity — skeleton strength:** skeleton-warrior = zombie stats × 1 (life, damage) × map growth (life, damage, and armor — as in mobs of that map). Skeletons have no status effects (no burning, no slowing); fire from elite "Flame" leaves fire (zombie resistance — 0). Skeleton attacks deal only zombie damage: no hero modifiers, no crit chance from zombie (0), no status effects, vampirism, resources, stun scale, knockback.
- [ ] **Eye of Eternity — movement (PROPOSAL):** skeleton speed ×2.5 from zombie (≈190 vs 200 in hero), so it doesn't fall behind; attacks enemies within a **400** radius from the hero (nearest to itself), otherwise follows the hero and stops at **70**. Always melee. Skeletons push against each other, but not against enemies.
- [ ] **Eye of the Abyss — resources**. Every skeleton kill restores 10% of the **current** maximum (including gear) for **any** enemy, including minions and bosses. This is the only resource source. Disable regeneration, resource gain on hit (including +2 Rage from the Barrow Reaper) and gains from taking damage. Keep Rage decay, full mana or energy at run start and refills on level-up.
- [ ] **Eye of the Void — rooms and time freeze:** skeletons **do not advance** to the next room (they vanish, like traps and zones). During time freeze (Clock), skeletons act and age like the hero. Skeleton kills grant normal experience, items, souls, and healing points.
- [ ] **Eye of the Void — hero death:** if the hero dies mid-step (e.g., from burning), skeletons in that step cease all actions (do not attack, move, or age); thereafter, the world stops as if frozen.
- [ ] **Eye of the Void — stats (PROPOSAL):** + life, % damage, % resource (level of Crown / Clock); base — amulet of basalt, threshold 15, weight 100 — equal to other legendary items. Balance (tools/sim/allies.sim.ts): 6 skeletons provide ~63 DPS on map 10 and ~200 on map 30 (average hero ~200 / ~400–680, with good gear ~430 / ~1000–1600) — noticeable, but not dominant; against shielded enemies (armor) — three times less effective. One skeleton withstands one zombie longer than its 8 seconds (on map 10), three — 6–8 seconds.

- [ ] **Backup save = last saved clean save** (the same signed copy is written to save and backup on every save). Thus, undo after manual editing does not take anything from clean progress. Cost: save takes twice as much space (currently dozens of KB; for CrazyGames cloud check the limit).
- [ ] **Load order:** signature check → migrations → value verification (values can be verified only in the current save format: before migration, old mana affixes appeared as "unknown"). A signature is placed upon each save.
- [ ] **Old save without signature** is accepted once and **immediately signed** (without waiting for the next save). If a signed backup already exists, an unsigned save is considered corrupted (signature was erased) and the backup is loaded.
- [ ] **Both copies are corrupted (save and backup have been manually edited):** the original save's verified data is loaded (nothing is lost) and re-signed; a warning is shown in the console. The edited copy is always saved separately (`arpg.profile.broken`). The save is deleted, and the backup remains intact → the backup is loaded.
- [ ] **Affix tier that cannot exist on the item level is reduced** to the best available tier (not removed), the value is clipped to tier limits; tier "worst" (if data has fewer tiers) → worst tier. Only unknown affixes, affixes not for this slot, group duplicates, and excess prefix/suffix rarity limits are removed. The item survives data changes intact.
- [ ] **Hero or skill XP exceeding level threshold** proceeds through normal level-up (as after killing an enemy): if the XP curve becomes cheaper, accumulated XP is converted into level and does not disappear.
- [ ] **Affix that violates only base defense requirement** (e.g. "+ES" on purely armor-breaking boots) **is not removed** upon loading: this removal rule was added later; old items legitimately had such affixes. Only the slot is checked.
- [ ] **Saves from newer versions** and signed saves this build cannot read open in read-only mode. The game starts with an empty profile and **saves nothing** to protect the save and backup. It also keeps a copy at `arpg.profile.broken.v<version>` that is never overwritten. DESIGN-TBD Show a message asking the player to refresh the page to load a newer save.
- [ ] **Item equipped as "impossible"** (wrong slot, weapon of another class, second copy of the same unique, unknown slot) is removed as loot: into the hidden stash → unique/legendary items go to "mail" → otherwise it is broken into fragments. **We do not check the item level requirement upon loading** (a soft rule, may change with balance adjustments).
- [ ] **Modifier no longer present in data** is broken into fragments according to its tier (3 / 5 / 10, from data); tier outside bounds is treated as the highest. Tab over 30 — newly added, uninserted modifiers are broken. Duplicate modifier (same ID) — a copy, does not produce fragments.
- [ ] **ID counters** (`nextItemId`, `nextCharacterId`) are incremented upon loading above all previously used IDs — to ensure no duplicate ID is ever issued.
- [ ] **Unknown fields are preserved** (for future use); items with a base no longer present in data remain as-is (do not provide any benefits, can be broken down). Currency — only finite and ≥ 0; unknown currencies are preserved.

## Package 4 — elites
- [x] **Fast:** ×1.3 movement, attack, skill cooldowns; **melee attacks (warnings) are not shortened** — to remain readable.
- [x] **Hero's burn** during a transition (invulnerability) continues burning, but **does not deal damage**.
- [x] **Explosion "Explosive"** — **fire damage** (defense — fire resistance), radius 90, 1 second.
- [x] Weight modifiers level equal (by 25%), all from map 1.
- [x] Name "Fat" in German — "Massig".
- [x] Hero's burn **transfers to the next room** (as with buffs); zones and projectiles are cleared.

## Night Plan
1. Package 4 — elite: appearance, review, browser, merging (v0.3.4).
2. Package 6 — 10 unique + 3 legendary (decision in `items.md` 2026-10-25): "special effects" in core, data, hints, appearance in screen; merging.
3. Package 5 — life potion (`combat.md`).
4. Backlog 0.4 with ready solutions (save: check, signature, shards for vanished modifiers; Crimson Zinica; Minefield; "Invulnerable" vs phase banner).

## Package 6 — unique and legendary
Split into 5 parts, each merged separately: 6a model + drop + Crown, Splitter, Heart of Winter, Trapper; 6b rest 6 unique; 6c Crown; 6d Clock; 6e Eye of Eternity.
- [x] **Legendary source:** `endgame.md` said "only with keys +10", decision 2026-10-25 — from boss on map 30. Taking new: 1/500 after killing a boss, **additional** item in screen.
- [x] **Boss and unique:** one item from boss screen has ×3 chance to be unique; speed bonus does not affect unique chance. Base unique rate — 1% of items in screen.
- [x] ~~Unique weapon drops to any class~~ → **only to its own class** (designer 2026-10-26).
- [x] **Same unique twice** (two identical pieces) cannot be worn simultaneously.
- [x] **Trapper of Kurgans:** "mana" = class resource (Warrior); base — sword (sokuri does not exist in game).
- [x] **Tin Boots:** crit checks next attack without time limit; applies to all hits of this attack.
- [x] **Ring of Shattering:** explosion — base damage from data, boosted by spell modifiers; 15% of current life is never lethal.
- [x] **Heart of Winter:** Frost 3-tier fire pool becomes icy.
- [x] **Clock:** Survives with 1 life; fire dies; map timer runs; hero acts during pause; ready for run start; cooldowns within run.
- [x] **Crown:** Souls reset to 0 on every run (i.e. −30% damage at start); counts any death except minions; echo — only for offensive skills (not movement / buff).
- [x] **Eye of the Void:** ~~Skeleton allies are invulnerable and not targets~~ → **enemies hit them** (designer 2026-10-26), live for 8s; bosses don't spawn; damage — as in skeleton warrior × map growth; killing a skeleton grants 10% resource; for all classes, own resource regeneration (regen, per hit) is disabled; Rage's decay remains.
- [x] Bloody Wound — healing doesn't occur more than 0.2s; Gloves + Mine Field — shared pool limit of 3 shots (closes 2 back rows).
- [x] Names and texts of unique items en/de/pl — translated by agent.
- [x] **Heart of Winter (6a):** Fire pool in fire pool has no presence (its 3rd tier splits into 3 pellets); pellets, blast, and the pellet become icy. Core transforms zone damage of skill, so if pool ever appears (support etc.), it will also be icy. 30% slowdown for 2s (weaker than New Icy: 40% / 2.5s).
- [x] **Stats of unique items (6a):** Unique keeps protection, built-in stat and damage of its base; unique gear stands on 1st-level bases, so its added damage line is slightly stronger than affix (2–4 … 16–22). Numbers — PROPOSAL for balance.
- [x] **Splitter:** "25% less damage" applies to all hero damage (not just bolts).
- [x] **Kurgan Trapper:** Resource granted per target by the Iron Strike (and its echo); chain lightning from support — no.
- [x] **Complete wilderness:** a legendary item is placed first; ~~if space is unavailable — it is broken~~ → **unique and legendary items are not broken**, they wait in overflow (designer 2026-10-26).
- [x] **Oath of Iron Heart (6b):** "50% effectiveness" = elemental strike (after resistance) is reduced as if armor were halved (same formula as physical damage). Cost —20% movement speed — "20% less" (more). Stats: % armor, + armor, + life.
- [x] **Bloody Eye (6b):** 2% of maximum life (under Crystal Shell — from ES); a 0.2s countdown starts with every critical hit, even when life is full. Cost —15% maximum life — "15% less" (more). Stats: critical hit chance, critical multiplier, + life.
- [x] **Rug of Ancestors (6b):** "around" = radius 180 (Crystal New — 150); the shout only silences, does not deal damage; -50% cooldown is composed of other cooldown changes (12 → 6 s). Cost —10% life — "10% less" (more). Stats: + life, % damage of attack, cooldown recovery.
- [x] **Madman's Gloves (6b):** fan 40°, darts at the same distance of throw; "cooldown ×2" is implemented as +100% to cooldown (composed of other changes, not multiplied); one charge of "Mine Field" = 3 darts. Stats: % damage over area, critical hit chance, + life.
- [x] **Shadow Boots (6b):** "attack" = skill with attack tag (basic attack, Fan Arrow); darts and critical roll do not consume; guaranteed critical hit (support) does not exist; counterattack does not consume. Stats: movement speed, critical multiplier, + life.
- [x] **Shattered Ring (6b):** lightning burst — 10–18 damage, radius 100, 5% crit chance; counts as a spell + area effect. Teleport cast time (0.25 s) and mana cost remain unchanged. Cost is deducted from life, not ES. Stats: % spell damage, cast speed, + ES.
- [x] **Unique and Crystal Armor (6b):** "Less life" cost (Bloodstained Zinica −15%, Rigg of Ancestors −10%) under armor reduces the portion of ES derived from base life — otherwise the cost would be free. The cost of Shattered Ring (15%) is deducted from current ES (life remains at 1). Total life cost per skill is capped at 90% (if multiple sources exist) — the last point is never taken.
- [x] **Two identical rings (6b):** if the same unique is already equipped, the new one automatically replaces it (swap), rather than showing an error.
- [x] **Crown of the Devourer (6c):** grants soul upon any mob death (hit, burn, explosion, mud), except minions; more than 30 souls are not accumulated. Luna — for skills with damage, except movement (dash, roll, teleport) and "on self" (summon); **basic attack also counts**, trap too. Luna triggers after 0.25 s (like "Luna" support); souls reset **when Luna activates**, so both hit and Luna deal damage without −30% penalty. Self-kills are already counted in new souls, and kills between hit and Luna (0.25 s) do not grant souls. If a skill has "Luna" support, the Crown's guaranteed Luna replaces its chance (no double Luna). Luna that was waiting upon entering a new room disappears, souls remain (next skill regains Luna).
- [x] **Crown Stats (6c):** shield (armor + ES), three tiers stronger than unique (T1): +41–50% damage, +61–75 life, +63–75% crit chance. PROPOSAL for balance. Weight 100 — currently the only legendary.
- [x] **The Clock of the Last Moment (6d):** death = when life (together with ES) drops to 0; rescue leaves 1 life, ES becomes empty (under Crystal Armor — same: 1 life, 0 ES). The fatal strike that saved the player has no consequences (does not ignite, does not grant resources, no counterattacks). During pause, enemies completely freeze: movement, attacks, casting, skill timers and boss phases, as well as statuses and burning/bleeding effects **on enemies** (burn out after pause); enemy projectiles and zones hang, new waves and boss spawn are pending. If pause starts mid-step, the remaining enemies in that step will not attack (two fatal strikes cannot kill simultaneously). The room can be cleared and doors passed during pause. Cooldown: 90 s — does not shorten upon "cooldown recovery". Stats: + life, % damage, % cooldown recovery (at Crown level, PROPOSAL); base — pyrite amulet, level threshold 15 as in Crown; weight 100 — equal to Crown.

- [x] **Save notification (designer 2026-10-26):** show only when a save from a newer version is opened in an older game ("refresh page"); rollback after tampering — silently.
