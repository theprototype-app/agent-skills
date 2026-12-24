---
name: shape-and-model
description: Shapes and models objects in a theprototype.app session with the geometry tools (set_geometry, create_lathe, create_tube, extrude_shape, edit_mesh, create_mesh, create_part). Use when asked to resize or reshape an object, turn a box into a cylinder, make a vase, bowl, column, rail, pipe, cable, sign, letter or floor plan, build a detailed hero object, add wear, relief, soft shading or draped cloth, build a parametric part from a recipe (a mug, a bolt, a bracket with holes), or extrude, inset, bevel or subdivide part of a mesh.
---

# Shape and model

**Goal:** the object the person asked for, in the right shape, built with the tool that keeps it editable, with
one undo step per request.

## Before you start
- `status`: you must be able to edit (a viewer is refused). On a host older than the geometry tools they are
  missing from the tool list: fall back to `create_objects` primitives and say so.
- `list_scene` for real uuids and sizes (the geometry block shows a shape's params).

## Two ways to build
Both are first-class. Choose by the request, and mix them in one scene.

| | simple | detailed |
|---|---|---|
| use it for | blockouts, quick edits, game pieces, many similar props, anything the person will keep reshaping | a hero object that is looked at up close: furniture, a machine, a plant, a character prop |
| how | `create_objects` primitives and the shape tools in the next table | `build_with_code`: one short program makes the whole model |
| asks the person | no | yes, before every run: say what the program builds |
| after | every part stays editable by its own numbers | edit as a mesh, or run a changed program again |

- "Make a table" in a blockout is five boxes. "Make a nice oak table" is the detailed way.
- Before the first program read [build-with-code.md](build-with-code.md): every helper, the limits and an example.
- `build_with_code` missing from the tool list, or the person says No: build it the simple way and say so.

**The loop for a detailed object**
1. **Main shape.** Real sizes in metres. Get the outline and proportions right before any detail.
2. **Parts.** What a maker would build: legs, rails, panels, cushions, each with thickness and a small bevel.
3. **Small details.** Seams, screws, gaps, handles, feet, with slight variation.
4. **Surfaces.** Two to five materials whose colour and roughness vary; then the finishing steps below.
5. **Look and fix.** `screenshot` with `view: "focus"` and `shading: "studio"` from the front, the side, the back and
   close up. Name what looks wrong, fix it, look again. Two or three rounds pay off.

## Finishing steps for any mesh
They work on objects that are already there, whichever way they were built.

| for | call |
|---|---|
| soft dark contact where parts meet | `set_look {action: "mesh_bake", to: "vertices"}` on the whole model; a mesh with few triangles: unwrap it, then `mesh_bake` with `around: true` (a map) |
| fine structure: cloth weave, wood grain, leather, hammered metal | `set_look {action: "relief", kind, scale}`, `scale` in metres |
| worn edges, dirt in corners, grime where it touches something | `set_look {action: "paint", rule: "edges" \| "cavity" \| "contact"}` with `uneven: 0.6` so it does not look like an outline |
| a blanket, tablecloth, towel or curtain with real folds | a flat mesh with 30 or more segments a side just above what it lies on, then `edit_shape {action: "drape"}`; `pins: "top"` hangs a curtain |

Shade last: moving a part does not update baked shading, and a second `to: "vertices"` run darkens it again (undo first).

## Pick the tool
| the person wants | tool |
|---|---|
| a different size or type of an existing object ("make it taller", "make that box round") | `set_geometry` (same uuid; never delete and recreate) |
| something round and turned: vase, bowl, bottle, column, lamp shade, chess piece | `create_lathe` with a `[[radius, height], …]` profile |
| something long along a path: rail, handrail, pipe, cable, tentacle | `create_tube` with a scene-space `path`, `radius` or `radii` |
| something flat and cut out: sign, letter, logo, floor plan, gear | `extrude_shape` with an outline, `holes`, `depth`, `bevel` |
| a change to part of a mesh: raise the top, inset a panel, bevel an edge | `edit_mesh` |
| a solid part with exact sizes, holes, bevels or a shell: mug, bolt, bracket, frame, table leg | `create_part` with a recipe (Parametric modelling module, see below) |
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

## Parametric parts (Parametric modelling module)
`create_part` builds a REAL object from a recipe; the recipe lives on the object and `set_geometry {uuid, recipe}`
rebuilds it in place (same uuid and transform). `what_can_you_do {recipe: "parametric-part"}` has the worked calls.
- Make: `create_part {name: "Mug", recipe: "…", position: [x, y, z]}` or `{template: "mug"}` (mug, bolt, pipe, frame,
  table leg, blank box). Its origin goes exactly at `position` (no floor drop); move it like any object.
- Recipes are Y-up. A shape, centred: `box w h d`, `sphere r`, `cyl r h [segments] [x|y|z]`, `cone r1 r2 h`,
  `torus R r` (flat), `pipe r-out r-in h`; any shape takes `at x y z` and `rot x y z` (degrees), also inside a
  boolean. Steps after `|`: `bevel w [segments]`, `shell t`, `inset w`, `cut|union|intersect <shape>`, `move`,
  `rotate`, `scale`, `mirror x|y|z`, `array n dx dy dz`, `subsurf n [crease]`, `unwrap`, `decimate keep`.
  Code with `( )` is raw Sculta script, which is Z-up.
- Change: `set_geometry {updates: [{uuid, recipe}]}`. `{uuid, parametric: "convert"}` makes a normal editable mesh (the
  recipe is kept), `"restore"` rebuilds it. `list_scene` shows each part's recipe. Exports (STEP, 3MF, STL) are the
  person's Inspector buttons. At play time a `setpartvalue` node (in the part's own graph) changes number N of its recipe.
