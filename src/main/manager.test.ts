import { mkdirSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test, vi } from 'vitest'
import type { ChatLine, WorkerInfo } from '../shared/types'
import { AttentionQueue } from './attention'
import { channel } from './channel'
import { Manager, managerTools } from './manager'
import type { QueryFn } from './workers'

function fakeSdk() {
  const calls: { options: any; received: string[]; emit: (m: any) => void; end: () => void }[] = []
  const query = (({ prompt, options }: any) => {
    const out = channel<any>()
    const call = { options, received: [] as string[], emit: (m: any) => out.push(m), end: () => out.close() }
    calls.push(call)
    void (async () => {
      for await (const m of prompt) call.received.push(m.message.content)
    })()
    return Object.assign(out[Symbol.asyncIterator](), { close: () => out.close() })
  }) as unknown as QueryFn
  return { query, calls }
}

/** A Claude Code that cannot be talked to: the session breaks as soon as it is read. */
const broken = (message: string) =>
  (() =>
    Object.assign(
      (async function* () {
        throw new Error(message)
      })(),
      { close() {} },
    )) as unknown as QueryFn

function setup(workers: WorkerInfo[] = [], sessionId?: string, query?: QueryFn) {
  const sdk = { ...fakeSdk(), ...(query && { query }) }
  const chat: ChatLine[] = []
  const thinking: boolean[] = []
  const saveSession = vi.fn()
  const pet = { id: 'cat' as const, name: 'Biscuit', verbosity: 3, technicality: 5 }
  const manager = new Manager({
    query: sdk.query,
    attention: new AttentionQueue(() => {}),
    pet: () => pet,
    workers: () => workers,
    tools: [],
    cwd: '/tmp',
    sessionId,
    saveSession,
    onChat: line => chat.push(line),
    onThinking: t => thinking.push(t),
  })
  return { ...sdk, manager, chat, thinking, saveSession, workers, pet }
}

const tick = () => new Promise(r => setTimeout(r))
const says = (text: string) => ({ type: 'assistant', parent_tool_use_id: null, session_id: 'm-1', message: { content: [{ type: 'text', text }] } })
const result = { type: 'result', subtype: 'success', is_error: false, result: '', session_id: 'm-1' }

test("the first message starts a session that knows the pet's name, and the reply reaches the chat", async () => {
  const { manager, calls, chat, thinking, saveSession } = setup()

  manager.send('hello')
  await tick()
  expect(calls[0].options.systemPrompt).toContain('Biscuit')
  expect(calls[0].received).toEqual(['hello'])
  expect(thinking).toEqual([true])

  calls[0].emit(says('Hi there!'))
  calls[0].emit(result)
  await tick()

  expect(chat).toEqual([
    { from: 'user', text: 'hello' },
    { from: 'pet', text: 'Hi there!' },
  ])
  expect(thinking).toEqual([true, false])
  expect(saveSession).toHaveBeenCalledWith('m-1')
})

test('the session is told which character it is and how that character talks', async () => {
  const { manager, calls, pet } = setup()
  Object.assign(pet, { id: 'capybara' })

  manager.send('hello')
  await tick()

  expect(calls[0].options.systemPrompt).toContain('You are Biscuit, a capybara')
  expect(calls[0].options.systemPrompt).toMatch(/calm/i)
  expect(calls[0].options.systemPrompt).not.toMatch(/\bcat\b/)
})

test('the session is told how verbose the user wants the pet to be', async () => {
  const { manager, calls, pet } = setup()
  pet.verbosity = 2

  manager.send('hello')
  await tick()

  expect(calls[0].options.systemPrompt).toContain('Verbosity is 2 on a scale of 1 to 10')
})

test('a changed verbosity setting reaches the running session with the next message, once', async () => {
  const { manager, calls, pet } = setup()

  manager.send('one')
  pet.verbosity = 8
  manager.send('two')
  manager.send('three')
  await tick()

  expect(calls[0].received).toEqual(['one', '[verbosity is now 8 on the scale of 1 to 10]\n\ntwo', 'three'])
})

