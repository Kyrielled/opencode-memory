import { access, appendFile, mkdir, readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"
import type { MemoryPaths } from "./paths.js"
import {
  AGENTS_MARKER,
  AGENTS_POINTER,
  COVERAGE_HEADER,
  JOURNAL_HEADER,
  MEMORY_GITIGNORE,
  SCOPE_SKELETON,
  STATE_HEADER,
} from "./templates.js"

export type InitMode = "generic" | "bb"

async function exists(path: string): Promise<boolean> {
  return access(path).then(
    () => true,
    () => false,
  )
}

/** Write `contents` only if `path` is absent. Returns true when it created the file. */
async function ensureFile(path: string, contents: string): Promise<boolean> {
  if (await exists(path)) return false
  await writeFile(path, contents, "utf8")
  return true
}

/** Idempotently ensure the project's AGENTS.md carries the memory pointer block. */
async function ensureAgentsPointer(root: string): Promise<boolean> {
  const agentsPath = join(root, "AGENTS.md")
  const existing = await readFile(agentsPath, "utf8").catch(() => undefined)
  if (existing === undefined) {
    await writeFile(agentsPath, `# Project rules\n\n${AGENTS_POINTER}\n`, "utf8")
    return true
  }
  if (existing.includes(AGENTS_MARKER)) return false
  await appendFile(agentsPath, `\n${AGENTS_POINTER}\n`, "utf8")
  return true
}

/** Scaffold the bug-bounty funnel (scope.md, coverage.md, notes/*, reports/). */
async function initBugBounty(root: string): Promise<string[]> {
  const created: string[] = []
  if (await ensureFile(join(root, "scope.md"), SCOPE_SKELETON)) created.push("scope.md")
  for (const dir of ["notes/leads", "notes/primitives", "notes/findings", "reports"]) {
    await mkdir(join(root, dir), { recursive: true })
  }
  if (await ensureFile(join(root, "notes/coverage.md"), COVERAGE_HEADER)) {
    created.push("notes/coverage.md")
  }
  created.push("notes/{leads,primitives,findings}/, reports/")
  return created
}

/**
 * Create every memory artifact for a project. Idempotent: existing files are
 * left untouched, so re-running never clobbers real notes.
 */
export async function initMemory(paths: MemoryPaths, mode: InitMode): Promise<string[]> {
  const created: string[] = []
  await mkdir(paths.dir, { recursive: true })
  if (await ensureFile(paths.journal, JOURNAL_HEADER)) created.push(".memory/journal.md")
  if (await ensureFile(paths.state, STATE_HEADER)) created.push(".memory/state.md")
  if (await ensureFile(paths.cursor, "{}\n")) created.push(".memory/.cursor.json")
  if (await ensureFile(join(paths.dir, ".gitignore"), MEMORY_GITIGNORE)) {
    created.push(".memory/.gitignore")
  }
  if (await ensureAgentsPointer(paths.root)) created.push("AGENTS.md pointer")
  if (mode === "bb") created.push(...(await initBugBounty(paths.root)))
  return created
}
