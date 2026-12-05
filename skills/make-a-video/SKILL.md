---
name: make-a-video
description: Renders title cards, lower thirds, explainers and trailers as MP4/WebM with HyperFrames (HTML to video) on the agent's machine and brings the clip into the scene. Use when asked to "make a video", "title card", "intro", "lower third", "trailer" or to add motion graphics over a scene recording.
---

# Make a video (HyperFrames)

**Goal:** a short, deterministic video file (same files = same frames) rendered on your machine, shown to the person, and brought
into the session as a scene-ready clip, with the project folder kept so the next edit is a one-line change.

## Before you start
- Questions: ask the round in [questions.json](questions.json) (one AskUserQuestion call); skip what the request or the scene brief
  (`brief.md`) already says. "Just make it": take the first option of each and say so.
- Session: `status()` → connected and `canEdit`? Look with `list_scene` + `screenshot` if the video is about the scene.
- Tools (check, don't assume): `node --version` ≥ 22, `ffmpeg -version`. HyperFrames is pre-1.0, so **pin the version**: this skill
  was tested with `hyperframes@0.8.196` (2026-10-25). Work in a scratch folder: `npm init -y && npm install hyperframes@0.8.196`,
  then run it as `npx hyperframes …`.
- `npx hyperframes doctor` → if Chrome is missing: `npx hyperframes browser ensure` (downloads Chrome Headless Shell to
  `~/.cache/hyperframes`, nothing system-wide). Docker, whisper, TTS and MusicGen are optional; don't install them unasked.
- Telemetry is on by default: `npx hyperframes telemetry disable` once, and export `HYPERFRAMES_NO_TELEMETRY=1` in your shell.
- Never run `hyperframes cloud`, `publish`, `auth` or `lambda`/`cloudrun` unless the person asks: they upload the project.

## Animation: CSS, WAAPI or three.js first, GSAP only by choice
HyperFrames' own examples use GSAP. GSAP is free to use but its licence is not open source and restricts some uses (e.g. tools
that compete with Webflow), so **default to CSS `@keyframes`, the Web Animations API or three.js**; use GSAP only if the person
picks it ("Other" in the questions, or they ask). Tested patterns for each are in [recipes.md](recipes.md). The rules that matter:
- No GSAP timeline means **`data-no-timeline` on every composition root AND on its host** in `index.html`; without it each render
  waits 45 s per scene and `check` reports `missing_timeline_registry`.
- Every element that shows over time: `class="clip"`, `data-start`, `data-duration` (seconds). The root's `data-duration` is the length.
- CSS: finite iterations, `animation-fill-mode: both`, offsets in `animation-delay`. WAAPI: `el.animate(…, {delay, fill: 'both'}).pause()`.
- three.js / canvas: draw only from `e.detail.time` in a `hf-seek` listener; no `requestAnimationFrame`, no clock, seeded random.
- **No network at render:** vendor three.js and fonts into `assets/` (root-relative paths); bundled fonts (Inter, Montserrat,
  Oswald, Roboto, …) resolve by name.

## Steps
1. **Plan in one line** per shot: what is on screen, for how long, the motion (e.g. "0-0.8 s title rises, 0.9 s accent bar grows").
   Keep it short: a title card 3-5 s, a lower third 4-6 s, a trailer 15-30 s. Default 1920×1080 at 30 fps; 1080×1920 for phones.
2. **Scaffold** by hand (copy the shape from [recipes.md](recipes.md)): `index.html` (root + variables) and one file per scene in
   `compositions/`, assets in `assets/`. Put text and colours in variables (`data-var-text`, `var(--accent)`) so a rename is a flag.
3. **Check**: `npx hyperframes check --json .` and fix every error. `npx hyperframes snapshot` (or `ffmpeg -ss <t> -i out.mp4
   -frames:v 1 f.png` after a draft render) and **look** at 3-4 moments: before the first motion, mid-motion, settled, the end.
4. **Render**:
   - Opaque clip: `npx hyperframes render . -o out/<name>.mp4` (H.264; `-q draft` while iterating).
   - Overlay with transparency (lower thirds, titles over the scene): `--format webm` (VP9 with alpha) or `--format mov` (ProRes 4444).
     Leave the root's background unset; an opaque fill kills the alpha.
   - `--variables '{"headline":"…"}'` re-renders with new text; `--batch rows.json` renders one file per row.
5. **Make it scene-ready**: the media-convert skill's "scene video" commands (VP9 WebM + H.264 MP4 fallback, size/fps caps for
   Quest and phones, a poster PNG). A HyperFrames MP4 is already H.264 1080p30; still cap it for Quest.
6. **Bring it in** (below), then `screenshot` the scene and show it.

## Bring it into the scene
- `import_file` *when available* once it accepts video, into the Explorer folder
  "Generated". **Fallback:** say where the file is (full path) and ask the person to drag it into the Explorer.
- A video screen in the scene / a clip on a sequencer track: *when available*. Until then the clip plays from the Explorer
  (double-click opens its preview), and its **poster PNG** dropped onto an object textures it (make a plane with `create_objects`
  first: e.g. 1.6 × 0.9 m for 16:9). Keep the HyperFrames project folder next to the render and say where it is.

## Recipe: scene frames as a layer
Titles and lower thirds over footage of the scene itself. Full example in [recipes.md](recipes.md).
1. Get frames of the scene: **Export video** *when available* (frame-exact MP4/WebM, PNG sequence with alpha).
   **Today:** Tools ▸ Recording… in the app records the viewport to a WebM in the Explorer; the person downloads it to you.
2. Normalise it (media-convert: constant 30 fps, keyframe every second, `-movflags +faststart`) into `assets/scene.mp4`.
3. Add it as `<video id="scene" class="clip" src="assets/scene.mp4" muted playsinline data-start="0">` filling the frame
   (`object-fit: cover`, `z-index: 1`), overlays above it; `data-has-audio="true"` instead of `muted` to keep its sound.
4. Render MP4, check, bring it back in as above. A PNG sequence with alpha (from Export video, when available) goes in the same way as an image sequence later.

## Check your work
- `check --json` clean; you looked at frames from the render, not only the source; duration and size match the plan
  (`ffprobe -v error -show_entries format=duration:stream=width,height,codec_name out.mp4`).
- Transparent output: decode a frame with `-c:v libvpx-vp9` and confirm the background is empty, not black.

## Pitfalls
- Missing `data-no-timeline` on the host: renders finish but take 45 s longer per scene and warn `sub_timeline_readiness_timeout`.
- `fill: 'both'` / `animation-fill-mode: both` missing: the element flashes its end state on frame 0.
- An end state that lands exactly on a clip's end is never drawn; end motion a little before `data-start + data-duration`.
- Fonts or scripts from a CDN: render may hang or differ. Copy them into `assets/`.
- Real-time recordings have variable frame rates and sparse keyframes; normalise before compositing (the render warns about it).
