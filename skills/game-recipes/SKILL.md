---
name: game-recipes
description: Ready-made wiring for the game rules people ask for most — collect the gems, a race with a timer, a button that opens a door, a physics rig — and the check that proves each one works. Use when asked to "make a game", "add pickups", "make the door open", "add a timer / score", or when a game "does nothing" in Play.
---

# Game recipes

**Goal:** the rule works in Play for every player, `validate_scene` is clean, and a `playtest` shows it firing.

## Before you start
- `status`: you can edit (a viewer can only look) and nobody is in Play mid-round you would break.
- `list_scene` for real uuids; `history {action: "checkpoint", name: "before game"}` so one call can take it all back.
- `describe_node_types` for the nodes a recipe names, before wiring edges (sockets have exact names).

## The rules every recipe follows
- **An action runs only from an event.** Kit actions, Set Game State, Travel, Spawn, Visibility through a latch … do
  nothing unless something upstream FIRES (On Click, On Grab, On Enter, a key, On Game State). Firing an action node
  directly does nothing — in a playtest too. Say so when asked.
- **On Click → Object Selector, never the other way.** An object's OWN graph needs no selector at all (its nodes act on
  that object). In the scene graph, wire the selector OUT of the click. A selector wired INTO an On Click is the most
  common reason "clicking does nothing"; `validate_scene` calls it `reversed-selector`.
- **Game Start never fires.** For "when the game starts", use On Game State (playing).
- **Never start the simulation from the agent.** Physics runs when a person presses Play (or `simOnPlay`); set bodies
  up with `set_physics`, test with `playtest`.
- **Each recipe ends with the check:** `validate_scene` (no errors), then `playtest` the steps a player would take,
  then read `fired` and the HUD values. If something did not fire, `inspect_runtime {node}` says why.

## Recipe: collect the gems
1. Per gem, in the gem's own graph: On Click → Latch (set) → Not → Visibility (on). The gem hides when collected.
   (Touch pickups: use the gem's `on.load` behaviour / an On Enter sensor until the kit's touch pickups land.)
2. Score: the same On Click → Counter (pulse); Counter → HUD Text bound to a `score` element.
3. Check: `playtest {steps: [{walk: <gem 1>}, {click: <gem 1>}, …]}` — every gem's `onclick` is in `fired`, the score
   HUD value equals the number of gems.

## Recipe: a button opens a door
1. In the BUTTON's graph: On Click → Latch (toggle) → Not → Visibility with `target: <door uuid>` (Set Color and Spin
   take a `target` too). No selector chain needed.
2. Or animate it: give the door a pivot at its hinge (`set_pivot`) and play a clip from the latch.
3. Check: `playtest` clicks the button; the door's Visibility node is in `fired`.

## Recipe: a race with a timer
1. A start line (an On Enter sensor) → Set Game State (playing); a finish line → Set Game State (over, outcome win).
2. HUD Timer bound to a `time` element, started by On Game State (playing).
3. Check: `playtest` walks from the start through the finish; `game.after.state` is `over`.

## Recipe: a physics rig
1. Bodies with `set_physics` (dynamic / kinematic / fixed); joints with `create_joints` and their anchors at the real
   hinge points; `contacts: false` between parts that touch at rest, or the rig jitters apart.
2. Check: `validate_scene`, then ask the person to press Play (you never start the sim) and watch with `screenshot`.

## Recipes: a room that feels alive (app 1.64+; older apps: say these nodes are not there yet)
Each is ONE `create_flow_nodes` call in the object's OWN graph (its nodes act on it — no selector). Every one is the
same for every player (shared clock + replicated pulses), so nobody has to press Play to make them agree.
- **A door that swings:** On Click → `rotateto` (`toggle` input) with `angle: 90, axis: "y", pivot: "left"`. The
  pivot is a FACE of the door (its hinge edge) — no `set_pivot` needed. Opens by itself: a boolean into `open`.
