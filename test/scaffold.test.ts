import { afterEach, beforeEach, describe, expect, it } from "bun:test"
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { memoryPaths } from "../src/paths.js"
import { initMemory } from "../src/scaffold.js"

async function exists(path: string): Promise<boolean> {
  return stat(path).then(
    () => true,
    () => false,
  )
}

describe("initMemory", () => {
  let dir: string

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "ocmem-"))
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it("scaffolds .memory and an AGENTS.md pointer in generic mode", async () => {
    const paths = memoryPaths(dir)
    const created = await initMemory(paths, "generic")
    expect(await exists(paths.journal)).toBe(true)
    expect(await exists(paths.state)).toBe(true)
    expect(await exists(paths.cursor)).toBe(true)
    const agents = await readFile(join(dir, "AGENTS.md"), "utf8")
    expect(agents).toContain("<!-- opencode-memory -->")
    expect(agents).toContain("memory_search")
    expect(created.length).toBeGreaterThan(0)
  })

  it("is idempotent", async () => {
    const paths = memoryPaths(dir)
    await initMemory(paths, "generic")
    expect(await initMemory(paths, "generic")).toEqual([])
  })

  it("adds the bug-bounty funnel in bb mode", async () => {
    await initMemory(memoryPaths(dir), "bb")
    expect(await exists(join(dir, "scope.md"))).toBe(true)
    expect(await exists(join(dir, "notes/coverage.md"))).toBe(true)
    expect(await exists(join(dir, "notes/leads"))).toBe(true)
    expect(await exists(join(dir, "reports"))).toBe(true)
  })

  it("preserves an existing AGENTS.md and appends the pointer once", async () => {
    const paths = memoryPaths(dir)
    await writeFile(join(dir, "AGENTS.md"), "# My rules\n\nExisting content.\n", "utf8")
    await initMemory(paths, "generic")
    await initMemory(paths, "generic")
    const agents = await readFile(join(dir, "AGENTS.md"), "utf8")
    expect(agents).toContain("Existing content.")
    expect(agents.split("<!-- opencode-memory -->").length - 1).toBe(1)
  })
})
