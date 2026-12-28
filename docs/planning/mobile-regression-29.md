# Mobile regression · #29

Candidate `c37823f5d4e62cfd3212504f0ddb982e46658506` · 2026-12-28 · local Vite development build.

**Closed testing — proceed with a small supervised device cohort** after a smoke test of the actual gated build. No blocking failure reproduced in the checks below. Prioritize Android Chrome and iOS Safari on the first day. Stop expansion on lost progress, stuck input, inaccessible actions or an unrecoverable pause.

**Basic Launch — hold.** Physical performance, real interruptions and portal integration remain unverified. No deployment was performed.

## Coverage

Windows headless Chrome 159, isolated local storage. Set both screen and viewport in CSS pixels via Chrome DevTools Protocol. Mobile rows used Android UA, mobile metrics, DPR 2 and five touch points. Desktop used Windows UA, DPR 1 and zero touch points. No touch query override. No physical devices or Safari were available.

P means the specified assertions passed, F means failed and U means untested. Each P below includes a fresh navigation with a populated save (three classes and allocated warrior node w_b1 persisted), plus the six scene checks. Scenes were entered directly using the dev game handle and resized across mobile dimensions. Desktop used a separate navigation. Language was set through the game app. No claim of full playthroughs in each cell.

| Chrome configuration | EN | UK | DE | PL |
| --- | --- | --- | --- | --- |
| Phone 568×320 | P | P | P | P |
| Phone 640×360 | P | P | P | P |
| Phone 667×375 | P | P | P | P |
| Phone 740×360 | P | P | P | P |
| Phone 844×390 | P | P | P | P |
| Phone 915×412 | P | P | P | P |
| Phone 932×430 | P | P | P | P |
| Tablet 1024×768 | P | P | P | P |
| Desktop 1366×768 | P | P | P | P |
| Physical Android Chrome / iOS Safari | U | U | U | U |

216 scene samples across camp, creation, inventory, talents, supports and warrior run. Checked scene identity, locale, canvas and screen sizing, nonempty text, mobile Phaser text styles ≥14 px, camera zoom (0.65 phone, 1 tablet/desktop) and four attack/skill targets on touch (radius ≥20 and centers ≥20 from edges). Desktop had no touch buttons. A duplicate navigator language override threw in the desktop test harness. The game loaded, each document locale was checked and all 36 navigation checks ran separately without that override.

At 568×320 PL a scan of enabled rectangular/circular hit areas in the six base scenes found one short rectangle, the 568×38 passive header background that intercepts input. No undersized action identified in that scan. Custom gestures, effective overlapping regions, DOM targets, all modal states and pixel-level clipping across the matrix remain U. Desktop version and skill costs use 12 px in PL (open camp then start warrior and inspect HUD). This falls below a universal 14 px threshold. The [style guide](../design/ui-style.md) specifies the minimum for mobile and the task preserves desktop.

## Scenario checks

Only the listed configurations were exercised for each interaction. All omitted combinations are U. Coordinates refer to the landscape viewport. Fixtures used the local dev handle, direct scene transitions and state changes. They bypass combat difficulty and some navigation.

| Issue / scenario | Configuration | Result and reproduction |
| --- | --- | --- |
| #21 / #24 / #27 first session | EN 568×320 | P. Empty camp → tutorial CTA → suggested warrior name → submit via scene handler → populated camp and dungeon prompt. |
| #22 / #23 input and interruption | DE 568×320 | P. Start warrior, drag (85,230) to (136,230), hold attack and add first skill. Tutorial reached skill guidance. Cancel cleared both presses and stick. Rotate to 320×568 then back. Cover appeared and run stayed paused. Successful warrior skill cast U. [Combat](../screenshots/29-combat-de.jpg) |
| #22 / #24 other classes | PL 568×320 | P. Tap ranger and mage cards in separate creation sessions, confirm, start each from camp via play handler. Set life to 15 with invulnerability. Stick + attack + potion reduced charges from three to two and restored life for both. Drag second skill while moving and attacking. Ranger trap entered cooldown, releases cleared. Mage second-skill cast U. Separate mage drag from (525,189) to (420,175) triggered teleport cooldown. |
| #23 / #27 boss and victory | DE 844×390 | P. Resume warrior, zero wave timers and mob life, move to each open exit. Wait for boss assets, position at altar and queue interaction. Boss spawned. Zero mob life, observe won summary, loot and map 2 action. Tap camp. [Boss](../screenshots/29-boss-de.jpg) |
| #25 / #27 rewards | DE 568×320 | P. Follow loot prompt, tap first item (310,108), equip at (135,282). Boots persisted and stash went from four to three. [Item](../screenshots/29-item-de.jpg) |
| #26 / #27 talents and supports | DE then PL 568×320 | P. Follow talent prompt, return and finish tutorial. Open supports, select chain lightning and verify incompatibility explanation for warrior. Reload, open talents, tap connected node twice near (235,192). One point spent, w_b1 persisted. Compatible socketing and removal U. [Support](../screenshots/29-support-de.jpg) · [UK tree](../screenshots/29-passive-tree-uk.jpg) |
| #21 / #28 second run and defeat | PL 844×390 | P. Enter map 2 via camp, move, dispatch window blur and verify pause. Resume via handler, remove invulnerability and set life to zero. Death summary showed retry and camp. [Defeat](../screenshots/29-defeat-pl.jpg) |
| #21 bars, insets and embedding | PL | P for simulated sizing. Reduce 568×320 to 568×264, check combat controls and inventory canvas. Set 844×390 with 32 px left/right and 14 bottom insets. Rightmost attack center (737,323). Same-origin 640×360 iframe loaded camp with 576×346 usable canvas. Real browser chrome and portal U. |

## Performance and remaining gates

Map 2 warrior opening wave, PL 844×390, invulnerability and no throttling. After moving and releasing the stick, record 300 consecutive requestAnimationFrame intervals. Nine mobs at sample end. Mean rate 165.0 FPS, nearest-rank p95/p99/max 6.2/6.2/6.2 ms, zero intervals above 16.67 ms. This short host sample excludes loading. It cannot establish sustained mobile FPS or rule out the [previously observed startup stalls](../architecture/mobile-runtime.md). Boss-load traces, long-session memory and thermal performance were not repeated.

Targeted Vitest run passed 206 tests in 21 files under src/render, src/core/run, src/core/supports and src/core/passives. #21 remains open. Its checklist supplied the baseline scope. #22–28 were closed on GitHub. No complete historical #21 result table was available in the issue comments.

Before wider rollout, test natural runs for all classes on hardware, name entry with software keyboard, precise aiming, simultaneous release, background/lock and audio recovery, notch and browser bars, inventory overflow, support swapping and long translations. For Basic Launch also verify CrazyGames Preview embedding, initial download, SDK load/gameplay events and persistence across reloads. No physical-device or production-portal verdict follows from these local checks.
