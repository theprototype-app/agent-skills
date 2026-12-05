# Installing Manim Community, and a scene template

Everything goes in a venv or a user-local folder. Never `sudo`, never the system Python.

## 1. Try the plain venv (macOS, Windows, Linux with build tools)
```bash
uv venv --python 3.12 .venv && uv pip install --python .venv/bin/python manim     # or: python3 -m venv .venv && .venv/bin/pip install manim
.venv/bin/python -m manim --version
```
- macOS first needs `brew install py3cairo pango pkg-config` (Manim's docs); Windows has wheels for everything.
- On Linux this **builds pycairo and manimpango from source** (no Linux wheels for pycairo): it needs a C compiler plus the Cairo
  and Pango development headers. If `uv` says `Unknown compiler(s)` or cannot find `cairo`, don't install system packages; use 2.

## 2. conda-forge via micromamba (works with no compiler; tested on Linux 2026-10-25)
```bash
mkdir -p ~/.local/opt/micromamba && cd ~/.local/opt/micromamba
curl -sSL https://micro.mamba.pm/api/micromamba/linux-64/latest | tar -xj bin/micromamba      # macOS: osx-arm64 / osx-64
export MAMBA_ROOT_PREFIX=~/.local/share/mamba
./bin/micromamba create -y -p ~/.local/share/manim-env -c conda-forge python=3.12 manim
~/.local/share/manim-env/bin/python -m manim --version        # Manim Community v0.22.0
```
About 1.2 GB on disk (Cairo, Pango, FFmpeg libraries included). Run Manim as `~/.local/share/manim-env/bin/python -m manim`
(the env is not on PATH, which `checkhealth` reports as a failure; that is fine).

## 3. LaTeX (optional, for MathTex / Tex)
Check: `latex --version && dvisvgm --version`. Already have TeX Live, MacTeX or MiKTeX? Done. Otherwise TinyTeX, user-local
(~300 MB with Manim's packages); ask the person first:
```bash
curl -sSL https://yihui.org/tinytex/install-unx.sh -o install-tinytex.sh   # read it; its last step adds symlinks to ~/bin
TINYTEX_DIR=~/.local/share/TinyTeX sh install-tinytex.sh
TB=$(ls -d ~/.local/share/TinyTeX/bin/*)
$TB/tlmgr install standalone preview doublestroke everysel setspace rsfs relsize ragged2e fundus-calligra microtype wasysym \
  physics dvisvgm jknapltx wasy cm-super babel-english gnu-freefont mathastext cbfonts-fd
export PATH="$TB:$PATH"     # for this shell; Manim finds latex and dvisvgm on PATH
```
(Manim's older lists include `ms`; it is no longer a separate TeX Live package and `tlmgr` reports it missing: harmless.)
Windows: MiKTeX installs missing packages on first use. Tested: TeX Live 2026, dvisvgm 3.6, `MathTex(r"e^{i\pi} + 1 = 0")`.

## Scene template
```python
from manim import *

class Explain(Scene):
    """One idea: a² + b² = c² on a right triangle. Text only, so it renders without LaTeX."""
    def construct(self):
        a, b = 3, 4
        tri = Polygon(ORIGIN, RIGHT * a, RIGHT * a + UP * b, color=WHITE).scale(0.5).move_to(ORIGIN)
        sq_a = Square(a * 0.5, color=BLUE, fill_opacity=0.5).next_to(tri, DOWN, buff=0)
        sq_b = Square(b * 0.5, color=GREEN, fill_opacity=0.5).next_to(tri, RIGHT, buff=0)
        formula = Text("a² + b² = c²", font_size=48).to_edge(UP)
        # with LaTeX: formula = MathTex(r"a^2 + b^2 = c^2", font_size=72).to_edge(UP)
        self.play(Create(tri))
        self.play(FadeIn(sq_a, shift=UP * 0.3), FadeIn(sq_b, shift=LEFT * 0.3))
        self.play(Write(formula))
        self.wait(0.5)
```
```bash
python -m manim render -ql --format webm -t explain.py Explain                              # preview, 480p15
python -m manim render -s -t explain.py Explain                                             # last frame, PNG with alpha
python -m manim render -r 1280,720 --frame_rate 30 --format webm -t -o explain-720 explain.py Explain   # final, transparent
```
Output lands in `media/videos/explain/<quality>/` (videos) and `media/images/explain/` (the `-s` PNG).

## Graphs and vectors (snippets)
```python
ax = Axes(x_range=[-3, 3, 1], y_range=[-1, 9, 2], x_length=6, y_length=4, axis_config={"color": GREY_B})
k = ValueTracker(1)
curve = always_redraw(lambda: ax.plot(lambda x: k.get_value() * x**2, color=YELLOW))
self.play(Create(ax), Create(curve)); self.play(k.animate.set_value(2), run_time=2)

plane = NumberPlane(); v = Vector([2, 1], color=RED)
self.play(Create(plane), GrowArrow(v)); self.play(ApplyMatrix([[0, -1], [1, 0]], v))   # rotate 90°
```
