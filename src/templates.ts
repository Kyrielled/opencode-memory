/** Static file contents written by {@link initMemory}. Pure data. */

export const AGENTS_MARKER = "<!-- opencode-memory -->"

export const JOURNAL_HEADER = `# Episodic memory — journal

Append-only. One entry per block:

\`\`\`
## <iso-utc> · <sessionID> · <subject> · [tried|found|decided|blocked|superseded]

<distilled note>
\`\`\`

Retrieve relevant entries with the \`memory_search\` tool. Do NOT read this file
wholesale — it grows unbounded and will bloat context.
`

export const STATE_HEADER = `# Current state (curated)

A short, durable snapshot of what matters right now: architecture facts learned,
active decisions, open threads. Reconciled from the journal via \`/memory-sync\`.
Keep it small — it is safe to read whole, so it must stay cheap.
`

export const MEMORY_GITIGNORE = `.cursor.json
`

export const AGENTS_POINTER = `${AGENTS_MARKER}
## Episodic memory

Prior work on this project is journaled in \`.memory/journal.md\` (timestamped,
per session) and summarized in \`.memory/state.md\`.

- **Starting a task:** call the \`memory_search\` tool with the subject/feature
  you are about to work on to pull only the relevant prior findings and
  decisions. Do **not** read \`.memory/journal.md\` in full — it grows unbounded
  and will bloat context.
- \`.memory/state.md\` is a short curated snapshot; reading it whole is fine.
- New findings are auto-journaled in the background; append manually with the
  \`memory_append\` tool when you learn something worth keeping.
<!-- /opencode-memory -->`

export const SCOPE_SKELETON = `# <Program> — scope        STATUS: PENDING — scope unconfirmed
## In scope       | asset | type web/API/mobile | tier | notes |
## Out of scope
## Rules          DoS? · scanners? · rate-limit? · data-handling? · disclosure?
## Qualifying / Non-qualifying
## Reward grid
## Accounts       A=<role/org> · B=<role/org, cross-tenant> · creds location
## App model      what it does / money flows · tenancy · stack · new <30d features
`

export const COVERAGE_HEADER = `# Coverage checklist

Every endpoint / feature / object family / role, with a status:
\`[untested]\` → \`[killed]\` | \`[primitive]\` | \`[confirmed]\`.
Update as you test; unchecked rows + no time-box = keep going.

| area | surface | auth | status | notes |
|------|---------|------|--------|-------|
`
