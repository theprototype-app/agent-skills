---
name: outdoor-scene
description: Builds a realistic outdoor place in theprototype.app in fixed steps - ground with real relief that props sit in, a forest from free scans, a fire, light shafts, mist and an evening look. Use when asked for a camp, forest, clearing, garden, trail or landscape that should look professional, or when things "look stuck on" a flat ground, a scene looks fake or plain, or the camp scene should be reused for a new place.
---

# Outdoor scene

**Goal:** a place where every prop belongs to the ground it stands on, that opens fast enough to share or film.

Do the steps in this order. Each one is checked with a picture from the SAME camera before the next one starts.

## What you need
- A session you may edit (`status`), an agent on this machine that may import files, and Node 20 or newer.
- The scripts: `cd scripts && npm install && node get-scans.cjs` (free CC0 scans from Poly Haven, about 186 MB).
- `scripts/scene.json` is the only file you edit for a new place: camera, sun, fire, clearing and the `[x, z, ...]` lists of trees,
  ferns, stones and branches. Copy it and use `SCENE=my-place.json`.

## Steps
1. **Camera first.** Fix one camera position and target. Everything is judged from there, and one low view close to the ground.
2. **Props.** Build or import them standing on y = 0, all in one group with a clear name ("Camp"). Real sizes in metres. Wood grain
   runs ALONG a log or a plank, and the cut ends get rings. Bevel edges. Real surfaces (`cc0`) on wood, stone and cloth.
3. **Contact map.** Save the scene, unzip the `.tpscene`, then `node contact.cjs session.json Camp`. It finds where the props touch
   the ground. Repeat this step whenever a prop moves.
4. **Ground.** `node ground.cjs`. It makes hollows and rises, bumps from the scan's own height picture, earth banked up against each
   prop, darker soil where things meet, loose leaves gathered at the edges, and grass. Import `out/ground.glb` at 0, 0, 0 and remove
   the flat ground.
5. **Forest and small things.** `node forest.cjs` places trees, ferns, stones, bark and branches ON the new ground. Import
   `trees.glb` and `nature.glb`.
6. **Distance.** Three depths: the forest edge, something behind it (a lake, a second row of trees), and a far shape (mountains).
   Mist between them is what makes it deep. A flat picture of mountains looks flat. Use a real terrain mesh.
7. **Light.** One low warm sun, a cool ambient, a warm lamp per flame. Values that worked for an evening: `look.json`.
8. **Air.** `node beams.cjs` (shafts along the sun, and mist cards) and `node fire.cjs` (flames). Import without shadows. Then
   particles: embers, smoke, dust, a few small fireflies.
9. **Look.** AO, a little bloom, one tone curve, a light vignette. Not contrast and saturation together: on some GPUs very dark
   pixels turn into white specks (seen on app 2.6.0).
10. **File.** Save, then OPEN the file in a fresh tab and look again. Check the time to open, the frame rate and the size.

## A new place from this one
| change | edit | run again |
|---|---|---|
| other props | the group in the scene | steps 3, 4, 5 |
| other soil | `ground.texture` (a Poly Haven texture name with a height picture), `ground.tile` | step 4 |
| other clearing or path | `clearing.at`, `clearing.r` | steps 4, 5 |
| trees elsewhere | `firs`, `birches`, `bushes`: `[x, z, scale, kind or turn]` | step 5 |
| other time of day | `sun` in `scene.json` AND the sun in the look | steps 7, 8 |

## Limits to plan for
- One import is at most 25 MB. `ground.leaves` and `ground.blades` are the first numbers to lower.
- **One mesh per surface.** A tree imported 24 times stores its pictures 24 times: a camp grew from 100 MB to 280 MB that way.
  `forest.cjs` already merges them.
- A scene file over 25 MB opens, and cannot be published or sent to peers. For a scene to share or for a headset, use the skill
  `optimize-for-quest` first.
- When you swap a part, check that the old one is gone (`list_scene`). Doubles look like blurry trees and wrong lamps.

## Say it honestly
The nature is scanned by people (Poly Haven, CC0, no credit needed). Do not present a scene made this way as "built by AI in N
minutes". Show a clock only for a build that was recorded in one go.

## Mistakes to avoid
- Props on a flat plane with a painted shadow. The eye sees it at once: relief, a bank of earth and litter at the edge fix it.
- Big, bright, green fireflies. Small, warm and few.
- Judging from one picture tool only: look at the opened file too.
