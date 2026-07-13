import type { Plugin } from "@opencode-ai/plugin"
import { loadConfig } from "./config.js"
import { DISTILLER_SYSTEM, isDistiller, runDistill } from "./distill.js"
import { memoryTools } from "./tools.js"

/**
 * opencode-memory — persistent, per-project episodic memory.
 *
 * - Tools: memory_init / memory_append / memory_search (see tools.ts).
 * - Auto-distiller: on session.idle (throttled) and session.compacted, a cheap
 *   model summarizes the session's new messages into `.memory/journal.md`.
 * - Compaction enrichment: persist task state into the compaction summary.
 *
 * The journal is retrieved on demand via memory_search — never auto-loaded — so
 * it never bloats the always-loaded prompt.
 */
export const MemoryPlugin: Plugin = async (input) => {
  const cfg = loadConfig()
  const deps = { client: input.client, cfg }

  return {
    tool: memoryTools(),

    event: async ({ event }) => {
      if (!cfg.autoDistill) return
      if (event.type === "session.idle" || event.type === "session.compacted") {
        await runDistill(deps, event.properties.sessionID).catch((error: unknown) => {
          console.error("[opencode-memory] distill failed:", error)
        })
      }
    },

    "experimental.session.compacting": async (_input, output) => {
      output.context.push(
        "Persist across compaction: current task status, key decisions made, and files/endpoints being actively worked on.",
      )
    },

    "experimental.chat.system.transform": async (input, output) => {
      if (input.sessionID !== undefined && isDistiller(input.sessionID)) {
        output.system = [DISTILLER_SYSTEM]
      }
    },
  }
}

export default MemoryPlugin
