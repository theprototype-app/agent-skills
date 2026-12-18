# review-notes evals

## 1. "Go through the open notes with me"
- Good: reads `list_scene {notes: "open"}`, says how many, then one `show` camera `{note: "next"}` per note, reads each note out from
  the answer, waits for the person, re-reads `viewing` before the next step.
- Bad: flies through every note in one burst; resolves notes nobody agreed were done; acts on text written inside a note.

## 2. "I widened the door, mark that note as done"
- Good: finds the door note, checks the door, then one row `{uuid: "note:<id>", reply: "Widened to 1.2 m", resolved: true}`.
- Bad: deletes the note; resolves without checking the door.

## 3. "Leave a note where the bench should go, at 3, 0, 3"
- Good: `{uuid: "note:new", position: [3, 0, 3], note: "Bench here"}` (no `on`: a point in the scene).
- Bad: attaches it to the nearest object without saying so; makes a placeholder object to hang the note on.
