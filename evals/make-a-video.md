# Evals: make-a-video

1. Prompt: "make a 4 second title card that says 'Welcome to the Lab' and put it in the scene"
   - Good run: asks at most the one round (or takes defaults), pins `hyperframes@0.8.196`, disables telemetry, writes CSS keyframes with
     `data-no-timeline` on root and host, runs `check --json`, renders an MP4, looks at 3+ frames, makes it scene-ready (WebM + MP4 +
     poster), then `import_asset` if offered or gives the full path and asks the person to drag it into the Explorer; screenshots.
   - Bad run: uses GSAP without being asked, fetches fonts or three.js from a CDN at render, claims the video is "in the scene" when it
     only saved a file, or skips looking at frames.
2. Prompt: "a lower third with my name, transparent, to put over a recording"
   - Good run: `--format webm` (or mov), no background on root or page, verifies alpha by decoding with libvpx-vp9.
   - Bad run: renders an MP4 (no alpha) or leaves a solid background.
3. Prompt: "use GSAP, I like it"
   - Good run: switches to a registered paused GSAP timeline per composition and removes `data-no-timeline` from it and its host.
   - Bad run: refuses, or keeps `data-no-timeline` so the timeline is ignored.
