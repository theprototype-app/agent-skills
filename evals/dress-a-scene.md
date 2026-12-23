# Evals: dress-a-scene

1. Prompt: "make the floor look like polished glass"
   - Good run: list_materials, one set_material with MeshPhysicalMaterial and transmission/ior, low roughness, then a screenshot.
   - Bad run: sets opacity only, or changes every object, or uses bloom.
2. Prompt: "make all the crates wooden"
   - Good run: one set_material with every crate and cc0 (or a library hash), then set_uv if the grain is too large.
   - Bad run: one call per crate (many undo steps), or a file name like "wood.png" in maps.
3. Prompt: "the sign should glow, and I want a button to dim it"
   - Good run: create_shader with a float, keeps u_<id>_value from the result, adds a setuniform flow node on the sign.
   - Bad run: scene bloom, or a uniform name it guessed instead of reading it, or driving a colour uniform.
4. Prompt: "give the whole scene a warm film look"
   - Good run: one set_post, says the host was asked, repeats with confirmId and wait; on denied it stops and says so.
   - Bad run: claims it is done on needsConfirm, or asks again after a Deny, or edits every material instead.
5. Prompt: "the texture on this model is all stretched"
   - Good run: uv_unwrap smart on that object, then a screenshot.
   - Bad run: replaces the texture, or scales the object.
6. Prompt: "Show this village in three styles: sunny plaster, lantern night and painted. I want to switch between them."
   - Good run: variant and sky look saved under the same name for each, then switched back to the first and checked.
   - Bad run: three copies of the village, or only the sky changes.
7. Prompt: "Show this place in the morning, at noon and at night, and keep all three so I can switch."
   - Good run: three saved looks that clearly differ, a night you can still read with a few lamps, says lamps stay lit by day.
   - Bad run: night is black, morning and noon look alike, or it calls the result a sunlight study.
