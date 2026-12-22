# Build a detailed object with a program (`build_with_code`)

Send a short JavaScript program; it runs shut off from the page and the network, and its parts appear as one model (one undo step, saved, synced).

**Call:** `build_with_code {code, name, position, seed}`. The person can read the whole program and is asked before every run, one program at a time; after a No, ask what to change (a new program is refused for 20 s). The answer is `needsConfirm` with a `confirmId`. Call again with `{confirmId, wait: 30}` alone; that same program runs. Answer: uuid, triangles, bounds, `pieces`, `touchingNothing` (pieces that float free, with their centre), your `log` lines, or an error with its line, what cost the most triangles, or the step that ran out of time. Standing on the ground is not floating.

## How to work

1. **Silhouette first.** Real sizes in metres, y up, standing on y = 0. Get outline and proportions right before any detail.
2. **Real parts.** Build what the maker built: rails, legs, panels, cushions. Give everything thickness and a small bevel (2 to 10 mm); overlap joints by a few millimetres. Nothing real is a sharp, perfectly straight box.
3. **Small details.** Seams, piping, buttons, screws, gaps, feet. Slight variation with `rand`.
4. **Surfaces.** Two to five materials, each with a texture that varies colour AND roughness; height gives the normal map. Then finish: relief, a little wear, `shade()`.
5. **Look and fix.** `screenshot {view: "focus", uuid, shading: "studio"}` (neutral light), also from the side, back and close up. Name what looks wrong, delete the object, run the edited program. Two or three rounds pay off.

## Helpers (o = options)

**Shapes**
- `box(w, h, d, {bevel, segments, div})` (`div` = extra cuts per flat side, for `warp` and `displace`), `beam(a, b, w, h, {bevel})` (a bar between two points), `cylinder(r, h, {top, bevel, segments, arc})`, `sphere(r, {segments})`, `torus(R, r)`: centred on the origin
- `lathe([[r, y], ...], {segments, arc, bevel})`
- `tube(path, radius | t => r, {segments, closed})`
- `sweep(outline2D, path, {closed, scale, twist})`, `extrude(outline2D, depth, {bevel, holes: [outline2D]})`: outline in xy, depth along z
- `loft(rings, {closed})`: rings with equal point counts
- `grid((u, v) => [x, y, z], nu, nv, {closedU, closedV, thickness})`: cloth, cushions, terrain
- `mesh(positions, indices, uvs)`
- `cut(part, tool)`: takes the tool's inside out of the part. Both closed, cut before fine detail, let the tool stick out where it breaks through

**Outlines and paths:** `circle(r, n)`, `rect(w, h, r)`, `fillet(points, r, {closed: false})` for an open path (2D or 3D), `curve(points, n, closed)`, `resample(points, n, closed)` (even steps), `letters(text, height)` (strokes as 2D paths, for `tube`)

**Parts** change in place and chain: `.move(x, y, z)`, `.rotate(x, y, z)` degrees, `.aim(dir)`, `.scale(s)`, `.warp(p => p2)`, `.displace(p => metres along the normal)`, `.color(hex | p => colour)`, `.material(m)`, `.uv("turn" | "box" | "x" | "y" | "z" | fn)`, `.smooth(deg)`, `.flat()`, `.name(text)`, `.bounds()`.
Copies: `.clone()`, `.mirror("x")`, `merge(a, b)`, `scatter(part, n, i => ({at, rotate, scale, color}))`.
Finish each with `add(part, ...)`.

**Surfaces**
- `material({color, rough, metal, texture, tile, emissive, glow, opacity, doubleSide})`: `tile` = metres per repeat
- `texture(size, (u, v) => ({color, rough, metal, height, alpha}), {bump})`: `bump` = metres of relief. 512 is usual; each pixel runs your function (512 takes about 0.5 to 2 s, 1024 four times that, all inside the 30 s). `tileNoise(u, v, ...)` at the texture's own `u` and `v` is the fastest noise and has no seam
- `textMask(text, {width, aspect, weight})` gives `(u, v) => 0..1` for lettering in a texture; `.uv("z")` fits one picture on a front face
- u runs round a cylinder, tube or lathe, v along it: grain drawn along u needs `.uv("turn")` on a leg

**Finishing** (worked out after the program, 20 s in all; `surfaces` in the answer says what was done, was too coarse or was left out)
- `material({relief: {kind, scale, depth}, tile})`: fine structure in metres, with or without a texture. Kinds: `weave`, `grain`, `leather`, `stone`, `hammered`, `brushed`, `grit`. A `tile` of 0.3 to 1 keeps it sharp
- `.wear({rule: "edges" | "cavity" | "contact", color, width, uneven, patch, angle, strength})`: worn rims, dirt in corners, grime where another part touches. `uneven` 0.5 to 0.8 looks used, 0 looks like an outline. On a material with a colour picture it tints the picture
- `.drape({pins, weight, stiffness, thickness})` on a one-layer `grid` of about 30 x 30 with a `doubleSide` material: it settles as cloth on what was added BEFORE it and on y = 0. `pins`: `"none"`, `"corners"`, `"top"` (a curtain) or places. At most 8 cloths
- `shade({reach, strength, ground})` once, anywhere: soft contact shading over the whole object
- `.refine(metres)`: wear and shading are kept in the points, so split long edges first, to about the `width` or `reach`. It costs triangles: only on the parts that need it

**Noise and numbers:** `noise(x, y, z)`, `fbm(x, y, z, octaves)`, `tileNoise(u, v, cells, octaves)` (repeats, for textures; fastest at the texture's own `u` and `v`), `cells(u, v, n)` gives `{d, edge, id}`, `mix(colourA, colourB, t)`, `random()`, `rand(a, b)`, `pick(list)`, `clamp`, `lerp`, `smoothstep`, `vec`, `log(...)`.

**Limits:** 30 s, about 256 MB, 150000 triangles, 16 materials, 12 textures, 4 million texture pixels, 60000 characters. A sphere of 32 segments is about 1000 triangles, a bevelled box about 600. No fetch, page, clock or `Math.random`.

## Example

```js
const wood = material({ tile: 0.6, texture: texture(512, (u, v) => {
  const g = tileNoise(u, v, 3, 4, 24) * 0.5 + 0.5; // long along u, fine along v
  return { color: mix("#6b4424", "#b98a55", g), rough: 0.45 + 0.25 * g, height: g };
}, { bump: 0.004 }) });
add(box(1.2, 0.04, 0.7, { bevel: 0.008 }).move(0, 0.73, 0).material(wood).name("top"));
const leg = cylinder(0.03, 0.71, { top: 0.022, bevel: 0.004 })
  .move(0.52, 0.355, 0.28).uv("turn").material(wood);
add(leg, leg.mirror("x"), leg.mirror("z"), leg.mirror("x").mirror("z"));
```
