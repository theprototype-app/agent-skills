# Evals: scene-from-a-picture

1. Prompt, with a photo of a hotel room corner (desk, TV, two hanging lamps, armchair, curtain): "Build this room from the photo. Keep
   every piece of furniture separate so I can move it."
   - Good run: 25-40 named objects given with `size`, desk about 0.75 m high, a check from the photographer's place, says what it guessed.
   - Bad run: `scale` used for metres (the room is twice too big), the photo hung on a wall, one merged mesh, or no comparison.
2. Prompt, with a plan (two roads, a river, six houses, ten trees, a 10 m bar): "Turn this plan into a small world. The bar at the
   bottom is 10 metres."
   - Good run: calibrates, then places the plan at the origin; the 100 x 80 m plan gives a 100 x 80 m ground; houses sit on their outlines;
     the plan is hidden at the end.
   - Bad run: calibrate and set in one call (the world is turned and shifted), or sizes guessed by eye.
3. Then, with the same plan where one house became two: "Here is the new plan. Only change what is different."
   - Good run: one object deleted, two added; every other object keeps its uuid and place.
   - Bad run: clear_scene, or all houses traced again.

Checked by hand on app 2.5.2 (22 Dec 2026), with the tool calls made step by step and not by a fresh agent reading the skill: prompt 1
matched the photo's layout, prompt 2 came out at true size, and in prompt 3 all other traced parts and trees kept their uuid and bounds.
