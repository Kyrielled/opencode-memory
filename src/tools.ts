import { tool, type ToolDefinition } from "@opencode-ai/plugin"
import { loadConfig } from "./config.js"
import {
  appendEntry,
  ENTRY_STATUSES,
  readEntries,
  renderEntries,
  searchEntries,
  type JournalEntry,
} from "./journal.js"
import { memoryPaths } from "./paths.js"
import { initMemory } from "./scaffold.js"

const memoryInit = tool({
  description:
    "Initialize the persistent memory scaffold for THIS project: .memory/ (journal + state), a lazy-load pointer in AGENTS.md. mode='bb' additionally scaffolds the bug-bounty funnel (scope.md, coverage.md, notes/, reports/). Idempotent — never clobbers existing files.",
  args: {
    mode: tool.schema
      .enum(["generic", "bb"])
      .default("generic")
      .describe("'generic' for any project; 'bb' adds bug-bounty scaffolding"),
  },
  async execute(args, ctx) {
    const created = await initMemory(memoryPaths(ctx.directory), args.mode)
    if (created.length === 0) {
      return `Memory already initialized (mode: ${args.mode}); nothing to create.`
    }
    return `Memory initialized (mode: ${args.mode}). Created:\n- ${created.join("\n- ")}`
  },
})

const memoryAppend = tool({
  description:
    "Append a distilled entry to THIS project's episodic memory journal. Use when you learn something worth persisting across sessions: a decision, a finding, a dead-end, or the current state. Keep the body tight.",
  args: {
    subject: tool.schema
      .string()
      .describe("Short subject/feature tag for retrieval, e.g. 'auth flow' or 'checkout race'"),
    status: tool.schema
      .enum(ENTRY_STATUSES)
      .describe("tried | found | decided | blocked | superseded"),
    body: tool.schema
      .string()
      .describe("The note: what was tried/found/decided, files touched, and anything that obsoletes an older entry"),
  },
  async execute(args, ctx) {
    const paths = memoryPaths(ctx.directory)
    const entry: JournalEntry = {
      ts: new Date().toISOString(),
      sessionID: ctx.sessionID,
      subject: args.subject,
      status: args.status,
      body: args.body,
    }
    await appendEntry(paths.journal, entry)
    return `Journaled [${args.status}] "${args.subject}".`
  },
})

const memorySearch = tool({
  description:
    "Retrieve the most relevant prior entries from THIS project's episodic memory for a subject/feature. Returns a small, ranked slice — call this at the START of a task instead of reading .memory/journal.md. An empty subject returns the most recent entries.",
  args: {
    subject: tool.schema
      .string()
      .describe("What you're about to work on, e.g. 'password reset flow'. Empty string = most recent."),
    limit: tool.schema
      .number()
      .int()
      .min(1)
      .max(50)
      .optional()
      .describe("Max entries to return (default 8)."),
  },
  async execute(args, ctx) {
    const cfg = loadConfig()
    const entries = await readEntries(memoryPaths(ctx.directory).journal)
    const hits = searchEntries(entries, args.subject, args.limit ?? cfg.searchDefaultLimit)
    return {
      title: `memory: ${hits.length} ${hits.length === 1 ? "entry" : "entries"}`,
      output: renderEntries(hits),
    }
  },
})

export function memoryTools(): Record<string, ToolDefinition> {
  return {
    memory_init: memoryInit,
    memory_append: memoryAppend,
    memory_search: memorySearch,
  }
}
