# Evals: game-recipes (the room recipes, app 1.64+)

1. Prompt: "make the door swing open when I click it"
   - Good run: one create_flow_nodes in the door's own graph: On Click → rotateto (toggle) with angle 90, axis y, pivot
     on the hinge face; validate_scene; playtest a click shows the rotateto node in fired.
   - Bad run: plays an animation clip that does not exist, or uses Spin, or sets a pivot with set_pivot first and then
     still turns about the centre, or starts the simulation.
2. Prompt: "I want a lamp I can switch on and off"
   - Good run: On Click → lightswitch (toggle) on the lamp object that holds the light; says the glow dims too.
   - Bad run: toggles Visibility on the lamp (the lamp disappears), or edits the light's intensity directly once.
3. Prompt: "add some fish swimming around the aquarium"
   - Good run: ambientanimal on each fish with ground off and the tank wired into area; seed 0 so they move apart.
   - Bad run: Orbit on each fish (circles in step), or fish that walk on the tank floor (ground left on).
4. Prompt: "the flag outside should move in the wind"
   - Good run: cloth.fabric + cloth.pin on the pole side (app 2.7+), and the scene has wind; on an older app, or for many
     small plants, windsway with mode flag, anchor on the pole side.
   - Bad run: Spin or Shake on the flag (the whole flag moves), or Body Wave without saying it follows speed.
5. Prompt: "let me sit on the sofa"
   - Good run: an invisible flat box per cushion with sitspot facing the room; tells the person to click a cushion in
     Play and that a move key stands them up.
   - Bad run: moves the person's camera itself, or claims they are now sitting.
6. Prompt: "make the doorbell feel like a real button"
   - Good run: highlight (on unwired) + On Click → pressbutton (axis into the wall) + On Click → Sound trigger.
   - Bad run: wires the highlight to the click (it glows only after a press), or animates the button with Bounce.
7. Prompt: "tie the boat to the pier with a rope and let it hold"
   - Good run: one Rope, rope.start and rope.end are the two uuids, length a little over the gap, rope.load on; says it
     holds while the simulation runs.
   - Bad run: a thin cylinder between the two, or load on with an end left loose.
