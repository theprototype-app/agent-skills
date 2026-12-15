---
name: shape-and-model
description: Shapes and models objects in a theprototype.app session with the geometry tools (set_geometry, create_lathe, create_tube, extrude_shape, edit_mesh, create_mesh). Use when asked to resize or reshape an object, turn a box into a cylinder, make a vase, bowl, column, rail, pipe, cable, sign, letter or floor plan, or extrude, inset, bevel or subdivide part of a mesh.
---

# Shape and model

**Goal:** the object the person asked for, in the right shape, built with the tool that keeps it editable, with
one undo step per request.

## Before you start
- `status`: you must be able to edit (a viewer is refused). On a host older than the geometry tools they are
  missing from the tool list: fall back to `create_objects` primitives and say so.
- `list_scene` for real uuids and sizes (the geometry block shows a shape's params).

## Pick the tool
| the person wants | tool |
|---|---|
| a different size or type of an existing object ("make it taller", "make that box round") | `set_geometry` (same uuid; never delete and recreate) |
| something round and turned: vase, bowl, bottle, column, lamp shade, chess piece | `create_lathe` with a `[[radius, height], …]` profile |
| something long along a path: rail, handrail, pipe, cable, tentacle | `create_tube` with a scene-space `path`, `radius` or `radii` |
| something flat and cut out: sign, letter, logo, floor plan, gear | `extrude_shape` with an outline, `holes`, `depth`, `bevel` |
| a change to part of a mesh: raise the top, inset a panel, bevel an edge | `edit_mesh` |
| a shape none of these make | `create_mesh` with vertices and faces |
| a part that turns at a joint: a nodding head, a tilting lamp, a door on its hinge | `set_pivot` (`at` the joint), then rotate it |
| several parts that swing together about one point | `set_pivot` with `group: true` (`objects`, `at`), then rotate the returned `groupUuid` |

## Steps
1. Size from the scene: read nearby objects (a table top's height, a door's width) and use metres, Y up.
2. Lathe: start and end the profile at radius 0 to close it; 32-48 `segments` look round.
3. Tube: put the points where the rail should run (about 0.9 m above a stair's nosing); taper with `radii`.
4. Extrude: the outline is in x/y and stands upright facing +Z; rotate `[-1.5708, 0, 0]` to lay it flat.
5. edit_mesh: preview with `ops: []` first (one face for `normal: "up"` on a box), then send all the steps in
   ONE call. A step without its own `select` carries on with the previous step's selection (after an inset, the
   inner face), so `extrude → inset → extrude` makes a stepped top.
6. Later changes to a lathe, tube or extrusion go through `set_geometry` on the same uuid.

## Check your work
- `screenshot` with `focus` on the object; compare its size with what is around it.
- A step that failed comes back as `warning: stopped at …`; the earlier steps stay applied, so fix the selection
  and send the rest, do not repeat the whole list.

## Pitfalls
- Rotate about a joint with `set_pivot`, never by moving the object to fake it: clips, Spin nodes and later
  `update_objects` rotations all turn about the pivot.
- After `edit_mesh` (or Edit Mesh / sculpting by a person) the object is hand-edited: `set_geometry` refuses
  without `force: true`, and with it the hand edits are lost. Ask before forcing on someone else's work.
- `edit_mesh` selections are in the object's own space; a scaled or rotated object still uses its local axes.
- `create_mesh` faces wind counter-clockwise seen from outside and are fanned from their first corner: keep
  them convex, or split them.
- Don't use `generate_mesh` for a simple turned or extruded shape: it costs credits and cannot be edited.
