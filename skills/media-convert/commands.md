# FFmpeg commands (tested with FFmpeg 7.1.1, 2026-10-25)

Replace `in.mp4` and the output names. `L1920` / `L1280` are the long-side caps; set them once in the shell:
```bash
L1920='scale=w=if(gte(iw\,ih)\,min(1920\,iw)\,-2):h=if(gte(iw\,ih)\,-2\,min(1920\,ih)):flags=lanczos'
L1280='scale=w=if(gte(iw\,ih)\,min(1280\,iw)\,-2):h=if(gte(iw\,ih)\,-2\,min(1280\,ih)):flags=lanczos'
```

## Probe
```bash
ffprobe -v error -show_entries format=duration,size:stream=codec_type,codec_name,width,height,avg_frame_rate,pix_fmt:stream_tags=alpha_mode -of compact in.mp4
```

## Scene video: desktop (≤ 1920, 30 fps)
```bash
ffmpeg -i in.mp4 -vf "$L1920,fps=30" -c:v libvpx-vp9 -crf 32 -b:v 0 -row-mt 1 -deadline good -cpu-used 4 -g 60 -pix_fmt yuv420p \
  -c:a libopus -b:a 128k scene.webm
ffmpeg -i in.mp4 -vf "$L1920,fps=30" -c:v libx264 -preset slow -crf 23 -maxrate 6M -bufsize 12M -profile:v high -pix_fmt yuv420p -g 60 \
  -c:a aac -b:a 128k -movflags +faststart scene.mp4
```
Test: 8 s 4K60 H.264 (141 MB) → 1920×1080p30 VP9 3.7 MB, H.264 2.5 MB.

## Scene video: Quest + phones (≤ 1280, 30 fps, ~2.5 Mbit/s cap)
```bash
ffmpeg -i in.mp4 -vf "$L1280,fps=30" -c:v libvpx-vp9 -crf 34 -b:v 2500k -row-mt 1 -deadline good -cpu-used 4 -g 60 -pix_fmt yuv420p \
  -c:a libopus -b:a 96k quest.webm
ffmpeg -i in.mp4 -vf "$L1280,fps=30" -c:v libx264 -preset slow -crf 25 -maxrate 2500k -bufsize 5000k -profile:v high -pix_fmt yuv420p -g 60 \
  -c:a aac -b:a 96k -movflags +faststart quest.mp4
# optional AV1 (Quest 3, recent phones and desktops decode it; keep the MP4 fallback)
ffmpeg -i in.mp4 -vf "$L1280,fps=30" -c:v libsvtav1 -crf 38 -preset 8 -g 60 -pix_fmt yuv420p -c:a libopus -b:a 96k quest-av1.webm
```
Test (same input): VP9 0.78 MB, H.264 0.85 MB, AV1 0.50 MB. A 2160×3840 portrait input comes out 720×1280.
No audio track wanted: replace the audio options with `-an`.

## Overlay with transparency (VP9 alpha)
```bash
# -c:v libvpx-vp9 BEFORE -i: FFmpeg's built-in VP9 decoder ignores the alpha plane
ffmpeg -c:v libvpx-vp9 -i overlay.webm -vf "scale=1280:-2:flags=lanczos,fps=30" -c:v libvpx-vp9 -pix_fmt yuva420p -crf 30 -b:v 0 \
  -row-mt 1 -auto-alt-ref 0 -an overlay-1280.webm
# from a PNG sequence with alpha (e.g. from the app's video export, when available)
ffmpeg -framerate 30 -i frames/%05d.png -c:v libvpx-vp9 -pix_fmt yuva420p -crf 30 -b:v 0 -row-mt 1 -auto-alt-ref 0 overlay.webm
# ProRes 4444 for a video editor
ffmpeg -c:v libvpx-vp9 -i overlay.webm -c:v prores_ks -profile:v 4444 -pix_fmt yuva444p10le -an overlay.mov
# check: ALPHA_MODE=1, and a corner pixel's 4th byte is ~0
ffprobe -v error -show_entries stream_tags=alpha_mode -of compact overlay-1280.webm
ffmpeg -v error -c:v libvpx-vp9 -ss 2 -i overlay-1280.webm -frames:v 1 -vf "crop=1:1:0:0,format=rgba" -f rawvideo - | od -An -tu1
```