- Switch a step off without losing it (module 1.3.0+): write `off` in front of it (`box 1 0.5 1 | off bevel 0.05 2`); remove `off` to bring it
  back. The person sees the same steps as cards in Inspector ▸ Model, with size handles in the viewport.
- An exploded view of a group (app 2.5.0+): `update_objects {uuid: <group>, spread: 2}` moves its parts apart from their
  centre, `0.5` pulls them in (0.1 to 10); one undo step, parts someone holds stay put.
- Check: the answer's `status` = triangles, `closed` or `NOT closed`, flat faces, size and world bounds. No screenshot needed
  for size or position. A bevel after a boolean can leave flat faces: bevel the shape before the `union`.
- Mesh booleans on scene objects (`edit_shape {action: "boolean"}`, app 2.5.0+) cut in the background. The first one may
  ask the person to load the official Mesh booleans module (closed results); the answer says which engine cut. If they
  say No, the built-in boolean still works: do not ask again in the same task.

| template | recipe |
|---|---|
| mug | `cyl 0.4 0.9 48 \| union torus 0.22 0.05 rot 90 0 0 at 0.45 0 0 \| cut cyl 0.35 0.9 48 at 0 0.08 0` |
| bolt | `cyl 0.18 0.12 6 \| bevel 0.01 \| move 0 0.56 0 \| union cyl 0.08 1 24` |
| pipe | `pipe 0.3 0.25 2 \| rotate 0 0 90` |
| frame | `box 1 1.4 0.06 \| cut box 0.8 1.2 0.2 \| bevel 0.01 2` |
| table leg | `cone 0.05 0.035 0.72 24 \| union box 0.14 0.06 0.14 at 0 0.33 0` |
| blank box | `box 1 1 1 \| bevel 0.02 2` |

## Check your work
- `screenshot` with `focus` on the object; compare its size with what is around it.
- A step that failed comes back as `warning: stopped at …`; the earlier steps stay applied, so fix the selection
  and send the rest, do not repeat the whole list.

## Pitfalls
- Rotate about a joint with `set_pivot`, never by moving the object to fake it: clips, Spin nodes and later
  `update_objects` rotations all turn about the pivot.
- `group_objects` puts the group's pivot in the middle of its parts. For an animal or anything that walks or
  stands, move it to the ground under its feet first (`set_pivot` `{updates: [{uuid, preset: "bottom"}]}` on
  the group): a walk places it by the pivot.
- After `edit_mesh` (or Edit Mesh / sculpting by a person) the object is hand-edited: `set_geometry` refuses
  without `force: true`, and with it the hand edits are lost. Ask before forcing on someone else's work.
- `edit_mesh` selections are in the object's own space; a scaled or rotated object still uses its local axes.
- `create_mesh` faces wind counter-clockwise seen from outside and are fanned from their first corner: keep
  them convex, or split them.
- Don't use `generate_mesh` for a simple turned or extruded shape: it costs credits and cannot be edited.
