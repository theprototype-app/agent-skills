---
name: build-a-toolbox
description: Designs a small floating toolbox panel so a tool on the agent's machine (CLI, Python package, Blender, Pixling, ImageMagick) can be used from a theprototype.app session. Use when asked for "a panel", "sliders" or "a toolbox" for a local tool or generator.
---

# Build a toolbox for a local tool

**Goal:** the person gets a small floating window in the session with the few controls that matter, a live preview, and one button that
puts the result into the scene; you run the tool on your machine.

## Check what the app supports
- *When available* (roadmap 67 "Agent panels"): open a declared panel (JSON spec) and receive its events. Look for a panel tool in
  `tools()` / the MCP tool list (e.g. `panels` with `action: "open"` or `"update"`). If it exists, read its schema and follow it exactly; the spec below is
  only a sketch.
- *Until then:* run the same flow in chat: list the controls as a short numbered menu with defaults, take changes as replies, and
  `import_asset` (*when available*; else describe how to drop the file) the result.

## Design the panel (keep it small)
1. **Pick 3-7 controls**: the parameters people actually change. Everything else gets a sensible default and stays hidden.
2. **Order by impact**: what changes the result most goes first. Group under at most 2-3 sections.
3. **Choose the right control**: slider for ranges (with unit), select for 3-8 choices, toggle for on/off, colour for colours, text only for names / prompts.
4. **Preview**: an image (or sprite sheet) that updates after changes; debounce ~300 ms; show progress for anything over a second.
5. **One primary button** ("Add to scene" / "Render") + optional secondary ("Variants", "Reset").
6. **Status line**: what the tool is doing, errors in plain words with the fix.

Sketch (for orientation; the real schema comes from the app when panels ship):
```json
{ "title": "Pixel sprite", "tool": "pixling",
  "sections": [ { "label": "Sprite", "controls": [
      { "id": "size", "type": "select", "label": "Size", "options": [16, 32, 48, 64], "value": 32 },
      { "id": "dirs", "type": "select", "label": "Directions", "options": [1, 4, 8], "value": 8 },
      { "id": "palette", "type": "select", "label": "Palette", "options": ["meadow", "dusk", "snow"], "value": "meadow" } ] } ],
  "preview": { "type": "image", "pixelated": true },
  "actions": [ { "id": "add", "label": "Add to scene", "primary": true } ] }
```

## Run it
- On each change: render a FAST preview (1 direction, small), patch the preview. On the primary button: the full render, then
  `import_asset` the result + its spec (so it can be regenerated), placed in the scene; one action-log line.
- Validate inputs on your side too; never run a free-form command typed into a panel field.

## Pitfalls
- No password / token fields, ever; keep credentials in your own environment.
- Don't mirror every CLI flag; a toolbox is the 20 % people use.
- Only you (the agent that owns the panel) execute; other people in the session can ask, not run.
- Close panels you no longer need; the app caps how many agent panels are open.
