import { expect, test } from 'vitest'
import { installCommand, terminalCommand } from './terminal'

test('the installer runs the official Claude Code install script in a visible terminal', () => {
  const mac = installCommand('darwin')
  expect(mac.file).toBe('osascript')
  expect(mac.args.join(' ')).toContain('do script "curl -fsSL https://claude.ai/install.sh | bash"')

  expect(installCommand('win32')).toEqual({
    file: 'powershell.exe',
    args: ['-NoExit', '-Command', 'irm https://claude.ai/install.ps1 | iex'],
  })
  expect(installCommand('linux')).toEqual({
    file: 'x-terminal-emulator',
    args: ['-e', 'bash', '-c', 'curl -fsSL https://claude.ai/install.sh | bash; exec bash'],
  })
})

test('on macOS, opens Terminal in the folder and runs claude with the arguments', () => {
  const { file, args } = terminalCommand('darwin', '/usr/local/bin/claude', '/Users/me/projects/portal', ['--resume', 'abc-123'])
  expect(file).toBe('osascript')
  expect(args.join(' ')).toContain(`cd '/Users/me/projects/portal' && '/usr/local/bin/claude' '--resume' 'abc-123'`)
})

test('a folder name with quotes cannot break out of the command', () => {
  const { args } = terminalCommand('darwin', 'claude', `/tmp/it's "odd"`, ['attach', 'x'])
  // Shell single-quote escaping, then AppleScript string escaping on top.
  expect(args.join(' ')).toContain(`cd '/tmp/it'\\\\''s \\"odd\\"' &&`)
})

test('session arguments that are not plain identifiers are rejected', () => {
  expect(() => terminalCommand('darwin', 'claude', '/tmp', ['--resume', 'x; rm -rf ~'])).toThrow()
})

test('on Windows and Linux, starts a terminal with claude as its command', () => {
  expect(terminalCommand('win32', 'claude.exe', 'C:\\p', ['attach', 'x'])).toEqual({
    file: 'cmd.exe',
    args: ['/c', 'start', '', 'cmd.exe', '/k', 'claude.exe', 'attach', 'x'],
    cwd: 'C:\\p',
  })
  expect(terminalCommand('linux', 'claude', '/p', ['attach', 'x'])).toEqual({
    file: 'x-terminal-emulator',
    args: ['-e', 'claude', 'attach', 'x'],
    cwd: '/p',
  })
})
