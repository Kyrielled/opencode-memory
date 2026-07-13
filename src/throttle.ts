import { readFile, writeFile } from "node:fs/promises"

/**
 * Per-session distiller state, persisted to `.memory/.cursor.json`. Tracks the
 * last message distilled per session (so only deltas are re-summarized) and the
 * id of the reusable distiller session. This file is plugin-internal state, not
 * an untrusted boundary — a corrupt file simply resets the throttle.
 */

export type SessionCursor = {
  readonly lastMessageID: string
  readonly lastAt: number
}

export type CursorState = {
  distillerSessionID?: string
  sessions: Record<string, SessionCursor>
}

export type ThrottleConfig = {
  readonly throttleMs: number
  readonly throttleMsgs: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function toCursor(value: unknown): SessionCursor | undefined {
  if (!isRecord(value)) return undefined
  const { lastMessageID, lastAt } = value
  if (typeof lastMessageID === "string" && typeof lastAt === "number") {
    return { lastMessageID, lastAt }
  }
  return undefined
}

export function parseCursor(text: string): CursorState {
  if (text.trim() === "") return { sessions: {} }
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { sessions: {} }
  }
  if (!isRecord(raw)) return { sessions: {} }
  const sessions: Record<string, SessionCursor> = {}
  const rawSessions = raw["sessions"]
  if (isRecord(rawSessions)) {
    for (const [id, value] of Object.entries(rawSessions)) {
      const cursor = toCursor(value)
      if (cursor) sessions[id] = cursor
    }
  }
  const distiller = raw["distillerSessionID"]
  return typeof distiller === "string"
    ? { distillerSessionID: distiller, sessions }
    : { sessions }
}

export async function readCursor(path: string): Promise<CursorState> {
  const text = await readFile(path, "utf8").catch(() => "")
  return parseCursor(text)
}

export async function writeCursor(path: string, state: CursorState): Promise<void> {
  await writeFile(path, `${JSON.stringify(state, null, 2)}\n`, "utf8")
}

/** Fire when there is new work AND (enough of it, OR enough time has elapsed). */
export function dueForDistill(
  cursor: SessionCursor | undefined,
  newMessages: number,
  now: number,
  cfg: ThrottleConfig,
): boolean {
  if (newMessages <= 0) return false
  if (newMessages >= cfg.throttleMsgs) return true
  return cursor !== undefined && now - cursor.lastAt >= cfg.throttleMs
}
