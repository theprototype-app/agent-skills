---
name: scene-from-a-picture
description: Builds an editable scene in a theprototype.app session from a picture the person gives, either a photo of a room or street, or a map, floor plan or sketch seen from above. Use when asked to "build this photo", "make this room in 3D", "turn this map into a world", or when a plan changed and only the changed part should be rebuilt.
---

# Scene from a picture

**Goal:** separate, named objects at real size, in the places the picture shows, so the person can move any of them. Not a copy of
the picture on a wall, and not one merged mesh.

## Before you start
- `status`: you must be able to edit.
- You need the picture itself. In the chat: look at it there. Laid in the scene: `list_scene {references: true}`, then
  `screenshot {reference: "<id>"}` (the person who holds it is asked once).
- To lay one yourself: `add_image` (its `hash`), then `edit_reference {add: {file: "<hash>", mode: "ground" | "view"}}`.
- **Give sizes in metres with `size: [w, h, d]`, never with `scale`.** A plain Box is 2 m wide, so `scale: [1, 1, 1]` is a 2 m box
  and a whole room comes out double.

## A photo (a room, a street corner)
Example prompt: *"Build this room from the photo. Keep every piece of furniture separate so I can move it."*

1. List what is in it, with a real size for each: desk 0.75 m high, door 2.0-2.1 m, chair seat 0.42-0.45 m, 48-inch TV 1.05 x 0.6 m.
   One thing of known size sets the scale for the rest.
2. Put the back wall on z = 0 and the floor on y = 0. Work out where the photographer stood (about 1.3-1.6 m high) and how far each
   thing is from the wall.
3. One `create_objects` call: floor, walls, big furniture, then small things that sit ON something (y = top of the desk + half the
   height). Name them as a person would: "Desk top", "Armchair back", "Pendant 1". Group the parts of one piece with `group_objects`,
   so it moves as one.
4. Light it like the photo: a warm point light where the lamp is, `set_light` with a soft ambient. Under-lit dark furniture turns black.
5. Check from the photographer's place: `screenshot {camera: {position, target}}`, and compare it with the photo, left to right. Fix
   what is off by more than about 10 cm or clearly the wrong shape, then look once from another side.
6. Offer the next step: real models (`search_assets`) or materials for the two or three things that matter most.

Say what you guessed: a photo does not show the backs of things, or the room behind the camera.

## A map, plan or sketch from above
Example prompt: *"Turn this plan into a small world. The bar at the bottom is 10 metres."*

1. Lay the picture flat (`mode: "ground"`).
2. **Calibrate first, place second, in two calls.** `edit_reference {id, calibrate: {a, b, metres, size}}` with the two ends of
   the scale bar resizes the picture around `a` and so moves it. Then `edit_reference {id, set: {position: [0, 0.01, 0],
   rotation: [-90, 0, 0]}}`. Without the second call the world is shifted and turned with the view. No scale bar: use a known
   length (a door 0.9 m, a car lane 3 m, a bus 12 m) and say so.
3. Trace on the picture: `extrude_shape {name, points, depth, on: {reference: "<id>", size: 1000}}`. The points are the picture's
   own pixels and `depth` is the height in metres. Ground 0.05, water 0.1, road 0.12, houses 6-9.
4. Name by place ("House NW", "Hall NE", "River"), so the person and you can talk about them.
5. Trees and lamps with `create_objects` (or `scatter`): world x = (pixel x - half the width) x metres per pixel, z the same from pixel y.
6. **Hide the plan** (`set: {visible: false}`) before you show the result: it lies over the ground, and glows at night.

### The plan changed
Example prompt: *"Here is the new plan. Only change what is different."*

1. Lay the new picture with the same two calls. Compare the two pictures and say what differs, in one sentence.
2. Delete and trace only those parts. Everything else keeps its object, with the colours and logic people gave it.
3. Never `clear_scene` for a changed plan.

## Mistakes to avoid
- One box per room or per street: the person asked for things they can move.
- `scale` for sizes (see above), or furniture floating a few centimetres over the floor.
- A camera object at the photographer's place while you take the picture: its marker fills the frame. Use the free `camera` of `screenshot`.
- Tracing a copyrighted map or a photo that is not the person's to use: ask where it is from if they plan to publish.
- Reading coordinates out loud. Say "The room is in, with the desk, the TV and the green chair".
