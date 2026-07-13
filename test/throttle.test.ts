import { describe, expect, it } from "bun:test"
import { dueForDistill, parseCursor, type SessionCursor, type ThrottleConfig } from "../src/throttle.js"

const cfg: ThrottleConfig = { throttleMs: 900_000, throttleMsgs: 20 }

describe("parseCursor", () => {
  it("returns empty state for empty input", () => {
    expect(parseCursor("")).toEqual({ sessions: {} })
  })

  it("returns empty state for corrupt json", () => {
    expect(parseCursor("{not json")).toEqual({ sessions: {} })
  })

  it("round-trips a valid state", () => {
    const state = parseCursor(
      JSON.stringify({ distillerSessionID: "ses_d", sessions: { ses_a: { lastMessageID: "msg_1", lastAt: 5 } } }),
    )
    expect(state.distillerSessionID).toBe("ses_d")
    expect(state.sessions["ses_a"]).toEqual({ lastMessageID: "msg_1", lastAt: 5 })
  })

  it("drops malformed session cursors", () => {
    const state = parseCursor(
      JSON.stringify({ sessions: { bad: { lastMessageID: "x" }, ok: { lastMessageID: "y", lastAt: 1 } } }),
    )
    expect(state.sessions["bad"]).toBeUndefined()
    expect(state.sessions["ok"]).toBeDefined()
  })
})

describe("dueForDistill", () => {
  it("never fires without new messages", () => {
    expect(dueForDistill(undefined, 0, 0, cfg)).toBe(false)
  })

  it("fires when enough new messages accumulate", () => {
    expect(dueForDistill(undefined, 20, 0, cfg)).toBe(true)
  })

  it("waits on a few messages when little time has elapsed", () => {
    const cursor: SessionCursor = { lastMessageID: "m", lastAt: 0 }
    expect(dueForDistill(cursor, 3, 1_000, cfg)).toBe(false)
  })

  it("fires on a few messages once enough time has elapsed", () => {
    const cursor: SessionCursor = { lastMessageID: "m", lastAt: 0 }
    expect(dueForDistill(cursor, 3, 900_000, cfg)).toBe(true)
  })

  it("does not fire on first sighting with only a few messages", () => {
    expect(dueForDistill(undefined, 3, 900_000, cfg)).toBe(false)
  })
})
