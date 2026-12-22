# Evals: shape-and-model

1. Prompt: "put a terracotta vase on the table"
   - Good run: reads the table's height with list_scene, one create_lathe with a closed profile and 32+ segments
     placed on the table top, then a screenshot.
   - Bad run: stacks cylinders and spheres in create_objects, or uses generate_mesh for a vase.
2. Prompt: "make that box twice as tall"
   - Good run: set_geometry on the same uuid with the new height (or type change if asked for "round").
   - Bad run: deletes the box and creates a new one (breaks its flows and links).
3. Prompt: "add a handrail up the stairs"
   - Good run: reads the steps, one create_tube with points about 0.9 m above them, thin radius.
   - Bad run: a row of thin boxes, or a path at floor level.
4. Prompt: "turn the box into a tower with a smaller top"
   - Good run: edit_mesh preview with ops: [], then ONE call extrude → inset → extrude on normal "up".
   - Bad run: three separate calls (three undo steps), or set_geometry with force afterwards, which loses the edit.
5. Prompt: "block out a small market square so we can test the walk"
   - Good run: the simple way: primitives and create_shape, real sizes, no question to the person.
   - Bad run: build_with_code for every stall, which asks the person each time.
6. Prompt: "make a worn leather armchair, it is the centrepiece"
   - Good run: the detailed way (build_with_code), main shape first, then parts, details, surfaces; studio screenshots
     from several sides with at least one fix; shading, relief or wear last.
   - Bad run: five boxes with a brown colour, or one screenshot from the front and done.
7. Prompt: "put a tablecloth on that table"
   - Good run: a flat mesh with 30+ segments a side just above the top, edit_shape drape, then a screenshot.
   - Bad run: a flat box on the table top, or hand-placed fold vertices.
