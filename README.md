# theprototype agent skills

Skills that teach AI agents (Claude Code, Claude Desktop, any client that reads the Agent Skills format) how to build well in
[theprototype.app](https://theprototype.app). Each skill is a folder with a `SKILL.md` (front matter `name` + `description`, then the
instructions) and, for some, reference files and scripts.

## Skills

| Skill | Use it when |
|---|---|
| [start-a-build](skills/start-a-build/SKILL.md) | Someone wants to make something and hasn't said much yet: a few question rounds, a scene brief, the next steps |
| [join-a-session](skills/join-a-session/SKILL.md) | Connecting to a live session from a link: roles, approval, the view-only trap, etiquette |
| [review-notes](skills/review-notes/SKILL.md) | Going through the notes people pinned in a scene: walk the person through them, answer, resolve, leave new ones |
| [build-a-toolbox](skills/build-a-toolbox/SKILL.md) | A tool on your machine needs a UI in the session: design a floating toolbox panel |
| [blockout-level](skills/blockout-level/SKILL.md) | Greyboxing a playable level: metrics, modular grid, playtest loop |
| [shape-and-model](skills/shape-and-model/SKILL.md) | Reshaping and modelling objects: lathe, tube, extrusion, mesh edits, raw meshes |
| [scene-from-a-picture](skills/scene-from-a-picture/SKILL.md) | Building a scene from a photo, or a world from a map or plan, and updating only what changed |
| [dress-a-scene](skills/dress-a-scene/SKILL.md) | Materials, textures, shaders, post effects and UV mapping |
| [outdoor-scene](skills/outdoor-scene/SKILL.md) | A realistic camp, forest or landscape in fixed steps: relief that props sit in, scanned nature, fire, light shafts, an evening look |
| [pixel-art-with-pixling](skills/pixel-art-with-pixling/SKILL.md) | Making sprites, sprite sheets or tiles with Pixling and bringing them into the session |
| [game-logic-flows](skills/game-logic-flows/SKILL.md) | Adding gameplay with node graphs (flows), in small tested steps |
| [use-community-kits](skills/use-community-kits/SKILL.md) | A common mechanic may already exist as a community kit: search, read the listing, suggest it on the person's card (2.5.0+) |
| [game-recipes](skills/game-recipes/SKILL.md) | Collect-the-gems, a door button, a race, a physics rig, and the check that proves each works |
| [optimize-for-quest](skills/optimize-for-quest/SKILL.md) | A scene must run on Quest 3 or phones: budgets, LOD, instancing |
| [make-a-video](skills/make-a-video/SKILL.md) | Title cards, lower thirds, explainers and trailers rendered with HyperFrames |
| [math-explainer](skills/math-explainer/SKILL.md) | A maths or physics idea animated with Manim; LaTeX optional |
| [media-convert](skills/media-convert/SKILL.md) | Making video and audio scene-ready with FFmpeg, and mastering recordings |
| [blender-desk](skills/blender-desk/SKILL.md) | Building or fixing models in Blender: headless scripts first, live Blender MCP only by choice |
| [blender-specialist](skills/blender-specialist/SKILL.md) | Being the Blender agent in a team session: join by invite, take requests, hand back `.glb` files |
| [take-jobs-from-voice](skills/take-jobs-from-voice/SKILL.md) | Claude on the person's phone hands this agent a job about one object; build it in Blender and swap it in place (app 2.5.0+) |

## Install into Claude Code

```bash
git clone https://github.com/theprototype-app/agent-skills.git
cd agent-skills
mkdir -p ~/.claude/skills
cp -r skills/* ~/.claude/skills/
```

- To follow updates with `git pull`, link instead of copying: `ln -s "$PWD"/skills/* ~/.claude/skills/`
- For one project only, use that project's `.claude/skills/` folder.
- Claude Desktop and claude.ai: zip one skill folder and upload it under Settings ▸ Capabilities ▸ Skills.

Restart your session so the skills load.

## Connect your agent

The skills assume the agent is connected to a session:

```bash
claude mcp add theprototype -- npx -y @theprototype/agent mcp '<link>'
```

or uses `window.tpAgent` in a page.

- Documentation: <https://docs.theprototype.app>
- The app's agent contract: <https://theprototype.app/llms-full.txt>
- Connecting local models and other agents: [theprototype-app/ai-setup](https://github.com/theprototype-app/ai-setup)

## Before you run anything

Some skills run tools on your machine (Node, Python, FFmpeg, Blender) and tell the agent how to install them in a scratch folder,
a virtual environment or `~/.local`. Read a skill before you install it, and keep your agent's permission prompts on. The live
Blender MCP path runs code in your Blender; read the warning in [blender-desk](skills/blender-desk/SKILL.md) first. rust-blender-mcp
is a second, optional server there: pinned, script execution off, installed by you. Version numbers
in the skills are the ones they were tested with.

Items marked *when available* may not be in your version of the app: the skill checks for the tool first and says what to do instead.

## Adding a skill

See [CONTRIBUTING.md](CONTRIBUTING.md), start from [template/SKILL.md](template/SKILL.md), and add test prompts to
[evals/](evals/README.md).

## Licence

MIT, see [LICENSE](LICENSE).
