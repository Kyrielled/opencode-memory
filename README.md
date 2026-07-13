# opencode-memory

Persistent, per-project **episodic memory** for [OpenCode](https://opencode.ai) — so a new session starts with the context it needs instead of re-exploring the codebase every time, **without** bloating the always-loaded prompt.

Ships a plugin (tools + optional auto-distiller) and three commands: `/memory-init`, `/bb-init`, `/memory-sync`.

## The problem

Sessions in an OpenCode project are independent threads — they share the filesystem and `AGENTS.md`, but **not** conversation memory. So every new session you open in the same project re-derives what the last one already figured out: it re-reads files, re-maps the architecture, re-establishes state. That costs tokens and time on work that was already done.

You can't make two live sessions share memory. What you *can* do is make the rebuild cheap by persisting the durable knowledge to disk where every session auto-loads it, and keeping the growing history **out** of the prompt, retrieved only on demand.

## How it works — three layers

| Layer | What | Where | Loaded |
|---|---|---|---|
| **Orientation** | architecture, layout, conventions | your `AGENTS.md` (durable map) | always (cached) |
| **Structure** | symbols, call graphs, source | `codegraph` index (if you use it) | on demand |
| **Episodic** | what was done / found / decided, and when | `.memory/journal.md` | **on demand via `memory_search`** |

The journal is **append-only** and **never auto-loaded**. A short pointer in `AGENTS.md` tells the agent to `memory_search` the current subject and pull only the relevant slice — so the journal can grow without ever costing per-session tokens. `.memory/state.md` is a small, curated snapshot that *is* cheap to read whole.

## Install

```bash
git clone https://github.com/Kyrielled/opencode-memory.git
cd opencode-memory

# plugin (tools + hooks)
mkdir -p ~/.config/opencode/plugins
ln -s "$PWD/src/plugin.ts" ~/.config/opencode/plugins/memory.ts

# commands
mkdir -p ~/.config/opencode/commands
for c in commands/*.md; do ln -s "$PWD/$c" ~/.config/opencode/commands/"$(basename "$c")"; done

# distiller agent (only needed if you enable the auto-distiller)
mkdir -p ~/.config/opencode/agent
ln -s "$PWD/agent/memory-distiller.md" ~/.config/opencode/agent/memory-distiller.md
```

Restart OpenCode — files in those directories load automatically. The `@opencode-ai/plugin` import is type-only (erased at runtime), so the symlinked source needs nothing installed to run.

## Commands

- **`/memory-init`** — scaffold `.memory/` (journal + state), add the lazy-load pointer to `AGENTS.md`, and write a concise durable project map. Run once per project.
- **`/bb-init`** — everything `/memory-init` does, plus the bug-bounty funnel: `scope.md`, `notes/coverage.md`, `notes/{leads,primitives,findings}/`, `reports/`.
- **`/memory-sync`** — reconcile the journal into `state.md`: keep durable facts, drop superseded/stale entries (newer wins), dedupe, keep it small.

All commands are idempotent-safe and never clobber existing files.

## Tools (available to the agent in any initialized project)

- **`memory_init(mode)`** — scaffold memory (`mode`: `generic` | `bb`). Deterministic, idempotent.
- **`memory_append({subject, status, body})`** — journal a note. `status`: `tried | found | decided | blocked | superseded`.
- **`memory_search({subject, limit?})`** — retrieve the most relevant recent entries for a subject (empty subject → most recent). This is what a new session calls at the start of a task.

## Journal format

Append-only Markdown, one block per entry:

```
## 2026-07-13T23:53:37.056Z · ses_0a219ac30ffe · index.js type + validation · [found]

index.js analyzed: untyped add(a,b) lacks type safety and validation. Proposed
TypeScript types to prevent coercion bugs, and Number.isFinite() validation
throwing TypeError on NaN/Infinity. Both make the function production-ready.
```

Human-readable, machine-parseable, ranked on retrieval by subject relevance then recency.

## Auto-distiller (optional, opt-in)

When enabled, a background task summarizes each session's new work into one journal entry — so you don't have to remember to call `memory_append`. It runs a **cheap model** (a dedicated `memory-distiller` agent, Haiku by default) over only the **new messages since last time**, on a **throttle**, and appends a compressed note.

It is **off by default** — enable it explicitly:

```bash
export OPENCODE_MEMORY_AUTODISTILL=1
```

Design notes:
- Fires on `session.idle` (throttled) and `session.compacted`. Serialized per session (an in-flight lock) so overlapping idle events can't produce duplicate entries.
- Skips sub-agent sessions, the distiller's own session, and any project without `.memory/` initialized.
- The distiller session's system prompt is fully replaced (via `experimental.chat.system.transform`) with a terse summarizer prompt, so it can't inherit your primary agent's persona.
- Also enriches OpenCode's own compaction summary with current task state (always on, cheap).

> Status: functional and produces clean, terse summaries in testing, but kept opt-in while it proves out — an LLM summarizing through a chat session is occasionally chatty. The reliable path is manual `memory_append` + `/memory-sync`; the auto-distiller is a convenience on top.

## Configuration

| Env var | Default | Description |
|---|---|---|
| `OPENCODE_MEMORY_AUTODISTILL` | off | `1` enables the background auto-distiller. |
| `OPENCODE_MEMORY_MODEL` | distiller agent's model (Haiku) | `providerID/modelID` override for the distiller. |
| `OPENCODE_MEMORY_THROTTLE_MIN` | `15` | Minutes between auto-distills of the same session. |
| `OPENCODE_MEMORY_THROTTLE_MSGS` | `20` | New messages before an auto-distill fires. |
| `OPENCODE_MEMORY_STATE_MAX_KB` | `8` | Size guidance for `state.md`. |
| `OPENCODE_MEMORY_SEARCH_LIMIT` | `8` | Default entries returned by `memory_search`. |

## Layout

`.memory/` in each initialized project:

```
.memory/
  journal.md     append-only episodic journal (retrieved on demand)
  state.md       curated snapshot (safe to read whole)
  .cursor.json   distiller throttle state (git-ignored)
  .gitignore     ignores .cursor.json
```

`.memory/` is committable if you want memory to travel with the repo; ignore it if you'd rather keep it local.

## Development

```bash
bun install
bun run typecheck   # tsc --noEmit, strict
bun test            # pure-logic + scaffold integration tests
```

## License

MIT © 2026 Kyrielled
