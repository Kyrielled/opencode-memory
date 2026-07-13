import { appendFile, readFile } from "node:fs/promises"

/**
 * The episodic journal: an append-only Markdown file of timestamped, per-session
 * entries. It is NEVER auto-loaded into a session's context — it is read only
 * on demand through {@link searchEntries}, so it can grow without bloating the
 * always-loaded prompt.
 */

export const ENTRY_STATUSES = ["tried", "found", "decided", "blocked", "superseded"] as const
export type EntryStatus = (typeof ENTRY_STATUSES)[number]

export type JournalEntry = {
  /** ISO-8601 UTC timestamp. */
  readonly ts: string
  /** Session that produced the entry. */
  readonly sessionID: string
  /** Short subject/feature tag used for retrieval. */
  readonly subject: string
  /** What kind of note this is. */
  readonly status: EntryStatus
  /** The distilled note itself. */
  readonly body: string
}

const HEADER = /^## (\S+) · (\S+) · (.+) · \[([a-z]+)\]$/

export function isEntryStatus(value: string): value is EntryStatus {
  return (ENTRY_STATUSES as readonly string[]).includes(value)
}

export function formatEntry(entry: JournalEntry): string {
  const body = entry.body.trim()
  return `## ${entry.ts} · ${entry.sessionID} · ${entry.subject} · [${entry.status}]\n\n${body}\n`
}

/** Parse the raw journal text into entries. Malformed headers are skipped. */
export function parseJournal(text: string): JournalEntry[] {
  const entries: JournalEntry[] = []
  let ts: string | undefined
  let sessionID: string | undefined
  let subject: string | undefined
  let status: EntryStatus | undefined
  let body: string[] = []

  const flush = (): void => {
    if (ts && sessionID && subject && status) {
      entries.push({ ts, sessionID, subject, status, body: body.join("\n").trim() })
    }
  }

  for (const line of text.split("\n")) {
    const match = HEADER.exec(line)
    if (match) {
      flush()
      const [, mTs, mSession, mSubject, mStatus] = match
      ts = mTs
      sessionID = mSession
      subject = mSubject?.trim()
      status = mStatus && isEntryStatus(mStatus) ? mStatus : undefined
      body = []
    } else {
      body.push(line)
    }
  }
  flush()
  return entries
}

export async function appendEntry(journalPath: string, entry: JournalEntry): Promise<void> {
  await appendFile(journalPath, `\n${formatEntry(entry)}`, "utf8")
}

export async function readEntries(journalPath: string): Promise<JournalEntry[]> {
  const text = await readFile(journalPath, "utf8").catch(() => "")
  return parseJournal(text)
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 3)
}

function scoreEntry(entry: JournalEntry, tokens: readonly string[]): number {
  const subject = entry.subject.toLowerCase()
  const haystack = `${subject} ${entry.body.toLowerCase()}`
  let score = 0
  for (const token of tokens) {
    if (subject.includes(token)) score += 3
    else if (haystack.includes(token)) score += 1
  }
  return score
}

/**
 * Return the most relevant entries for a subject, newest-first on ties.
 * An empty subject returns the most recent `limit` entries.
 */
export function searchEntries(
  entries: readonly JournalEntry[],
  subject: string,
  limit: number,
): JournalEntry[] {
  const tokens = tokenize(subject)
  if (tokens.length === 0) {
    return entries.slice(-limit).reverse()
  }
  return entries
    .map((entry, index) => ({ entry, index, score: scoreEntry(entry, tokens) }))
    .filter((ranked) => ranked.score > 0)
    .sort((a, b) => b.score - a.score || b.index - a.index)
    .slice(0, limit)
    .map((ranked) => ranked.entry)
}

export function renderEntries(entries: readonly JournalEntry[]): string {
  if (entries.length === 0) return "No matching memory entries."
  return entries.map(formatEntry).join("\n")
}
