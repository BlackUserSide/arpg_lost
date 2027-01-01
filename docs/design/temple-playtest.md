# Open temple first-play study

Observer only · [#149](https://github.com/BlackUserSide/arpg_lost/issues/149) · [comparison baseline](https://github.com/BlackUserSide/arpg_lost/blob/0e04054/docs/balance/temple-comparison.md)

Can a newcomer find the objective and decide when to stop fighting? The comparison used bots with known coordinates and scripted camera positions. Keep those samples separate from human runs.

## Before the session

Coordinate recruitment with [#50](https://github.com/BlackUserSide/arpg_lost/issues/50). Assign each newcomer to one first-play study. Prior campaign play, watching another session or seeing the route disqualifies a fresh start. The disposable temple profile cannot test campaign persistence or repeat play.

Rotate warrior, ranger and mage independently on desktop and physical touchscreen phones. Record the actual input and device. Keep the first attempt even if short. Accept the initial 2, 3 or 4 marks as drawn. Never reload to fill a group. Keep rehearsals, emulation and repeat attempts outside the primary sample.

1. Use the [isolated map 1 launch](temple-route.md) on a development machine (comparison game revision `091eb1b`). Run `npm run dev` and open `/?temple=warrior`, substituting the assigned class. On a trusted test network use `npm run dev -- --host <LAN-IP>` and open the printed LAN address with e.g. `/?temple=mage&touch=1` on the phone. Omit chapters. Keep instructions and developer tools out of view.
2. Copy the [CSV header](temple-playtest.csv) into a private sheet. Use anonymous IDs. Get permission before recording. Rehearse with a staff member. Capture the initial HUD count before the first kill. Reload for a fresh profile at handoff.
3. For exact original kills, set a non-pausing logpoint on the `this.summary = finishRun(...)` line in [RunScene](../../src/render/RunScene.ts) locally or via remote debugging. Log `this.run.temple.population - this.run.temple.remainingIds.length`. Check it fires at settlement during rehearsal. This matches [templeProgress](../../src/core/run/rewards.ts). Shards round down and cap. If the run is abandoned or no count is captured, use `unknown` and record the gap.

## During play

Say only **“Play as you normally would. You can stop at any time.”** Use the player's language. Stay silent throughout, including the first minute. If asked for directions, record the request and let the player decide. Give no hints about controls, marks, routes, the altar or rewards. Record any intervention and flag the attempt as assisted.

Use one row per participant. Use seconds from control handoff in the event log. Enter zero for observed absence, `unknown` for missing evidence and `NA` for events that cannot apply. Quote text containing commas in CSV.

| Record | Observable evidence |
|---|---|
| First objective | First sustained approach or attack and its time. Record any spontaneous words separately. Leave intent open if unclear. |
| Fork and marks | Note visible targets versus edge arrows, then each departure from a landmark with a visible marked enemy still alive. Count these passes, including deliberate skips. Track returns and remaining marks separately. Follow moving enemies. |
| Backtracking and locked visits | Count returns along a traversed path to a previous landmark and separate entries into the locked ring. Log the route and what happened next. Continuous waiting counts as one visit. |
| Converging pulls | Count episodes where two or more distinct groups pursue together. Note whether the player escapes, fights through, dies or stops. Flag ambiguous group origins. |
| Activation | Time the last marked death, first ring entry after unlock and successful summon. Count observed F presses or action taps, including failed attempts. Log position, lock state and response. If inputs are hidden, do not infer a press from waiting. |
| End | Record elapsed time, kills, win, defeat, voluntary stop or interruption, and the last phase reached. Note whether fighting continued after unlock and whether enemies were already pursuing. |

## After play

Ask **“What were you trying to do first?”** and **“How did you decide when to stop fighting?”** If play ended involuntarily, ask **“What happened at the end? What would you have done next?”** Ask what they noticed on screen only after the open answers. Preserve their words, including uncertainty. Do not infer a reward strategy from a kill count.

## Reporting

Group unassisted first attempts by input × class × initial marks. Show n for each combination, including empty cells, plus totals by input. List missing data and assisted sessions separately. Include losses and stops. Report counts over eligible observations, for example successful summons / players who unlocked, and deaths before unlock / all starts. Break out post-unlock combat and final kills by outcome.

Keep three sections separate in the report. Describe observed sequences with timestamps and anonymous IDs, then player explanations, then hypotheses and alternatives. Compare cue tracking before combat pressure with behavior during converging pulls. Distinguish reaching the unlocked ring but failing to interact from dying en route. Check whether repeated problems cluster on touch or in one class. Recommend a specific guidance change only with supporting observations and explanations. State where evidence is insufficient. Leave gameplay and balance unchanged.
