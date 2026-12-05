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
