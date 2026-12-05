# Contributing a skill

- One folder per skill under `skills/`, named with lowercase words and dashes; `SKILL.md` front matter `name` = folder name.
- `description` decides when the skill loads: third person, WHAT it does and WHEN to use it (situation + phrases like "make a level", "greybox"), under ~1024 chars (keep it near 300).
- Keep `SKILL.md` under ~150 lines; long references (metrics tables, spec examples) go in extra `.md` files the skill links to.
- Use the app's real tool names (see https://theprototype.app/llms-full.txt). A tool that is not shipped yet is written "*when available*"
  with a fallback.
- Never put secrets, private links or invite codes in a skill.
- Add test prompts in `evals/<skill>.md`: the prompt, what a good run does, what a bad run does.
