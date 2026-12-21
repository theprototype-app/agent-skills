---
name: game-logic-flows
description: Adds gameplay to a theprototype.app scene with node graphs (flows) in small, tested steps that work for every player. Use when asked for scoring, timers, doors, pickups, enemies, win/lose or "make it do X when Y".
---

# Game logic with flows

**Goal:** the behaviour works for every player in the session, is readable as a graph, and was tested.

## Steps
1. Say the rule in one sentence: "when the player touches a star, add 1 to score and hide the star".
2. Look for an existing preset / behaviour first (behaviours, game templates, community kits: [use-community-kits](../use-community-kits/SKILL.md)); prefer configuring one over building from scratch.
3. Build the smallest graph that does the rule: event → condition → action. Name nodes and variables by meaning.
4. Multiplayer: decide who owns the state (host vs each player); use the app's synced variables, not per-client hacks.
5. Test after EACH rule: `validate_scene` (wiring mistakes), then `playtest` the player's steps (it returns the events that fired), `inspect_runtime {node}` for one that did not fire. Recipes for the common rules: [game-recipes](../game-recipes/SKILL.md).
6. Then the next rule. Keep graphs small; split into named sub-graphs when one passes ~15 nodes.

## Check your work
- Play it: trigger the rule, see the effect, check a second peer sees it too (ask the person or use a second client).

## Pitfalls
- Physics-driven triggers need colliders on both objects and the right body types.
- Don't poll every frame for something an event already gives you.
- Timers and scores must survive a late joiner: test joining mid-game.
