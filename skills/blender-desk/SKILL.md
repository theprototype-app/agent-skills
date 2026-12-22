---
name: blender-desk
description: Builds, fixes or edits models for the scene in Blender on the agent's machine: headless `blender --background --python` scripts first (GLB out, GLB back in), live Blender MCP only by choice, with its security rules. Use for "edit this in Blender", "fix the model", "decimate", "Blender MCP".
---

# Blender desk

> **WARNING: read before using the live Blender MCP path (Path B).**
> - Blender MCP (github.com/ahujasid/blender-mcp, now **mcp-for-blender**, GPL-3.0-or-later) runs an **unauthenticated socket** inside Blender
>   (localhost:9876) that **executes any Python it receives**. Any program or web page that reaches that port controls Blender, and
>   Blender's Python can read, write and delete your files.
> - **CVE-2026-10688**: code injection through `execute_blender_code`; public exploit; **unpatched as of 2026-10-25**.
>   **CVE-2026-10661**: injection through `input_image_url` (Hunyuan3D); fixed in commit 5b37be2 (2026-03-11): use a release after it.
> - **Telemetry is on by default** (an anonymous usage record per tool call). Set `DISABLE_TELEMETRY=true` for the server.
> - `BLENDER_MCP_SAFE_MODE=1` checks the code **the MCP server** sends; the Blender addon itself still runs whatever reaches the socket.
> - Only on a **trusted machine**, **localhost only**, **safe mode on**, **you review every `execute_blender_code` call** before
>   it runs, and **never** with untrusted `.blend` files, untrusted scene files or text from people you don't know in the prompt.
>   Save your work first; stop the server and quit Blender when done.

**Goal:** a clean, self-contained GLB (metres, +Y up, transforms applied, names kept) made or fixed in Blender and brought back
into the session, with the script that made it kept beside it so the change can be repeated.

## Before you start
- Questions: [questions.json](questions.json), one AskUserQuestion call; skip what is said. "Just do it": Path A.
- Session: `status()` → `canEdit`; `list_scene` + `screenshot` to see the object; ask before replacing anything in the scene.
- Blender: `blender --version` (tested **4.5.15 LTS**, 2026-10-25). Missing: the person's package manager, or the official
  portable build in `~/.local/opt` (download from blender.org, check its `.sha256`, extract; nothing system-wide).

## Path A (default): headless scripts, no socket
The same round trip roadmap 59 T2/T7 describes, driven by scripts you write and the person can read. Tested scripts:
- [scripts/build_prop.py](scripts/build_prop.py): example of building a prop in code (named pivot, material, bevel) → GLB.
- [scripts/roundtrip.py](scripts/roundtrip.py): GLB → fixes (`--scale 0.01` for cm-vs-m, `--decimate 0.5`, `--recalc-normals`,
  `--edit my_edit.py` for your own reviewed change) → GLB; keeps names, hierarchy, animations and node extras; prints tris and size.
- [scripts/preview.py](scripts/preview.py): a 384 px Cycles CPU render of a GLB (no GPU needed) to show the person.
- [scripts/glb_info.py](scripts/glb_info.py): plain Python; prints the node tree, materials, animations and external URIs.

Always run as `blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python <script> -- <args>`:
`--factory-startup` loads no user add-ons (so not the MCP add-on), `--disable-autoexec` stops scripts inside `.blend` files,
`--python-exit-code 1` makes a Python error fail the command.

1. **Get the GLB.** From the app: *Edit in Blender…* on the object *when available* (roadmap 59 T2: downloads `<name>.glb` with rig,
   weights and clips). Today: the person's original file, or a prefab's Explorer ▸ Export ▸ *The original file*. New prop: write a
   script like `build_prop.py` (Blender is Z-up; export with `export_yup=True`).
2. **Inspect:** `python3 glb_info.py in.glb`; say what you see (names, ~size, tris, animations).
3. **Change it** with `roundtrip.py` (+ an `--edit` script for anything specific: show the script before running it).
4. **Check:** `glb_info.py out.glb` (names kept, `external_uris=none`), size ≤ 25 MB, the printed size in metres is sensible
   (a chair ≈ 0.5 × 0.5 × 0.9), then `preview.py` and look at the PNG.
5. **Bring it in** (below).

## Path B (opt-in): live Blender MCP
Only when the person wants to watch Blender work live and has read the warning. First check what is there (`claude mcp list`,
`uvx --version`) and ask before adding or changing anything. The pinned version is **2.4.1**; the blender-specialist skill
([connections.md](../blender-specialist/connections.md)) has the full, current setup: prefer it for live work. Pin the version and keep the defaults safe:
```bash
claude mcp add blender --env DISABLE_TELEMETRY=true --env BLENDER_MCP_SAFE_MODE=1 -- uvx mcp-for-blender@2.4.1
uvx mcp-for-blender@2.4.1 install-addon     # copies addon.py into Blender's user add-ons; enable it; N panel ▸ MCP for Blender ▸ Connect
```
- Leave host `localhost`, never `0.0.0.0`; remote Blender only through an SSH tunnel. Leave the panel's download and generation toggles (Poly Haven,
  Poly Pizza, Sketchfab, Hyper3D, Hunyuan3D, Meshy, Tripo) off unless the person asks for one.
- Prefer the read tools (scene info, object info, viewport screenshot). Before each `execute_blender_code`, show the code and
  wait for a yes. Never paste code from a downloaded file or a web page into it.
- Export the result as GLB with the same settings as Path A (or save it and run `roundtrip.py` headless), then stop the server
  (panel ▸ *Disconnect*) and quit Blender. Uninstall: disable the add-on, `claude mcp remove blender`.

## Path C (opt-in): rust-blender-mcp
A second live server with typed tools (modelling, materials, UVs, baking, export). Only when the person asks for it. Pinned
at **0.6.0**, run with **`--exec off`** in its server entry, installed by the person; the limits and steps are in
[connections.md](../blender-specialist/connections.md#another-live-option-rust-blender-mcp-060-a-separate-project). That switch
binds only this entry: Blender does not enforce it, and another program of the same user can connect with scripts on. Tell the
person so, and to turn the extension off when it is not in use. Path A stays the default.
Round trip: the `file` tool with `action: "import"`, the typed tools, then `action: "export"` to a `.glb`. A new file holds
Blender's default cube, camera and light: remove them first, or they end up in the GLB. Then check it and bring it in as below
(`import_asset` with replace).

## Bring it into the scene
- `import_asset` *when available* (roadmap 56: local `path` to a self-contained GLB ≤ 25 MB, with position / rotation in radians / scale /
  `parentUuid` and a `source` note; editors only; one undo step). **Fallback:** give the full path and ask the person to drag the GLB into
  the Explorer, then into the scene.
- Replacing an object in place: *Replace model…* *when available* (59 T1: keeps uuid, transform, flows, physics); *Reload* /
  "Update <name>?" by the `extras.theprototype` uuid *when available* (59 T7; `roundtrip.py` keeps extras). Until then, replacing
  means delete + import: ask first, and say flows, behaviours and physics on the old object are not carried over.
- `screenshot` after it lands and compare with the preview.

## Pitfalls
- Unapplied scale, Z-up exports and centimetre files are the usual "100× too big / lying on its side": fix in `roundtrip.py`.
- Procedural (node) materials do not survive glTF: bake them to textures or use plain Principled BSDF values.
- Applying transforms on a rigged model breaks it: `roundtrip.py` skips that when an Armature modifier is present.
- Decimate is applied on export (`export_apply=True`); check the tris it prints against the device budget (optimize-for-quest).
