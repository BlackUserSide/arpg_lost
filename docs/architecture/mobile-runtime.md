# Mobile combat profile · #28

## What changed

On the test host, background loading of the Necromancer caused a frame of 85–103 ms in each of three runs. Phaser 4.2.1 uploads image data again when `Texture.setFilter` changes filtering. All eight extra uploads ran together in the loader completion callback. For single-sheet WebGL sprites, `RunScene` now binds through Phaser, updates the two sampler parameters and wrapper state, then restores the previous binding. Canvas and multi-source textures retain the Phaser path. Recheck this optimization on Phaser upgrades.

The same eight boss images now require **8 large WebGL uploads instead of 16**. No changes to the deferred atlas sets from #17 / PR #18. Floating labels start with their final style and reuse the next text or size redraw for colour changes. In the hit fixture this reduced synchronous Phaser text redraws from 1,654 to 837. Steady-state FPS was already near the host refresh rate.

## Measurements

Baseline `624b5a9` and the #28 changes used the same local Vite dev configuration, fresh Chrome 159 headless profiles, Windows, RTX 3070 via ANGLE D3D11 and a 165 Hz host. Chrome emulated an Android screen and viewport at 844×390, DPR 2, five touch points. No throttling. These measurements **cannot establish 60 FPS on a mid-range phone**. Audit #21 found one 78.8 ms interval in 600 frames. Its exact cause remains unknown.

Each cell gives before → after. FPS is 1,000 divided by mean requestAnimationFrame interval. Percentiles use nearest rank in milliseconds. Draws are mean WebGL draw calls per interval. The boss load row pools three 1.6 s samples (729 → 763 intervals). Other rows are single samples.

| Scenario | FPS | p95 | p99 | Max | Draws |
| --- | ---: | ---: | ---: | ---: | ---: |
| First wave | 160.3 → 159.7 | 6.2 → 6.2 | 6.2 → 7.0 | 54.6 → 54.4 | 148 → 148 |
| Second run wave | 165 → 165 | 6.2 → 6.2 | 6.2 → 6.3 | 6.2 → 6.3 | 149 → 148 |
| Third run wave | 165 → 165 | 6.2 → 6.2 | 6.2 → 6.2 | 6.2 → 6.3 | 149 → 148 |
| Dense group | 165 → 164.3 | 6.2 → 6.2 | 6.2 → 6.3 | 6.3 → 12.2 | 148 → 148 |
| Hit effects | 164 → 164 | 6.2 → 6.2 | 6.2 → 6.5 | 18.2 → 12.2 | 222 → 221 |
| Mass deaths | 165 → 165 | 6.2 → 6.2 | 6.2 → 6.3 | 6.2 → 6.5 | 159 → 159 |
| Boss load | 151.5 → 158.6 | 6.2 → 6.2 | 18.2 → 12.2 | 103.1 → 42.4 | 152 → 152 |
| Boss room entry | 159.6 → 158.6 | 6.2 → 6.2 | 6.3 → 6.3 | 42.4 → 48.4 | 149 → 149 |
| Boss and four minions | 164.5 → 165 | 6.2 → 6.2 | 6.2 → 6.3 | 18.2 → 6.7 | 151 → 151 |

Boss load maxima were 91.0 / 84.8 / 103.1 → 42.4 / 36.6 / 30.3 ms. First-load p99 alone rose from 12.2 to 17.9 ms. Across the three loads, 8 → 7 intervals exceeded the 16.67 ms budget. The initial wave still stalls. A separate CPU trace sampled shader program creation during that spike. Investigate on hardware before moving shader work into startup.

Cold navigation to populated camp took about 1,592 → 1,480 ms. Run scene entry took 1,310 / 194 / 194 → 1,174 / 199 / 165 ms. Scene polling resolution was 40 ms plus automation overhead. Resource Timing reported 3,069,696 encoded body bytes on first entry, 2,720,206 on repeat and 3,166,711 for boss loading on both versions. These counts include cached resources. The initial resource buffer was capped before camp. A separate post-change capture with an enlarged buffer recorded 28,330,066 dev resource bytes including modules and 1,022,458 bytes across 14 startup asset requests, matching the asset baseline from PR #18. No download savings are claimed.

After returning to camp, waiting 500 ms and requesting GC, JS heap in MiB was 11.81 / 11.75 / 12.17 → 11.80 / 11.73 / 12.14. Both ended about 0.35 MiB above their first return. Three short runs cannot rule out leaks. GPU memory, mobile process memory, thermal effects and long-session behaviour remain unmeasured.

## Reproduction and visual checks

1. Use an isolated profile and `npm run dev`. Disable the tutorial in that profile. Start the default warrior directly from camp with a repeatable random stream in the browser fixture (LCG seed 152, multiplier 1664525, increment 1013904223, modulo 2³²). Keep the normal fixed step. Set player invulnerability to 100 s. Record the first 1.7 s including the 11-mob wave.
2. In run one, replace the group with 12 zombies on a radius-120 ring around (600, 500), delay further waves and record 1.5 s. Dispatch 12 synthetic basic hit events every 100 ms for 6 s with every fourth hit critical. Count Text.updateText calls inside event handling. Set all mob life to zero on the sixth frame of a 1.4 s window.
3. Trigger the existing deferred boss request separately from room entry. Count texImage2D calls for images wider than 500 px. Once ready, advance to the boss room, position the hero at the altar, allow 1.1 s, then shorten the summoning delay and observe 8.4 s including Raise Dead. Repeat runs two and three with the opening wave and background request only. Return to camp between runs.
4. Check combat popups in EN, UK, DE and PL at 568×320, 640×360, 667×375, 740×360, 844×390, 915×412, 932×430, 1024×768 and desktop 1366×768. All 36 combinations passed canvas sizing and mobile skill target checks. Seven pooled label transitions matched reference canvas pixels per language, including colour-only changes and 14 px damage text. All 35 tested sprite textures had nearest filtering, including after simulated WebGL context restoration. See [combat labels](../screenshots/qa28-labels568.png) and [boss summons](../screenshots/qa28-boss844.png).

The fixtures accelerate progression and use synthetic hits. Full natural playthroughs, Canvas-only rendering, physical Android and iOS devices, production portal timing and slow-network recovery were not tested.
