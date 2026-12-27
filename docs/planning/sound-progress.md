# Biome scores · 27.12.2026 · #65

The title loop stays in the menu. Each row remembers its previous selection
for the current session and excludes it on the next visit. Selection uses
renderer randomness only. Filenames below omit `public/audio/` and `.mp3`.

| Setting | Battle | Boss |
| --- | --- | --- |
| Temple | battle, limestone, sun-court | fallen-king, gold-altar |
| Crypt | corridors, ossuary, vault | boss, collector |

The existing battle and boss recordings remain in rotation. The other eight
are original OpenAI Sound instrumentals generated for this project without
reference recordings. Each 26-second source uses a three-second equal-power
overlap to form a 23-second loop. Mono 24 kHz MP3 at 40 kbps adds 924,448
bytes of audio. The production build measured 17,984,173 bytes (212 files).

Temple waves restore the low end and volume after exploration. In the crypt
the music recedes between rooms, grows with room progress and reaches full
strength at altar activation. The existing crypt ambience pans gently to a
random position on wave and room changes. Boss music starts on spawn.

# Night Audio · 24.12.2026

Plan completed. Three directions from [concept](../design/sound.md) were used.
Game effects and instrumental recordings were created in OpenAI Sound. Files are placed in `public/audio/`.

## What Changed

- 24 short recordings, including swing, hit, and roar variations. Repeated hits on crowds are merged. Three out of 14 simultaneous sounds are reserved for priority signals.
- Attacks and abilities of three heroes, enemies, warnings for four necromancer skills, phase change, potions, death, level-up, loot, and rewards.
- Buttons, inventory, and crafting. Volume is adjusted in the main menu and on pause. Starting levels — general 70%, effects 80%, music 35%, environment 40%.
- Two atmospheres (temple and crypt) and three musical loops (menu, battle, boss). Sound starts after the first interaction. A hidden tab pauses audio.
- After the first battle, volume and roar frequency were reduced, and hit variations were added. The sound button on pause was moved to the left corner so it doesn't cover the full-screen button.

## Checks

- `npm test` — 933 tests in 62 files. `npm run lint`, `npm run build`, and budget check passed. Vite warns about a large main JS file.
- Build size — 14.82 MB. After — 16,631,817 bytes, 194 files. 29 MP3 files take up 1,805,503 bytes. Target — under 18 MB.
- Chrome, isolated profile. Battle with warrior, volume retention after reload, zero signal at 0%, decoding all files, music and environment switching were verified.
- In a test of 100 simultaneous identical hits, only one sound was produced. After filling 11 regular voices, the attack warning played separately.
- PC screen 1024×600 and emulation 640×320 with touch control. Opening from menu and pause has been verified. Escape closes the regulators and leaves the game on pause.
- Attacks of all classes have been verified through tests. Necromancer signals have been verified via scene events. Full run to the boss, physical phone, and CrazyGames Preview were not tested.
