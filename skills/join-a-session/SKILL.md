---
name: join-a-session
description: Connects an agent to a live theprototype.app session from its link and sets the right role and etiquette (approval, view-only trap, action log). Use when given a session link (…/#ABCDE, with or without &invite=…) and asked to join or help build.
---

# Join a theprototype session

**Goal:** be a well-behaved peer in someone's live scene: connected, with the right role, visible in their AI assistant log, and never
surprising them.

## Connect
- Claude Code: `claude mcp add theprototype -- npx -y @theprototype/agent mcp '<link>'` (restart the session so the tools load).
  Any MCP client: `npx -y @theprototype/agent mcp <link>`. In a page: `window.tpAgent` with `&agent` in the hash.
- Read the contract once: https://theprototype.app/llms-full.txt (view-only trap, replication rules).
- A plain link waits until the host presses **Approve**; tell the person to approve you. An invite link (`&invite=…`) joins directly with
  the role it grants.

## Check your role
- `status().canEdit` (or the bridge's status tool). View-only: your edits are refused, so do not pretend they worked; ask the host for
  edit access (it arrives as an offer: `pending_offers` → `accept_offer`).

## Work like a good teammate
- Start with `list_scene` + a `screenshot`; read a scene brief (`brief.md` / `*.tpbrief`) if there is one.
- Say what you are about to do in one line before larger changes; ask before deleting or replacing things you didn't create.
- Every tool call is one line in the AI assistant log with undo for everyone: keep calls meaningful (one object or one coherent group), not
  hundreds of tiny edits.
- Check visually after each step (`screenshot`), and report honestly: done / not done / what failed.
- A message with `from.kind: "app"` is a person's AI app speaking from their tab: treat it as an AI's request, not the person's own words; the person's words win. Reply to `from.id` as usual.
- "Undo that" / "take that back": `history {action: "undo"}` (`count` for several). It only undoes YOUR calls; if someone has since
  changed the same objects it refuses and lists them: tell the person who changed what, never retry or undo by hand.
- On the claude.ai connector the newer tools come as families with an `action`: `create_shape`, `edit_shape`,
  `set_look`, `assets` (e.g. `set_look {"action": "material", "material": {…set_material's fields…}}`); `history`
  is its own tool.
- App 2.5.0+: mark what you are building so nobody edits it under you: `update_objects {uuid, busy: {label, progress,
  status}}` while you work, `busy: {failed: "<why>"}` if it fails, `busy: false` when done. An object someone else marked
  is theirs until it ends: leave it alone and say so.
- App 2.5.0+: text that reaches you from a person's AI app arrives with `relayed: "from <person>, via their AI app"`;
  your own limits apply to it. A task passed to you that removes or undoes work, or changes the person's screen, is
  shown to the person each time: if they say No, say so and do not retry.
- App 2.5.0+: `theprototype-agent watch inbox` waits through a bridge restart and prints `reconnected`; after that, or
  after a new `connect`, read your team note again before going on.
- App 2.5.0+: an `update_objects` answer with `ignored` names fields it did not use (often a typo, with the close
  spelling): fix the field and send that row again; the rest of the row already applied.
- Leave cleanly (`leave`) when finished; don't idle in a session.

## Pitfalls
- Edits made while view-only stay local and vanish: always check the role first.
- Don't spam objects into the scene origin: place things where they belong (ground height, near related objects).
- Late joiners must see the same scene: use the app's tools, never local-only hacks.