test('the session is told how technical the user wants the pet to be, and when that changes', async () => {
  const { manager, calls, pet } = setup()
  pet.technicality = 9

  manager.send('one')
  pet.technicality = 2
  manager.send('two')
  await tick()

  expect(calls[0].options.systemPrompt).toContain('Technicality is 9 on a scale of 1 to 10')
  expect(calls[0].received).toEqual(['one', '[technicality is now 2 on the scale of 1 to 10]\n\ntwo'])
})

test('a session carried over from an earlier launch is told the current levels', async () => {
  const { manager, calls } = setup([], 'm-0')

  manager.send('hello')
  await tick()

  expect(calls[0].received).toEqual([
    '[verbosity is now 3 on the scale of 1 to 10]\n\n[technicality is now 5 on the scale of 1 to 10]\n\nhello',
  ])
})

test('later messages go to the same session', async () => {
  const { manager, calls } = setup()
  manager.send('one')
  manager.send('two')
  await tick()
  expect(calls).toHaveLength(1)
  expect(calls[0].received).toEqual(['one', 'two'])
})

test('if the session process ends, the next message resumes the saved session', async () => {
  const { manager, calls } = setup([], 'm-0')
  manager.send('one')
  await tick()
  expect(calls[0].options.resume).toBe('m-0')

  calls[0].emit(result)
  calls[0].end()
  await tick()
  manager.send('two')
  await tick()

  expect(calls).toHaveLength(2)
  expect(calls[1].options.resume).toBe('m-1')
})

test('if Claude Code cannot be talked to, the pet says so and that it may need an update', async () => {
  const { manager, chat, thinking } = setup([], undefined, broken('Claude Code process exited with code 1'))

  manager.send('hello')
  await tick()

  const said = chat.at(-1)!
  expect(said.from).toBe('pet')
  expect(said.text).toContain("I can't communicate with Claude Code")
  expect(said.text).toContain('I might need an update')
  expect(said.text).toContain('Claude Code process exited with code 1')
  expect(thinking.at(-1)).toBe(false)
})

test('if the session stops without answering, the pet says it lost contact instead of thinking forever', async () => {
  const { manager, calls, chat, thinking } = setup()

  manager.send('hello')
  await tick()
  calls[0].end()
  await tick()

  expect(chat.at(-1)!.text).toContain("I can't communicate with Claude Code")
  expect(thinking.at(-1)).toBe(false)
})

test('agent status changes since the last message are noted for the manager, once', async () => {
  const { manager, calls, workers } = setup()
  workers.push({ id: 'a1', label: 'portal', cwd: '/p', task: 't', status: 'done', lastResult: 'Tests fixed.' })

  manager.send('how is it going?')
  manager.send('thanks')
  await tick()

  expect(calls[0].received[0]).toBe('[agent "portal" (a1) is now done: Tests fixed.]\n\nhow is it going?')
  expect(calls[0].received[1]).toBe('thanks')
})

test('the manager is told, once, when the user closes an agent', async () => {
  const { manager, calls, workers } = setup()
  workers.push({ id: 'a1', label: 'portal', cwd: '/p', task: 't', status: 'running' })

  manager.send('one')
  workers.length = 0
  manager.send('two')
  manager.send('three')
  await tick()

  expect(calls[0].received).toEqual(['one', '[agent a1 was closed by the user]\n\ntwo', 'three'])
})

test('start_agent refuses a folder outside the configured project folders', async () => {
  const root = mkdtempSync(join(tmpdir(), 'pet-manager-'))
  mkdirSync(join(root, 'portal'))
  const start = vi.fn(() => ({ id: 'a1', label: 'portal', cwd: '', task: '', status: 'running' as const }))
  const tools = managerTools({ start, list: () => [], message: vi.fn(), stop: vi.fn() }, () => [root])
  const startAgent = tools.find(t => t.name === 'start_agent')!

  const refused = await startAgent.handler({ folder: tmpdir(), task: 'x', name: 'x' }, undefined)
  expect(refused.isError).toBe(true)
  expect(start).not.toHaveBeenCalled()

  const ok = await startAgent.handler({ folder: join(root, 'portal'), task: 'fix it', name: 'portal fix' }, undefined)
  expect(ok.isError).toBeFalsy()
  expect(start).toHaveBeenCalledWith({ cwd: join(root, 'portal'), task: 'fix it', label: 'portal fix' })
})
