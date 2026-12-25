# Endgame: after level 40

**Status:** draft
**Stage:** M3–M4 (versions 0.3–0.4)

## Goal
After level 40, the player must have a reason to return: the difficulty curve they're progressing through (like Mythic+ in WoW), and the pursuit of the best loot. The hero's power does not grow without bounds.

## Rules

### Experience after level 40
- The experience bar does not stop. **Each filled experience bar grants a reward: crafting currency or a chest.** Stats are not awarded.
> PROPOSAL (agent): the bar after level 40 has a size of 39→40; the reward is mostly crafting currency, occasionally a chest containing an item from the highest closed map tier. Numbers in data.

### Map Keys
- **After level 40, a map is a key with affixes** (see "Hero Key"). The higher the key level, the stronger the mobs and the better the loot.
- **Progressing to the next level is like keys in WoW Mythic+.** Killing the boss on time increases the key level. The faster you complete it, the more jumps:
  - Completed within the limit → **+1**;
  - Completed noticeably faster → **+2**;
  - Completed very quickly → **+3**.
> PROPOSAL (agent): thresholds like in WoW: +1 within 5 minutes, +2 if ≥20% time remains, +3 if ≥40% time remains. Numbers in data.

### Hero Key
- **Each hero has one key.** Finishing in time raises its level (+1/+2/+3). **Failure (death or timeout) lowers it by −1.** The consolation reward still applies (see `maps.md`).
- **The first key (+1, i.e., map 41) is obtained at level 40.** Before that, regular maps follow the hero's level.
- **We display it as "Key +N"** (= map 40+N).
- **Affixes of the key are added automatically by level:** on +4 the first, on +7 the second, on +10 the third (like in WoW). The player does not choose them.
> PROPOSAL (agent): affix composition on each tier is fixed per week/season or randomized upon level acquisition — let's decide together with the list of affixes.
- **No ceiling:** the key grows without bound, the highest capped key is recorded in the profile records (see `account.md`).
- **The key can be manually reduced** via the «−1» button to return to a comfortable level.
- **At start, 4–6 key affixes.** The list and numbers are selected by the balance analyst and designer.

### Motivation
- **Legendary items drop only from keys +10 and above**; the best unique items are also tied to high-tier keys (see `items.md`).

### Deferred
- Modifiers that players enable manually before a run for a screen bonus — in 0.4+ along with elites.

## Open Questions
- [ ] The list of 4–6 key affixes and whether they are fixed per tier or randomized.
- [ ] Exact time thresholds for +2/+3 and size of experience scale after 40 (balance-analyst).
