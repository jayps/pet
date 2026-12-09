import { execFile, execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, join } from 'node:path'

/**
 * Apps launched from Finder or a desktop menu get a bare PATH. Agents need the user's real one
 * to find the tools their MCP servers run (npx, uvx, ...), so borrow it from a login shell.
 */
export function adoptShellPath() {
  if (process.platform === 'win32' || !process.env.SHELL) return
  try {
    const path = execFileSync(process.env.SHELL, ['-ilc', 'printf %s "$PATH"'], { encoding: 'utf8', timeout: 5_000 })
    if (path) process.env.PATH = path
  } catch {
    // Keep the PATH we were given.
  }
}

/**
 * What the pet says when a session itself broke down, as opposed to an agent reporting an error.
 * The app drives whatever Claude Code is installed, which updates on its own and can outgrow us.
 */
export function cannotReach(error?: unknown) {
  const reason = error instanceof Error ? error.message : error ? String(error) : 'it stopped without answering'
  return `I can't communicate with Claude Code (${reason}). If it has been updated recently, I might need an update too.`
}

/** The user's installed Claude Code CLI: it runs every session, and is used to watch other sessions and open terminals. */
export function findClaude(): string | undefined {
  const exe = process.platform === 'win32' ? 'claude.exe' : 'claude'
  const dirs = [
    ...(process.env.PATH ?? '').split(delimiter),
    join(homedir(), '.local', 'bin'),
    join(homedir(), '.claude', 'local'),
    '/opt/homebrew/bin',
    '/usr/local/bin',
  ]
  return dirs.map(dir => join(dir, exe)).find(existsSync)
}

export type ClaudeStatus = 'ready' | 'signed-out' | 'missing'

export function claudeStatus(claude: string | undefined): Promise<ClaudeStatus> {
  if (!claude) return Promise.resolve('missing')
  return new Promise(resolve =>
    execFile(claude, ['auth', 'status'], { timeout: 8_000 }, (_error, stdout) => {
      try {
        resolve(JSON.parse(stdout).loggedIn ? 'ready' : 'signed-out')
      } catch {
        resolve('signed-out')
      }
    }),
  )
}
