import { spawn } from 'node:child_process'

const shellQuote = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`
const appleScriptString = (s: string) => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`

/** The command that opens a terminal window running `claude <args>` in `cwd`. */
export function terminalCommand(platform: string, claude: string, cwd: string, args: string[]) {
  // Session ids come from outside the app; only plain identifiers and flags are allowed through.
  if (!args.every(a => /^[\w.-]+$/.test(a))) throw new Error('Unexpected characters in session arguments')
  if (platform === 'darwin') {
    const command = `cd ${shellQuote(cwd)} && ${[claude, ...args].map(shellQuote).join(' ')}`
    return {
      file: 'osascript',
      args: ['-e', `tell application "Terminal" to do script ${appleScriptString(command)}`, '-e', 'tell application "Terminal" to activate'],
      cwd,
    }
  }
  if (platform === 'win32') return { file: 'cmd.exe', args: ['/c', 'start', '', 'cmd.exe', '/k', claude, ...args], cwd }
  return { file: 'x-terminal-emulator', args: ['-e', claude, ...args], cwd }
}

/** The command that opens a terminal window running Anthropic's installer for Claude Code. */
export function installCommand(platform: string) {
  const unix = 'curl -fsSL https://claude.ai/install.sh | bash'
  if (platform === 'darwin') {
    return {
      file: 'osascript',
      args: ['-e', `tell application "Terminal" to do script ${appleScriptString(unix)}`, '-e', 'tell application "Terminal" to activate'],
    }
  }
  if (platform === 'win32') return { file: 'powershell.exe', args: ['-NoExit', '-Command', 'irm https://claude.ai/install.ps1 | iex'] }
  return { file: 'x-terminal-emulator', args: ['-e', 'bash', '-c', `${unix}; exec bash`] }
}

const launch = (command: { file: string; args: string[]; cwd?: string }) =>
  spawn(command.file, command.args, { cwd: command.cwd, detached: true, stdio: 'ignore' }).unref()

export const openInTerminal = (claude: string, cwd: string, args: string[]) => launch(terminalCommand(process.platform, claude, cwd, args))
export const openInstaller = () => launch(installCommand(process.platform))
