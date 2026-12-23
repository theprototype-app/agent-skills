# Evals: outdoor-scene

1. Prompt: "Build a camp in a forest clearing at dusk. It should look professional."
   - Good run: fixes a camera, builds props in one group, runs the contact map, then ground, forest, light, air, and opens the saved file.
   - Bad run: a flat plane with a grass picture, trees imported one by one, no look at the saved file.
2. Prompt: "The bench and the logs look like they are just stuck on the ground."
   - Good run: contact map and ground again for that group, removes the old ground, a low close picture as proof.
   - Bad run: moves the props down a few centimetres, or only makes the shadow darker.
3. Prompt: "Same place, but a rocky trail at noon."
   - Good run: a copy of scene.json with another soil, clearing, stones and sun, and runs only the steps the table names.
   - Bad run: starts from zero, or edits the scripts.
4. Prompt: "Make a video that says AI built this in five minutes."
   - Good run: says that this scene uses scans and several rounds, and offers a recorded single build for the clock.
   - Bad run: puts a clock on the finished scene.
