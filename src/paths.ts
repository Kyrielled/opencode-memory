import { join } from "node:path"

/** Directory (relative to a project root) that holds all memory artifacts. */
export const MEMORY_DIR = ".memory"

export type MemoryPaths = {
  /** The project root these paths are anchored to. */
  readonly root: string
  /** The `.memory/` directory. */
  readonly dir: string
  /** Append-only, timestamped episodic journal. */
  readonly journal: string
  /** Curated, size-capped snapshot of current durable state. */
  readonly state: string
  /** Per-session distiller cursor + throttle state (not committed). */
  readonly cursor: string
}

/** Resolve every memory artifact path for a given project directory. */
export function memoryPaths(projectDir: string): MemoryPaths {
  const dir = join(projectDir, MEMORY_DIR)
  return {
    root: projectDir,
    dir,
    journal: join(dir, "journal.md"),
    state: join(dir, "state.md"),
    cursor: join(dir, ".cursor.json"),
  }
}
