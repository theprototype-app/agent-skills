---
name: math-explainer
description: Animates maths and physics ideas (equations, graphs, geometry, vectors) with Manim Community on the agent's machine, renders a transparent clip and brings it into the scene. Use for "explain this formula", "animate the maths", "3Blue1Brown-style", "show how the graph changes".
---

# Math explainer (Manim)

**Goal:** a short, correct animation of one idea (10-40 s), rendered as a transparent WebM that floats over the scene or a plain
MP4, previewed with the person, and brought into the session with the Python source kept beside it.

## Before you start
- Questions: the round in [questions.json](questions.json) (one AskUserQuestion call); skip what is already said. "Just do it":
  one idea, 15 s, transparent, maths typeset with LaTeX if present, otherwise plain text.
- Session: `status()` → `canEdit`; `list_scene` + `screenshot` if the clip belongs on a board or wall in the scene.
- **Detect what is installed** (don't install what is already there):
  `python3 --version` (3.11+), `python -m manim --version`, `ffmpeg -version`, `latex --version`, `dvisvgm --version`.
  `python -m manim checkhealth` sums it up (pipe `</dev/null` to it so it does not wait for a keypress).
- Install Manim Community (MIT) into a venv or a user-local env, never system-wide: [install.md](install.md). Tested 2026-10-25:
  `manim 0.22.0`, Python 3.12, PyAV 19 (Manim encodes through PyAV, which brings its own FFmpeg libraries).

## LaTeX is optional: say which mode you are in
- **With LaTeX** (`latex` and `dvisvgm` found): `MathTex(r"e^{i\pi} + 1 = 0")`, `Tex`, axis labels with `MathTex`.
- **Without:** use `Text` / `MarkupText` (Pango) with Unicode (`a² + b² = c²`, `√2`, `π r²`, `∫ f(x) dx`), `DecimalNumber`,
  `Axes(...)` without `add_coordinates` labels in TeX. Tell the person formulas will look plain and offer the LaTeX install
  ([install.md](install.md): TinyTeX, ~300 MB, user-local; ask before downloading it).

## Steps
1. **One idea per clip.** Write the beats in plain words first ("draw the triangle → squares grow on the legs → the formula writes
   on"), 3-6 beats, and show them. Use the brief's palette; white or light strokes read best over a 3D scene.
2. **Write the scene** (`explain.py`, one `Scene` class; template in [install.md](install.md)). Use `self.play(...)` per beat,
   `self.wait(0.5)` between ideas, `run_time` for pacing. Keep text ≥ 36 pt at 720p so it is readable on a screen in VR.
3. **Preview fast:** `python -m manim render -ql --format webm -t explain.py Explain` (480p15, seconds), or `-s` for the last frame
   as a PNG. Look at the last frame and one mid frame (`ffmpeg -c:v libvpx-vp9 -ss <t> -i … -frames:v 1 f.png`), fix, repeat.
4. **Final render** for the scene: `python -m manim render -r 1280,720 --frame_rate 30 --format webm -t -o explain-720 explain.py Explain`
   → transparent VP9 WebM (`ALPHA_MODE=1`). Opaque: `--format mp4` without `-t`. Note: `-t` alone writes a QuickTime RLE `.mov`
   (huge, for video editors only). Transparent WebM encoding is slow (~45 s for 3.5 s at 720p30 on a low-power handheld PC); preview at `-ql`.
5. **Scene-ready:** run it through media-convert if it must shrink or needs an H.264 fallback (MP4 has no alpha: render an opaque
   version with a background colour from the brief for that), plus a poster PNG of the final frame (`-s`).
6. **Bring it in** (below), `screenshot`, and show it.

## Bring it into the scene
- `import_asset` *when available* (roadmap 66, ships with the 56 release) once it accepts video, into the Explorer folder
  "Generated", together with `explain.py`. **Fallback:** give the full paths and ask the person to drag the files into the Explorer.
- A video screen in the scene / a sequencer clip: *when available*. Until then: the clip plays from the Explorer preview; the
  final-frame PNG (`-s`) dropped onto an object (a board made with `create_objects`, e.g. a 1.6 × 0.9 m plane) textures it, which
  is often all a lesson scene needs.

## Check your work
- The maths is right: re-read every formula and label against the source; numbers on axes match the function.
- Frames: nothing clipped at the edges at 16:9, text readable at the target size, the last frame holds the key result.
- Alpha: `ffprobe -v error -show_entries stream_tags=alpha_mode out.webm` says 1; a corner pixel decoded with `-c:v libvpx-vp9` is 0.

## Pitfalls
- `pip install manim` fails on Linux without a C compiler and Cairo/Pango headers (pycairo has no Linux wheels): use the
  conda-forge route in [install.md](install.md) instead of installing system packages.
- `MathTex` without LaTeX crashes the render; check first and fall back to `Text`.
- Manim caches partial movies in `media/`; after changing only colours, pass `--disable_caching` if the output looks stale.
- Default renders are 60 fps at `-qh`: for the scene 30 fps is enough and halves the file.
- Black background in the output: you forgot `-t`, or set `self.camera.background_color`.