## Audio: loudness + scene formats
Two-pass `loudnorm` (pass 1 measures, pass 2 applies the measured values linearly):
```bash
ffmpeg -hide_banner -i in.wav -af loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p' > ln.json
read MI MTP MLRA MTH OFF < <(python3 -c 'import json;d=json.load(open("ln.json"));print(d["input_i"],d["input_tp"],d["input_lra"],d["input_thresh"],d["target_offset"])')
ffmpeg -i in.wav -af "loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=$MI:measured_TP=$MTP:measured_LRA=$MLRA:measured_thresh=$MTH:offset=$OFF:linear=true" \
  -ar 48000 -c:a libopus -b:a 96k sound.ogg
ffmpeg -i sound.ogg -c:a aac -b:a 128k -movflags +faststart sound.m4a      # fallback for old Safari
ffmpeg -hide_banner -i sound.ogg -af ebur128=peak=true -f null - 2>&1 | grep -E '^\s+(I|Peak):'   # verify: I = -16.0 LUFS
```
- Positional sound (a radio, a machine, footsteps): add `-ac 1`; stereo is for music and ambience beds.
- Shares and social: `I=-14:TP=-1`. One pass is fine for a quick job: `-af loudnorm=I=-16:TP=-1.5:LRA=11`.
- Extract the audio of a video: `ffmpeg -i in.mp4 -vn -ac 2 -ar 48000 -c:a libopus -b:a 128k music.ogg`.
- Trim silence at the start: `-af silenceremove=start_periods=1:start_threshold=-50dB`.

## Poster frames
```bash
ffmpeg -ss 1 -i scene.mp4 -frames:v 1 -vf "scale=1280:-2:flags=lanczos" poster.png
ffmpeg -ss 1 -i scene.mp4 -frames:v 1 -vf "scale=1280:-2:flags=lanczos" -c:v libwebp -quality 82 poster.webp
ffmpeg -i scene.mp4 -vf "thumbnail=90,scale=1280:-2" -frames:v 1 -fps_mode passthrough poster-auto.png   # FFmpeg picks a typical frame
```

## Loops: GIF and animated WebP
```bash
# GIF with its own palette (4 s, 15 fps, 480 px)
ffmpeg -t 4 -i scene.mp4 -vf "fps=15,scale=480:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4" \
  -loop 0 loop.gif
# animated WebP: ~2.5x smaller than the GIF here, full colour
ffmpeg -t 4 -i scene.mp4 -vf "fps=20,scale=480:-1:flags=lanczos" -c:v libwebp_anim -loop 0 -quality 70 -compression_level 4 -an loop.webp
# animated WebP that keeps alpha
ffmpeg -c:v libvpx-vp9 -i overlay.webm -vf "fps=20,scale=480:-1:flags=lanczos" -c:v libwebp_anim -loop 0 -quality 75 -pix_fmt yuva420p -an loop-alpha.webp
```
`ffprobe` cannot read animated WebP (it says "image data not found"); that is normal. Seamless loops: cut on a repeat point, or
`-filter_complex "[0:v]reverse[r];[0:v][r]concat=n=2:v=1:a=0" -an` for a ping-pong (short clips only, it buffers every frame).

## Master a recording (the app's WebM → a share-ready MP4)
```bash
A=1; B=9                                   # keep seconds 1-9
OUT=$(python3 -c "print($B-$A-0.4)")       # fade-out start, as a number
ffmpeg -ss $A -to $B -i rec.webm \
  -vf "fps=30,scale=1920:-2:flags=lanczos,format=yuv420p,fade=t=in:st=0:d=0.4,fade=t=out:st=$OUT:d=0.4" \
  -af "loudnorm=I=-14:TP=-1:LRA=11,afade=t=in:d=0.3,afade=t=out:st=$OUT:d=0.4" -ar 48000 \
  -c:v libx264 -preset slow -crf 18 -profile:v high -g 60 -c:a aac -b:a 192k -movflags +faststart share.mp4
# 9:16 for phones (centre crop)
ffmpeg -ss $A -to $B -i rec.webm -vf "crop=ih*9/16:ih,scale=1080:1920:flags=lanczos,fps=30,format=yuv420p" \
  -c:v libx264 -preset slow -crf 20 -profile:v high -g 60 -c:a aac -b:a 160k -movflags +faststart share-9x16.mp4
# into HyperFrames (make-a-video): constant fps, a keyframe every second, no audio
ffmpeg -i rec.webm -vf fps=30 -c:v libx264 -crf 18 -pix_fmt yuv420p -g 30 -keyint_min 30 -movflags +faststart -an assets/scene.mp4
```
A recording with no sound: drop the `-af …` and audio options and add `-an`.
