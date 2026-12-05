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
