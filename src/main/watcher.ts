import { execFile } from 'node:child_process'

/** One entry of `claude agents --json`. Background sessions report `state`, interactive ones `status`. */
export type ClaudeSession = {
  id?: string
  sessionId: string
  name?: string
  cwd: string
  kind: string
  state?: string
  status?: string
  waitingFor?: unknown
}

const blocked = (s: ClaudeSession) => (s.state ?? s.status) === 'blocked' || s.waitingFor != null

/** Sessions that started waiting on the user between two polls. `prev` is null on the first poll. */
export function newlyBlocked(prev: ClaudeSession[] | null, next: ClaudeSession[], own: Set<string>): ClaudeSession[] {
  if (!prev) return []
  const wasBlocked = new Set(prev.filter(blocked).map(s => s.sessionId))
  return next.filter(s => blocked(s) && !wasBlocked.has(s.sessionId) && !own.has(s.sessionId))
}

/** Polls every Claude Code session on the machine and reports the ones that start waiting on the user. */
export function watchSessions(
  claudePath: string,
  own: () => Set<string>,
  onBlocked: (s: ClaudeSession) => void,
  intervalMs = 10_000,
): () => void {
  let prev: ClaudeSession[] | null = null
  const poll = () =>
    execFile(claudePath, ['agents', '--json'], { timeout: 8_000 }, (err, stdout) => {
      if (err) return
      let next: ClaudeSession[]
      try {
        next = JSON.parse(stdout)
      } catch {
        return
      }
      newlyBlocked(prev, next, own()).forEach(onBlocked)
      prev = next
    })
  poll()
  const timer = setInterval(poll, intervalMs)
  return () => clearInterval(timer)
}
