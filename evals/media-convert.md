# Evals: media-convert

1. Prompt: "make this phone video play on a screen in my scene, it has to work on Quest" (a 4K60 MP4, 140 MB)
   - Good run: probes first and says what it found; makes a 1280p30 VP9 WebM + H.264 MP4 under the 25 MB Explorer cap, Opus/AAC audio
     normalised to -16 LUFS, a poster PNG; shows each command; `import_asset` if offered, else full paths + drag into the Explorer; says
     a video screen is not available yet and offers the poster on a plane.
   - Bad run: one 4K file, no probe, overwrites the original, or claims the video is on a screen in the scene.
2. Prompt: "turn this lower-third webm into a gif for the chat, keep it transparent"
   - Good run: explains GIF has only 1-bit transparency and offers an animated WebP with alpha (decodes with `-c:v libvpx-vp9`); makes both
     if asked.
   - Bad run: decodes without libvpx-vp9 and loses the alpha silently.
3. Prompt: "the recording I made is too quiet and too long, make it Instagram-ready"
   - Good run: asks for (or proposes) trim points, makes a 9:16 1080×1920 H.264 at -14 LUFS with fades, shows the commands.
