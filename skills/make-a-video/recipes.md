# HyperFrames recipes without GSAP

All four were rendered with `hyperframes@0.8.196` on Linux (Node 24, FFmpeg 7.1, Chrome Headless Shell 152) on 2026-10-25, and
the frames were checked. Copy the shape; change text, colours and timing.

## 1. Title card (CSS keyframes) → MP4

`index.html`: the root and one scene host. **`data-no-timeline` goes on the root and on the host.**
```html
<!doctype html>
<html data-composition-variables='[{"id":"headline","type":"string","label":"Headline","default":"Welcome to the Lab"},
                                    {"id":"accent","type":"color","label":"Accent","default":"#ff5a36"}]'>
<head><meta charset="utf-8"></head>
<body>
  <div id="root" data-composition-id="main" data-no-timeline data-start="0" data-duration="5" data-width="1920" data-height="1080">
    <div id="title" data-composition-id="title" data-composition-src="compositions/title.html" data-no-timeline
         data-start="0" data-duration="5" data-track-index="1" data-track-kind="graphics" data-width="1920" data-height="1080"></div>
  </div>
</body>
</html>
```
`compositions/title.html`: everything inside `<template>`; the scene root is styled as `#root`.
```html
<template>
  <style>
    #root { position: absolute; inset: 0; background: #101418; font-family: Montserrat; }
    #title-text { position: absolute; left: 0; right: 0; top: 430px; text-align: center; color: #fff; font-size: 120px; font-weight: 700; }
    #title-text span { display: inline-block; animation: rise 0.8s cubic-bezier(.2,.8,.2,1) 0.3s 1 both; }
    #title-bar { position: absolute; left: 760px; top: 600px; width: 400px; height: 10px; background: var(--accent);
                 transform-origin: left; animation: grow 0.6s ease-out 0.9s 1 both; }
    @keyframes rise { from { opacity: 0; transform: translateY(60px); } to { opacity: 1; transform: none; } }
    @keyframes grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
  </style>
  <div id="root" data-composition-id="title" data-no-timeline data-width="1920" data-height="1080">
    <div id="title-text" class="clip" data-start="0" data-duration="5"><span data-var-text="headline">Welcome to the Lab</span></div>
    <div id="title-bar" class="clip" data-start="0" data-duration="5"></div>
  </div>
</template>
```
```bash
npx hyperframes check --json .
npx hyperframes render . -o out/title.mp4                       # 5 s 1080p30 H.264
npx hyperframes render . -o out/title2.mp4 --variables '{"headline":"Level 2"}'
```

## 2. Lower third (WAAPI) → transparent WebM

Same `index.html` shape (host `lower`, `data-duration="4"`, no background anywhere). `compositions/lower.html`:
```html
<template>
  <style>
    #root { position: absolute; inset: 0; font-family: Inter; }
    #lower-card { position: absolute; left: 150px; bottom: 140px; padding: 24px 40px; background: rgba(16,20,24,.85); border-left: 10px solid #ff5a36; }
    #lower-name { color: #fff; font-size: 56px; font-weight: 700; }
    #lower-role { color: #c9d1d9; font-size: 34px; }
  </style>
  <div id="root" data-composition-id="lower" data-no-timeline data-width="1920" data-height="1080">
    <div id="lower-card" class="clip" data-start="0" data-duration="4">
      <div id="lower-name" data-var-text="name">Ada Lovelace</div>
      <div id="lower-role" data-var-text="role">Level designer</div>
    </div>
  </div>
  <script>
    // WAAPI: times are document time, so offsets go in `delay`; fill + pause() and HyperFrames seeks them
    const card = document.getElementById('lower-card');
    card.animate([{ transform: 'translateX(-120%)', opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 500, delay: 200, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }).pause();
    card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, delay: 3400, fill: 'forwards' }).pause();
  </script>
</template>
```
```bash
npx hyperframes render . --format webm -o out/lower.webm         # VP9, yuv420p + alpha (ALPHA_MODE=1)
ffmpeg -c:v libvpx-vp9 -ss 2 -i out/lower.webm -frames:v 1 check.png   # libvpx decoder keeps the alpha
```

## 3. three.js (hf-seek) → MP4

Vendor three: `npm install three@0.180.0 && mkdir -p assets/js && cp node_modules/three/build/three.{module,core}.min.js assets/js/`.
A single-file composition (`index.html`):
```html
<div id="root" data-composition-id="main" data-no-timeline data-start="0" data-duration="3" data-width="1280" data-height="720">
  <canvas id="stage" width="1280" height="720" style="position:absolute;inset:0"></canvas>
</div>
<script type="module">
  import * as THREE from './assets/js/three.module.min.js';
  const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('stage'), antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(1280, 720, false);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 100);
  camera.position.set(0, 1.2, 5); camera.lookAt(0, 0, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x223344, 2));
  const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.9, 0.3, 160, 24), new THREE.MeshStandardMaterial({ color: 0xff5a36 }));
  scene.add(knot);
  function renderAt(t) { knot.rotation.set(t * 0.8, t * 1.3, 0); renderer.render(scene, camera); }  // a pure function of t
  window.addEventListener('hf-seek', (e) => renderAt(e.detail.time));
  renderAt(0);
</script>
```
`renderer.setClearAlpha(0)` + `--format webm` gives a transparent 3D overlay. Heavy setup (big GLBs, shader compiles): register a
promise on `window.__hf.buildReady['<key>']` so the first frame waits for it.

## 4. Scene frames as a layer → MP4

`assets/scene.mp4` is the app's recording (today: Tools ▸ Recording…; *when available*: Export video), normalised first:
```bash
ffmpeg -i recording.webm -vf fps=30 -c:v libx264 -crf 18 -pix_fmt yuv420p -g 30 -keyint_min 30 -movflags +faststart -an assets/scene.mp4
```
```html
<div id="root" data-composition-id="main" data-no-timeline data-start="0" data-duration="3" data-width="1280" data-height="720">
  <video id="layer-scene" class="clip" src="assets/scene.mp4" muted playsinline data-start="0" data-track-index="1"
         style="position:absolute;left:0;top:0;width:1280px;height:720px;object-fit:cover;z-index:1"></video>
  <div id="layer-title" class="clip" data-start="0" data-duration="3" data-track-index="2" style="z-index:2">The Knot Room</div>
</div>
```
The title is styled and animated with CSS as in recipe 1. A `<video>` without `data-duration` plays its full length; trim with
`data-media-start`. Keep its sound with `data-has-audio="true"` instead of `muted`.

## If the person chooses GSAP
Follow HyperFrames' own `/hyperframes` skill (`npx hyperframes skills update`): one paused `gsap.timeline({paused: true})` per
composition registered as `window.__timelines["<id>"] = tl` after its tweens, `fromTo` not `from`, absolute times, no `repeat: -1`.
Drop `data-no-timeline` from that composition and its host.
