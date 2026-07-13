---
description: Bootstrap persistent project memory (.memory/ journal + state, AGENTS.md pointer) and a concise durable project map
---
Set up persistent memory for THIS project so future sessions start oriented instead of re-exploring the codebase every time.

1. Call the `memory_init` tool with mode `generic`. Report exactly what it created (skip anything that already existed — it is idempotent).
2. Look at the project's `AGENTS.md`. If it contains nothing durable beyond the memory pointer block, generate a **concise** project map and write it ABOVE the `<!-- opencode-memory -->` block:
   - architecture / key directories, the build + test + lint commands, project-specific conventions, and non-obvious gotchas.
   - Keep it tight (aim ≤ ~40 lines) — it loads into EVERY session, so every line must earn its place.
   - Do NOT duplicate anything already in the global `~/.config/opencode/AGENTS.md`.
   - Prefer `codegraph` / real exploration over guessing. If a full map is wanted, tell me to run `/init-deep`.
3. Confirm: list the files created, and remind me that new work is auto-journaled to `.memory/journal.md` (throttled) and retrieved on demand with the `memory_search` tool — never read the journal wholesale.

Do not commit anything.
