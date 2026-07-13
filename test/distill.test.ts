import { describe, expect, it } from "bun:test"
import { buildTranscript, parseModel } from "../src/distill.js"

describe("parseModel", () => {
  it("splits provider and model", () => {
    expect(parseModel("anthropic/claude-haiku-4")).toEqual({ providerID: "anthropic", modelID: "claude-haiku-4" })
  })

  it("keeps slashes in the model id", () => {
    expect(parseModel("openrouter/vendor/model")).toEqual({ providerID: "openrouter", modelID: "vendor/model" })
  })

  it("rejects specs without a usable slash", () => {
    expect(parseModel("bogus")).toBeUndefined()
    expect(parseModel("/x")).toBeUndefined()
    expect(parseModel("x/")).toBeUndefined()
  })
})

describe("buildTranscript", () => {
  const messages = [
    { info: { id: "m1", role: "user" }, parts: [{ type: "text", text: "do X" }] },
    { info: { id: "m2", role: "assistant" }, parts: [{ type: "text", text: "did X" }] },
    { info: { id: "m3", role: "user" }, parts: [{ type: "text", text: "now Y" }] },
  ]

  it("includes every message when there is no cursor", () => {
    const result = buildTranscript(messages, undefined)
    expect(result.count).toBe(3)
    expect(result.latestID).toBe("m3")
    expect(result.text).toContain("do X")
    expect(result.text).toContain("now Y")
  })

  it("returns only messages after the cursor", () => {
    const result = buildTranscript(messages, "m2")
    expect(result.count).toBe(1)
    expect(result.text).toContain("now Y")
    expect(result.text).not.toContain("do X")
  })

  it("treats an unknown cursor as no cursor", () => {
    expect(buildTranscript(messages, "unknown").count).toBe(3)
  })
})
