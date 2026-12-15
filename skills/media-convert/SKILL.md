---
name: media-convert
description: Turns any video or audio into scene-ready files with native FFmpeg (VP9/AV1 WebM + H.264 fallback, Opus, Quest and phone caps, loudness, posters, GIF/WebP loops) and masters app recordings. Use for "convert", "compress", "play this in the scene", "normalise the audio", "make a GIF".
---

# Media convert (FFmpeg)

**Goal:** the person's file, or one another skill rendered, turned into the smallest file that plays well everywhere the scene
runs, with the exact command you ran shown, so they can run it again. Every command here is in [commands.md](commands.md),
tested with FFmpeg 7.1 on 2026-10-25.

## Before you start
- `ffmpeg -version` and `ffmpeg -hide_banner -encoders | grep -E 'libvpx-vp9|libsvtav1|libx264|libopus|libwebp'`. If FFmpeg is
  missing, use the OS package manager the person already uses (brew / winget / apt) or a static build in `~/.local/bin`; do
  not touch system packages without asking. AV1 needs `libsvtav1` (or `libaom-av1`); skip AV1 if it is absent.
- Questions: the round in [questions.json](questions.json) (one AskUserQuestion call); skip what the request or `brief.md`
  (devices) already says. "Just do it": scene clip, all devices, keep audio normalised.
- **Probe first** and say what you found (size, codec, resolution, fps, alpha, audio, duration):
  `ffprobe -v error -show_entries format=duration,size:stream=codec_type,codec_name,width,height,avg_frame_rate,pix_fmt:stream_tags=alpha_mode -of compact in.ext`
- Work on copies in a scratch folder; never overwrite the original.

## Targets (pick by device; the brief's devices decide)

| Target | Long side | fps | Video | Audio |
|---|---|---|---|---|
| Desktop scene clip | ≤ 1920 | 30 (60 only for fast motion) | VP9 WebM CRF 32 + H.264 MP4 CRF 23, maxrate 6M | Opus 128k / AAC 128k |
| Quest + phones | ≤ 1280 | 30 | VP9 CRF 34 capped 2.5M + H.264 CRF 25 maxrate 2.5M | Opus 96k / AAC 96k |
| Optional smaller | as above | 30 | AV1 (SVT-AV1 CRF 38): about a third smaller in our test; keep the H.264 fallback (older iPhones lack AV1) | Opus |
| Overlay with alpha | as above | 30 | VP9 `yuva420p` WebM (no alpha in MP4; Safari: use the poster or a version without alpha) | none |
| Sound for the scene | — | — | — | Ogg Opus 96k 48 kHz (+ AAC m4a fallback); **mono** for positional sounds |
| Loop / sticker | ≤ 480-720 | 15-20 | animated WebP (smaller, alpha) or GIF (palette) | none |

- **Size budget:** an Explorer item is capped at **25 MB**, and the file goes to every peer who uses it: aim for under ~10 MB per
  clip on Quest/phones. Over budget: lower the long side, then fps, then raise CRF by 2, in that order; cut the length last.
- Always `-pix_fmt yuv420p` (or `yuva420p` for alpha), a keyframe every 2 s (`-g 60` at 30 fps), `-movflags +faststart` on MP4.
- The long-side cap works for landscape and portrait: `scale=w=if(gte(iw\,ih)\,min(1280\,iw)\,-2):h=if(gte(iw\,ih)\,-2\,min(1280\,ih))`.

## Steps
1. Probe, pick the target(s), say the plan in one line ("1280p30 VP9 + H.264, Opus, poster; about 1 MB per 8 s").
2. Run the commands from [commands.md](commands.md); show each one you ran in the reply, with real paths.
3. **Loudness:** in-scene dialogue and music to **-16 LUFS, -1.5 dBTP** (two-pass `loudnorm`); shares to -14 LUFS, -1 dBTP;
   short SFX: leave them, or peak-normalise. Verify with `ebur128`.
4. **Poster:** one frame as PNG (and WebP) at the clip's size: from a chosen second, or `thumbnail=90` to let FFmpeg pick.
5. Check the outputs (below), then bring them in.

## Bring it into the scene
- `import_asset` *when available* (roadmap 66, ships with the 56 release) once it accepts video and audio, into the Explorer folder
  "Generated". **Fallback:** list the output files with full paths and ask the person to drag them into the Explorer.
- Audio: an Explorer audio item plugs in where sound is used (sound flow nodes; a module device such as a sampler pad takes a drop).
- Video on a screen in the scene or on a sequencer track: *when available*. Until then it plays from the Explorer preview, and the
  poster PNG dropped onto an object textures it.

## Mastering the app's recordings
Tools ▸ Recording… saves a WebM (variable frame rate, the viewport's size). *When available*, roadmap 65 Export video gives
frame-exact MP4/WebM and PNG sequences with alpha. To share either: trim (`-ss A -to B` before `-i`), constant fps, H.264 CRF 18,
fades in and out, loudness to -14 LUFS, faststart; plus a 9:16 crop for phones and a GIF/WebP loop for chats. Commands:
[commands.md](commands.md) "Master a recording". Feeding a recording into HyperFrames (make-a-video): normalise it first.

## Check your work
- `ffprobe` each output: codec, size, fps, duration match the plan; alpha files show `ALPHA_MODE=1`, and a corner pixel decoded with
  `-c:v libvpx-vp9` has alpha 0.
- Look at the poster and one mid frame. Loudness: `ffmpeg -i out -af ebur128=peak=true -f null -` shows the target I.
- Report: each file, its size, what it is for, and the size saved against the original.

## Pitfalls
- Decoding a VP9 alpha WebM with FFmpeg's default decoder drops the alpha: put `-c:v libvpx-vp9` **before** `-i`.
- `-b:v 0 -crf N` is pure quality mode for VP9; `-crf N -b:v 2500k` is a cap. Forgetting `-row-mt 1` makes VP9 several times slower.
- Opus is always 48 kHz; resample with `-ar 48000` after `loudnorm` (it upsamples internally).
- Fade-out start must be a number (`st=7.6`), not an expression: compute it first.
- `libwebp_anim -compression_level 6` is ~20× slower than 4 for a few percent; use 4.
- Re-encoding a re-encode loses quality: always start from the original or the app's export.
