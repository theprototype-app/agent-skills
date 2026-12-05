---
name: blockout-level
description: Greyboxes a playable level with correct metrics, a main path, landmarks and a playtest pass. Use when asked to block out, greybox or lay out a level, map, arena or obby before art.
---

# Blockout a level

**Goal:** a playable greybox with correct scale, a clear main path, landmarks, and a playtest note: no art, no detail.

## Metrics (1 unit = 1 m; adjust to the game's player controller)
- Player height 1.8 m, capsule radius ~0.35 m; doors ≥ 1.0 m wide × 2.2 m high; corridors ≥ 2 m (3 m+ for multiplayer).
- Steps ≤ 0.3 m; ramps ≤ ~35°; check the controller's jump height and distance before placing gaps (keep gaps at ~70 % of max jump).
- Cover / walls 1.2 m (crouch) or 2+ m (full). Ceiling ≥ 3 m indoors.

## Steps
1. Read the brief; settle the loop (start → goal) and the size (a 2-minute route ≈ 60-150 m of path at walking speed).
2. Grid: snap on (1 m, or 0.5 m for detail). Use plain primitives in 2-3 neutral colours: floor, walls, interactables.
3. Main path first, then optional branches; mark start and goal with obvious colours.
4. Landmarks: one tall, visible shape per area so players can orient; check sightlines from the start.
5. Gameplay beats: place hazards / pickups / enemies as coloured placeholder boxes, named by role.
6. Physics: static colliders on floors and walls; nothing floating unless intended.
7. Playtest: walk the route in Play (*when available*: the playtest tool; otherwise ask the person to try it) and fix blocked paths, too-long
   jumps, dead ends.

## Check your work
- Top-down + player-eye screenshots; measure the critical gaps (measure tool); the route can be completed.

## Pitfalls
- Don't decorate yet; don't use imported art in a blockout.
- Don't scale primitives non-uniformly to hit sizes if a properly sized primitive is available (keeps colliders and textures sane).
