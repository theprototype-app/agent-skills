---
name: optimize-for-quest
description: Measures and reduces a scene's cost (draw calls, triangles, textures, lights, physics) so it runs smoothly on Quest 3 and phones. Use when a scene is slow or laggy, or before publishing for VR or mobile.
---

# Optimize for Quest and phones

**Goal:** steady frame rate on the target device (72-90 Hz on Quest, 60 on phones) with the look mostly intact.

## Measure first
- Open the scene's budget meter (draw calls, triangles, textures per device profile). *When available*: the validation tool returns the
  same numbers to you. Note the top offenders before changing anything.

## Fix in this order
1. Duplicates → instancing (scatter sets, repeated props).
2. Heavy imports → simplify / LOD (auto LOD on import), compress textures (KTX2), cap texture size (1024-2048 on Quest).
3. Too many materials → merge / share materials; atlases for small props.
4. Lights and shadows → fewer real-time shadow-casting lights; bake or fake where possible.
5. Post effects → off or reduced on the Quest / phone profile.
6. Physics → fewer dynamic bodies; simple colliders (boxes, capsules) instead of mesh colliders.

## Check your work
- Re-measure after each step; keep a before / after table for the person. Test on the real device when possible.

## Pitfalls
- Don't delete content the person cares about to hit a number; ask.
- Device profiles exist for a reason: degrade on Quest / phone only, keep desktop rich.
