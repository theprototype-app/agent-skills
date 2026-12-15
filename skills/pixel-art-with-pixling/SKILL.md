---
name: pixel-art-with-pixling
description: Renders deterministic pixel art (sprites, sprite sheets, 8-direction characters, tiles) with Pixling on the agent's machine and imports the sheet plus its spec into the session. Use when asked for pixel art or sprites and Python tools can run locally.
---

# Pixel art with Pixling

**Goal:** a deterministic sprite sheet (and its spec) rendered on your machine and imported into the session, ready to regenerate or vary.

## Setup
- `uv tool install pixling` (or `pip install pixling`; MIT). Run `pixling agent install .` in a scratch folder and read its `llms.txt` /
  docs for the spec format and the four styles.
- Work in a scratch folder; `cd` into it before running (Pixling fixes its output folder at start).

## Steps
1. From the brief: size (16/32/48/64), style, palette, directions (1/4/8), animations (idle, walk…), anchor.
2. Write the spec; render a FAST preview first (1 direction, idle) and show it.
3. Iterate on palette / proportions with the person; then render the full sheet (8 directions × clips can take a minute; say so).
4. Import: `import_asset` the PNG sheet + the spec JSON (`<name>.png` + `<name>.pixling.json`) into the Explorer folder "Generated", and place
   it (pixel-art filtering on) — *when available* (66-import, ships with the 56 release). Until then, tell the person where the files are and
   to drop them into the Explorer.
5. *When available* (roadmap 64 2D mode): make it a 2D sprite with a flipbook per clip.

## Pitfalls
- Same spec = same bytes: keep the spec with the sheet; change the spec, not the PNG.
- Big 8-direction full builds are slow; preview with 1 direction.
- Maps need scipy installed; sprites don't.