- **A lamp you switch:** On Click → `lightswitch` (`toggle`), `fade: 0.4`. Put it on the lamp model that holds the
  light; glowing parts dim with it. Dimmer: a Slider → `lightintensity.level`. Party: `lightcycle` (`mode: "list"`).
- **An aquarium with fish:** per fish `ambientanimal` with `ground: false`, the tank's selector into `area`,
  `rest: 0.2`, `speed: 0.3`; animals on land keep `ground: true`, `lookRadius` makes them watch players, `fleeRadius`
  makes them shy. Copies with `seed: 0` never move in step.
- **A flag in the wind / plants:** `windsway` — flag: `mode: "flag", anchor: "left"`; plant: `mode: "plant",
  anchor: "bottom", strength: 0.2`. It adds to Body Wave / Jiggle on the same object.
- **Real cloth (app 2.7+; on an older app use `windsway`):** `create_objects` with primitive `"Flag"` or `"Curtain"`, then
  `update_objects` `cloth.*`: `fabric` (silk, cotton, canvas, leather, rubber) first, then `pin` (which edge holds it;
  `"none"` falls and lies on what is under it), `gather` for a curtain's folds, `to` + `bone` for a cape. Any plain
  Plane becomes cloth the same way. It moves in the scene's wind: no wind, no waving. It pushes nothing.
- **Ropes and chains (app 2.7+):** `create_objects` `"Rope"` or `"Chain"`, then `rope.start` / `rope.end` = the uuids it is
  tied to, `rope.length` a little longer than the gap so it sags. `rope.load: true` makes it carry weight, only while
  the simulation runs. Many cables: `rope.still: true` costs nothing. Winch: a tween into `ropelength` on the rope.
- **Water that flows:** the Water material preset (`set_material`) + `waterflow` (`speed`, `direction`).
- **A sit-down sofa:** a flat, invisible box per cushion, each with `sitspot` (`facing` = the cushion's front). The
  person clicks it in Play (or with the VR trigger) to sit; a move key stands them up. You cannot sit for them.
- **A doorbell that feels pressable:** on the button `highlight` (leave `on` unwired: it glows under the person's
  laser / crosshair), and On Click → `pressbutton` (`trigger`; `axis: "-z"` on a wall) and → Sound (`trigger`).
- **A mug you can pick up:** `grabbable` (`release: "stay"`, or `"return"` to glide home) — no physics needed.
- **A sign that sways / a bell you ring:** `oscillate` (`pivot: "top"`); a bell: On Click → `oscillate.trigger` with
  `damping: 3` so each ring dies away.
- **Check:** `validate_scene`; `playtest` a click on the door / lamp / button and see the node in `fired`;
  `inspect_runtime {node}` on a tween or swing shows where it is. Then ask the person to look (and to sit, for the sofa).

## Recipe: a character waves (app 2.5.0+)
`animate_parts {action: "motion", object, clip: "Wave", keys: [{t: 0, joints: {rightUpperArm: "up out"}},
{t: 0.3, joints: {rightLowerArm: [0, 0, 30]}}, {t: 0.6, joints: {rightLowerArm: [0, 0, -30]}}]}`: joint words as in a
pose, `ease` smooth by default (linear, ease-in, ease-out, stepped), at most 40 keys and 20 s. A second call on the same
clip changes only the keys at the times it names; `reset: true` starts again. Wire **On Play start -> Play Animation**
if it should play in a game.

## Check your work
- `validate_scene` → `ok: true`, or only warnings you can explain.
- `playtest` → the events you expect in `fired`, the HUD values right, `errors` empty.
- `logs` → no new errors.
- Wrong? `history {action: "restore", name: "before game"}` (the host may be asked to allow it).

## Pitfalls
- A playtest runs in YOUR page's Play only; people in the session see the replicated results (a collected gem hides
  for them too), not your walk.
- On claude.ai there is no playtest (you act in the person's own tab): validate, inspect, then ask them to try it.
- Clicks in Play need the scene's interaction set to click (`validate_scene` says `clicks-off`).
