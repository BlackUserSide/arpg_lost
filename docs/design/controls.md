# Controls

Status: approved (2026-10-26)

## Desktop
- WASD — movement, mouse — aiming.
- LMB — basic attack, RMB / Q / E — skills 1–3, 1 — life potion.
- For basic attacks of the mage and ranger, the cursor captures the visible enemy within 30 px from the edge of the body and holds it up to 50 px. Aiming directly at another enemy switches the target. The shot is aimed at the center of the target at the moment of firing, and thereafter the projectile flies without homing.
- F — boss altar, R / Esc — menu and pause (as currently).

## Mobile (designer's decision 2026-10-26)
- **Movement stick — floating:** appears where the finger touches the left half of the screen; released — disappears.
- **Right-side buttons:** a separate large button for basic attack + 3 skill buttons + a potion button = 5 buttons. On skill buttons — cooldown and resource deficit, on the potion — charges.
- **Basic attack:** holding the button — the hero attacks the nearest enemy (auto-aim).
- **Skills — tap = auto, hold and drag = manual:**
  - tap on a button — cast at the nearest enemy; if no enemies are nearby — move forward in the direction of movement / gaze;
  - hold and drag — manual aiming with a cursor (indicator) from the hero, released — cast in the selected direction.
- **Movement-skill (level, slide, teleport) on tap:** if the hero is moving — in the direction of the movement stick; if standing — level to the nearest enemy, slide and teleport — forward in the gaze direction.
- Other screens (hub, inventory, tree, crafting) — taps, as currently with mouse.

### Clarification (designer's decision 2026-10-26, after first build)
- **Manual aiming for slide and teleport** (clarified 2026-12-25). After releasing the button and passing the 22 px threshold, the range grows linearly from 15% to 100%. The maximum is reached at the screen edge or at 120 px from the touch start, whichever is closer in the direction of drag.
- **Cancel manual aiming:** lift finger from the button — the cursor disappears, no cast on release.
- **Auto-aim:** only enemies visible on screen.
- **Tap on the petal / teleport without enemies nearby:** forward at full range.
- **HUD layout on mobile** (bullets on the left top, buttons on the bottom right in an arc, herbs above them) — accepted as is, confirm with ZBT.
