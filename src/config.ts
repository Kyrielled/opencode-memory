/**
 * Runtime configuration for the memory plugin.
 *
 * All knobs are environment-overridable so behaviour can be tuned per machine
 * without editing code. Defaults are chosen so the auto-distiller costs little:
 * it runs a cheap model over message deltas, throttled.
 */

export type MemoryConfig = {
  /** "providerID/modelID" for the distiller. Empty = resolve a cheap model at runtime. */
  readonly distillModel: string
  /** Master switch for the background auto-distiller (opt-in). */
  readonly autoDistill: boolean
  /** Minimum time between auto-distills of the same session. */
  readonly throttleMs: number
  /** Minimum number of new messages before an auto-distill fires. */
  readonly throttleMsgs: number
  /** Hard size cap for the always-loadable state.md snapshot. */
  readonly stateMaxBytes: number
  /** Default number of journal entries memory_search returns. */
  readonly searchDefaultLimit: number
}

function intEnv(name: string, fallback: number): number {
  const raw = process.env[name]
  if (raw === undefined) return fallback
  const parsed = Number.parseInt(raw, 10)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback
}

export function loadConfig(): MemoryConfig {
  return {
    distillModel: process.env.OPENCODE_MEMORY_MODEL?.trim() ?? "",
    autoDistill: process.env.OPENCODE_MEMORY_AUTODISTILL === "1",
    throttleMs: intEnv("OPENCODE_MEMORY_THROTTLE_MIN", 15) * 60_000,
    throttleMsgs: intEnv("OPENCODE_MEMORY_THROTTLE_MSGS", 20),
    stateMaxBytes: intEnv("OPENCODE_MEMORY_STATE_MAX_KB", 8) * 1024,
    searchDefaultLimit: intEnv("OPENCODE_MEMORY_SEARCH_LIMIT", 8),
  }
}
