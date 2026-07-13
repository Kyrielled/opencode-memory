import { afterEach, describe, expect, it } from "bun:test"
import { loadConfig } from "../src/config.js"

const KEYS = [
  "OPENCODE_MEMORY_MODEL",
  "OPENCODE_MEMORY_AUTODISTILL",
  "OPENCODE_MEMORY_THROTTLE_MIN",
  "OPENCODE_MEMORY_THROTTLE_MSGS",
  "OPENCODE_MEMORY_STATE_MAX_KB",
  "OPENCODE_MEMORY_SEARCH_LIMIT",
]

afterEach(() => {
  for (const key of KEYS) delete process.env[key]
})

describe("loadConfig", () => {
  it("uses safe defaults", () => {
    const cfg = loadConfig()
    expect(cfg.autoDistill).toBe(false)
    expect(cfg.throttleMs).toBe(15 * 60_000)
    expect(cfg.throttleMsgs).toBe(20)
    expect(cfg.distillModel).toBe("")
    expect(cfg.stateMaxBytes).toBe(8 * 1024)
    expect(cfg.searchDefaultLimit).toBe(8)
  })

  it("applies env overrides", () => {
    process.env.OPENCODE_MEMORY_MODEL = "anthropic/claude-haiku"
    process.env.OPENCODE_MEMORY_AUTODISTILL = "1"
    process.env.OPENCODE_MEMORY_THROTTLE_MIN = "5"
    process.env.OPENCODE_MEMORY_THROTTLE_MSGS = "3"
    const cfg = loadConfig()
    expect(cfg.distillModel).toBe("anthropic/claude-haiku")
    expect(cfg.autoDistill).toBe(true)
    expect(cfg.throttleMs).toBe(5 * 60_000)
    expect(cfg.throttleMsgs).toBe(3)
  })

  it("ignores invalid numeric env values", () => {
    process.env.OPENCODE_MEMORY_THROTTLE_MSGS = "notanumber"
    expect(loadConfig().throttleMsgs).toBe(20)
  })
})
