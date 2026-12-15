---
name: start-a-build
description: Guides a new theprototype.app build with branching question rounds (kind of project, 2D/3D, devices, then follow-ups that depend on the answers), writes a scene brief and does the first step. Use when someone wants to make something but hasn't said much yet ("let's build something", "make me a game", an empty scene).
---

# Start a build

**Goal:** in a few short questions, know what the person is making, save it as a scene brief everyone (people and agents) can read,
and leave them with a concrete first step already done and the next 3-5 steps proposed.

## Before you start
- Connected and able to edit? (see join-a-session; `status().canEdit`). If view-only, ask the host for edit access first.
- Look at the scene (`list_scene`, a `screenshot`). If it already has content, say what you see and ask whether to continue it or start fresh.
- If a scene brief exists (an Explorer file `brief.md` or `*.tpbrief`), read it and skip the questions it already answers.

## Ask in rounds (the tree is in [questions.json](questions.json))
- Ask **one round at a time**, as one message (Claude Code: one AskUserQuestion call; max 4 questions, 2-4 options each, "Other" always
  allowed). The **first option is the recommended default**; say so when it helps.
- Start with the `basics` round. Each answer can trigger a follow-up round (`next`), and a round can chain to another (`then`), e.g.
  Game → game round → (2-4 players) multiplayer round → look round; Quest VR in devices adds the vr round; 2D adds twod (→ pixel for pixel art).
- **Skip** any question the scene, the brief or earlier answers already settle; skip a whole round if nothing in it is open.
- The number of questions varies by case; there is no fixed limit, but every round must earn its place: stop asking once you can make a
  good first step, and ask the rest later when it matters ("we'll pick colours after the blockout").
- If the person says "just start" or "you decide", take the recommended defaults, say which, and go.

## Write the scene brief
Create `brief.md` in the Explorer (with `import_asset` *when available*; otherwise ask the person to paste it into a note):
```
# <working title>
Kind: <kind> · <2D/3D> · devices: <…> · audience: <…>
Goal: <one sentence>
Core loop / main idea: <one sentence>
Look: <style, palette words, reference>
Scale: 1 unit = 1 m; player height 1.8 m (or the 2D tile size)
Do: <2-3 rules>   Don't: <2-3 rules>
First version: <scope>
```
Every later step should respect the brief; update it when the person changes direction.

## Next steps by kind (pick 3-5, do the first one right away)
- **Game:** blockout the play space (blockout-level) → player + camera preset → one mechanic with a flow (game-logic-flows) → win/lose + score → playtest on the target device (optimize-for-quest for VR/phone).
- **Interactive demo / toy:** the one object or effect that is the point → one interaction (grab, click, slider) → polish light + sky → share link.
- **Blockout level:** grid + metrics → main path → landmarks and sightlines → playtest walk → hand-off notes.
- **Architecture / archviz:** real dimensions (measure tools) → walls, openings, floors → materials → light and sky → camera path / screenshots / video export.
- **Product / design mockup:** stage + studio light → the product (import or generate) → variants (colours, materials) → turntable or scroll section export.
- **2D:** *when available* (roadmap 64): 2D scene template → sprites / tiles (pixel-art-with-pixling) → 2D physics → a short level.
- **Animation / video:** characters + clips → timeline shots → camera → render.

## Check your work
- Screenshot after the first step and show it. Ask one question at most before the next step.
- Say plainly what you did, what you didn't, and the proposed next step; let the person choose.

## Pitfalls
- Don't ask a round the answers already settle; don't ask what the scene already shows; don't ask everything up front.
- Don't build the whole thing in one go: a visible first result in minutes beats a perfect plan.
- Respect the session: big changes (deleting, replacing many objects) need the person's yes.
