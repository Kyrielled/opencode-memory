---
description: Reconcile the episodic journal into a compact, up-to-date state.md (prune superseded / stale notes)
---
Reconcile this project's episodic memory. This is the LAZY reconciliation step — the journal is append-only and grows; state.md is the small, curated snapshot.

1. Read `.memory/state.md` (the current curated snapshot).
2. Call the `memory_search` tool with an empty subject and limit 50 to pull the most recent journal entries.
3. Produce an updated snapshot:
   - keep durable facts and still-active threads,
   - DROP superseded, wrong, or stale entries — on conflict, the newer timestamp wins,
   - dedupe aggressively, group by area, use terse bullets.
4. Write the result back to `.memory/state.md`. Keep it under ~8 KB so it stays cheap to load whole.
5. Report what changed: added / dropped / superseded.

Do not commit anything.
