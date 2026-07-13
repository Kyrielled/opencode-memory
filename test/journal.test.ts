import { describe, expect, it } from "bun:test"
import {
  formatEntry,
  isEntryStatus,
  parseJournal,
  renderEntries,
  searchEntries,
  type JournalEntry,
} from "../src/journal.js"

function entry(overrides: Partial<JournalEntry> = {}): JournalEntry {
  return {
    ts: "2026-07-13T18:00:00.000Z",
    sessionID: "ses_abc",
    subject: "auth flow",
    status: "found",
    body: "Login uses JWT in src/auth.ts",
    ...overrides,
  }
}

describe("journal format/parse", () => {
  it("round-trips a single entry", () => {
    const original = entry()
    expect(parseJournal(formatEntry(original))).toEqual([original])
  })

  it("parses multiple entries in order and skips malformed headers", () => {
    const text = `${formatEntry(entry({ subject: "first" }))}\n${formatEntry(
      entry({ subject: "second", status: "decided" }),
    )}\n## not a valid header\nstray body`
    expect(parseJournal(text).map((parsed) => parsed.subject)).toEqual(["first", "second"])
  })

  it("guards entry status", () => {
    expect(isEntryStatus("decided")).toBe(true)
    expect(isEntryStatus("nonsense")).toBe(false)
  })
})

describe("searchEntries", () => {
  const entries: JournalEntry[] = [
    entry({ subject: "auth flow", body: "jwt tokens" }),
    entry({ subject: "checkout race", body: "double spend on balance" }),
    entry({ subject: "auth refresh", body: "refresh token rotation" }),
  ]

  it("ranks by subject relevance and drops non-matches", () => {
    const hits = searchEntries(entries, "auth", 10)
    expect(hits).toHaveLength(2)
    expect(hits.every((hit) => hit.subject.includes("auth"))).toBe(true)
  })

  it("returns most-recent first for an empty subject", () => {
    const hits = searchEntries(entries, "", 2)
    expect(hits).toHaveLength(2)
    expect(hits[0]?.subject).toBe("auth refresh")
  })

  it("renders a friendly message when nothing matches", () => {
    expect(renderEntries(searchEntries(entries, "zzzznomatch", 5))).toBe("No matching memory entries.")
  })
})
