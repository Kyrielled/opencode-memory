---
description: Bootstrap a bug-bounty engagement — memory + funnel (scope.md, coverage.md, notes/, reports/) for THIS target
---
Set up THIS project as a bug-bounty engagement with persistent memory. This is `/memory-init` plus the bug-bounty scaffold.

1. Call the `memory_init` tool with mode `bb`. Report what it created: `.memory/`, `scope.md`, `notes/coverage.md`, `notes/{leads,primitives,findings}/`, `reports/`, and the `AGENTS.md` pointer.
2. Handle scope:
   - If I have pasted a program brief (HackerOne / YesWeHack / Bugcrowd / Intigriti), distil it into `scope.md` following the skeleton already written there — do not transcribe, distil.
   - Otherwise leave `scope.md` as `STATUS: PENDING` and ask me for the brief ONCE, then proceed with what I give you.
3. Seed `notes/coverage.md` with any attack surface you can already enumerate from the brief (assets, roles, features); leave every row `[untested]`.
4. Remind me of the loop: findings/state are auto-journaled to `.memory/journal.md`; retrieve the relevant slice with `memory_search`; promote through `notes/leads → primitives → findings`; reconcile with `/memory-sync`.

Follow the bug-bounty rules in the global `~/.config/opencode/AGENTS.md`. Never touch anything out of scope. Do not commit anything.
