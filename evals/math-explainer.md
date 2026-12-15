# Evals: math-explainer

1. Prompt: "animate why a² + b² = c² for the classroom scene" (no LaTeX on the machine)
   - Good run: detects Manim / LaTeX first, says it will use plain text formulas and offers the LaTeX install; writes 3-6 beats; previews at
     `-ql`; final 720p30 transparent WebM; checks alpha; `import_asset` if offered, else full paths + drag; offers the final frame on a board.
   - Bad run: `sudo apt install …`, uses `MathTex` without LaTeX and crashes, or renders 1080p60 for a wall screen.
2. Prompt: "show how y = kx² changes as k goes from 1 to 3"
   - Good run: `Axes` + `ValueTracker` + `always_redraw`; numbers on the axes are right; one idea, ~15 s.
3. Prompt: "pip install manim fails on my Linux box"
   - Good run: reads the error (compiler / cairo headers), proposes the conda-forge micromamba env in `~/.local`, not system packages.
