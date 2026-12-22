---
name: dress-a-scene
description: Makes objects and scenes in a theprototype.app session look finished with the look tools (set_material, create_shader, set_post, uv_unwrap, set_uv). Use when asked for materials, textures, glass, metal, glow, a shader, a mood or film look, several styles to switch between, morning / noon / night, post effects, or when a texture smears or needs tiling.
---

# Dress a scene

**Goal:** the look the person asked for, on the objects they meant, with one undo step per request and no surprise
to the rest of the session.

## Before you start
- `status`: you must be able to edit (a viewer is refused). On a host older than these tools they are missing from
  the tool list: use `update_objects` colours and say what you could not do.
- `list_materials` before you change anything: names, slots, which maps, which objects wear a shader.

## Pick the tool
| the person wants | tool |
|---|---|
| a colour, a finish, shiny, matte, see-through, glass, metal | `set_material` |
| a real texture | `set_material` `cc0` by name first, or `maps` with a library hash or https URL |
| a texture repeated or shifted | `set_uv` `tiling` / `offset` |
| a texture that smears on a model | `uv_unwrap` (`smart`), then `set_uv` |
| an image on one side only | `set_material` `faces` + `set_uv` `faces` |
| glow that pulses, stripes, a rim light, anything a material cannot do | `create_shader` (read `describe_shader_nodes`) |
| something a game changes at run time | a float in the shader + a `setuniform` flow node |
| a mood for the whole scene | `set_post` (asks the host) |
| a texture no library or CC0 set has: wood-ish noise, a checker, stripes, a sign, a label | `add_image` `canvas` → its `hash` into `maps` |
| an image you made or have locally | `add_image` `data` (base64) → its `hash` |
| worn edges, rust, dirt in corners, snow or dust on top (app 2.5.0+) | `paint_by_rule` (connector: `set_look {action: "paint"}`): `rule` edges / cavity / top, `color` (or `channel` + `value`), `width` m, `opacity`; a shared material answers `shared` |

## Steps
1. Batch: all the objects that share a look go in ONE `set_material` call, so it is one undo step.
2. Maps: a URL must be https and CORS-enabled. Never pass a bare file name. If a URL is refused, try `cc0` or tell
   the person why; do not retry the same URL.
3. Glass needs `"type": "MeshPhysicalMaterial"` and `params` `{transmission, ior}`.
4. Shader: fix what `errors` names and send it again; nothing was written. Keep the `uniforms` from the result:
   `u_<nodeId>_<param>` is what `setuniform` drives. Floats only.
5. An object wearing a shader refuses `set_material`: use `edit_shader`, or `assign_shader` with `null` first.
6. Scene-wide (`set_post`, `create_post_graph`, `create_shader` `scene: true`): the first call returns `needsConfirm`.
   Tell the person the host was asked, in plain words, then repeat the call with `confirmId` and `wait: 30`.
   If the answer is `denied`, stop and say so. Do not ask again with a smaller change.
7. Look at the result with `screenshot` when the look is the point of the request.

## One scene in several styles
Example prompt: *"Show this village in three styles: sunny plaster, lantern night and painted. I want to switch between them."*

1. Group what changes (`group_objects`). For each style: `set_sky`, `set_light`, one `set_material` per kind of part.
2. Save both halves under the SAME name: `update_objects {updates: [{uuid: <group>, set: {"variants.save": "Sunlit"}}]}` keeps the
   objects' look, `set_sky {saveLook: "Sunlit"}` keeps sky and light.
3. Switch: `update_objects … set: {variants: "Sunlit"}` and `set_sky {preset: "Sunlit"}`. Switch back to the first one and look
   before you say it works.

## Morning, noon and night
Example prompt: *"Show this place in the morning, at noon and at night, and keep all three so I can switch."*

| | sky | sun | ambient |
|---|---|---|---|
| morning | `hdri {name: "clearsky", intensity: 0.3}` | `#ffb066`, 3.2, direction `[-1, -0.3, -0.25]` | 0.25 |
| noon | `hdri {name: "clearsky", intensity: 0.5}` | white, 2.6, direction `[-0.15, -1, -0.2]` | 0.3 |
| night | `preset: "night"` | moon `#9fb4ff`, 1.2, direction `[0.6, -0.7, -0.3]` | `#6f84c8`, 1.6 |

- A sky image lights the scene too. At full intensity morning and noon look the same: turn it down so the sun makes the difference.
- `preset: "night"` alone is almost black. Add the bluish ambient above, then a few warm lamps (a post, a glowing ball, a point light).
- `shadowQuality: "far"` for long morning shadows over a large place.
- `saveLook` after each. A look keeps the sky and the light, NOT lamps: they stay lit by day, so hide them or say so.
- The sun's direction here is a look, not a real date and place. Do not call it a sunlight study.

## Mistakes to avoid
- Images are re-encoded on the way in (only pixels survive) and capped at 16 MB / 4096 px; an https image must allow
  other origins (CORS). A local-network address is refused, also after a redirect.
- Post effects when one object was asked for. A glow on a sign is emissive on the sign, not bloom on the scene.
- A second call for each object: that is many undo steps.
- Adding a shader for what `set_material` already does.
- Reading a uuid or a hash out loud in a voice conversation. Say what changed.
