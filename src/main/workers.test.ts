import { expect, test, vi } from 'vitest'
import type { WorkerInfo } from '../shared/types'
import { AttentionQueue } from './attention'
import { channel } from './channel'
import { Workers, type QueryFn } from './workers'

/** Stands in for the Agent SDK: records each query() call and lets the test play the agent's side. */
function fakeSdk() {
  const calls: {
    options: any
    text: Promise<string>
    emit: (message: any) => void
    closed: boolean
  }[] = []
  const query = (({ prompt, options }: any) => {
    const out = channel<any>()
    const call = {
      options,
      text: (prompt as AsyncIterable<any>)[Symbol.asyncIterator]().next().then(r => r.value.message.content as string),
      emit: (m: any) => out.push(m),
      closed: false,
    }
    calls.push(call)
    return Object.assign(out[Symbol.asyncIterator](), {
      close() {
        call.closed = true
        out.close()
      },
    })
  }) as unknown as QueryFn
  return { query, calls }
}

function setup(initial?: WorkerInfo[], query?: QueryFn) {
  const sdk = { ...fakeSdk(), ...(query && { query }) }
  const attention = new AttentionQueue(() => {})
  const save = vi.fn()
  const style = { verbosity: 3, technicality: 5 }
  const workers = new Workers({ query: sdk.query, attention, save, initial, style: () => style })
  return { ...sdk, attention, workers, save, style }
}

const success = { type: 'result', subtype: 'success', is_error: false, result: 'All tests pass.', session_id: 's-1' }
const says = (text: string, parent: string | null = null) => ({
  type: 'assistant',
  parent_tool_use_id: parent,
  session_id: 's-1',
  message: { content: [{ type: 'text', text }] },
})
const tick = () => new Promise(r => setTimeout(r))

test('start() returns at once with a running worker and hands the task and folder to the agent', async () => {
  const { workers, calls } = setup()

  const w = workers.start({ cwd: '/p/portal', task: 'fix the tests', label: 'portal' })

  expect(w).toMatchObject({ label: 'portal', cwd: '/p/portal', status: 'running' })
  expect(calls[0].options.cwd).toBe('/p/portal')
  expect(await calls[0].text).toBe('fix the tests')
})

test("the agent's question is put to the user and their answer handed back", async () => {
  const { workers, calls, attention } = setup()
  const w = workers.start({ cwd: '/p', task: 't', label: 'portal' })
  const questions = [{ question: 'Which branch?', options: [{ label: 'main' }, { label: 'dev' }] }]

  const decision = calls[0].options.canUseTool('AskUserQuestion', { questions }, {})
  expect(attention.items[0]).toMatchObject({ kind: 'question', agent: { id: w.id }, questions })
  attention.reply(attention.items[0].id, { answers: { 'Which branch?': 'dev' } })

  expect(await decision).toEqual({
    behavior: 'allow',
    updatedInput: { questions, answers: { 'Which branch?': 'dev' } },
  })
})

test('a permission prompt is shown with its command and follows the user decision', async () => {
  const { workers, calls, attention } = setup()
  workers.start({ cwd: '/p', task: 't', label: 'portal' })
  const { canUseTool } = calls[0].options

  const allowed = canUseTool('Bash', { command: 'npm test' }, { title: 'Claude wants to run npm test' })
  expect(attention.items[0]).toMatchObject({ kind: 'permission', text: 'Claude wants to run npm test', detail: 'npm test' })
  attention.reply(attention.items[0].id, { allow: true })
  expect(await allowed).toEqual({ behavior: 'allow', updatedInput: { command: 'npm test' } })

  const denied = canUseTool('Bash', { command: 'rm -rf /' }, {})
  attention.reply(attention.items[0].id, { allow: false })
  expect(await denied).toMatchObject({ behavior: 'deny' })
})

test('a successful result marks the worker done, records its session and tells the user', async () => {
  const { workers, calls, attention, save } = setup()
  const w = workers.start({ cwd: '/p', task: 't', label: 'portal' })

  calls[0].emit(success)
  await tick()

  expect(workers.list()[0]).toMatchObject({ id: w.id, status: 'done', sessionId: 's-1', lastResult: 'All tests pass.' })
  expect(attention.items[0]).toMatchObject({
    kind: 'done',
    detail: 'All tests pass.',
    open: { cwd: '/p', args: ['--resume', 's-1'] },
  })
  expect(calls[0].closed).toBe(true)
  expect(save).toHaveBeenLastCalledWith(workers.list())
})

test('what the agent says along the way is kept as its stream, ending with its report', async () => {
  const { workers, calls, save } = setup()
  workers.start({ cwd: '/p', task: 't', label: 'portal' })
  const saves = save.mock.calls.length

  calls[0].emit(says('Looking at the tests.'))
  await tick()
  expect(workers.list()[0].said).toEqual(['Looking at the tests.'])
  expect(save.mock.calls.length).toBeGreaterThan(saves)

  calls[0].emit(says('Reading files.', 'tool-1')) // a helper the agent started: not its own voice
  calls[0].emit(says('All tests pass.'))
  calls[0].emit(success)
  await tick()
  expect(workers.list()[0].said).toEqual(['Looking at the tests.', 'All tests pass.'])
})

test('a report or a problem that the agent never voiced still lands in its stream', async () => {
  const { workers, calls } = setup()
  workers.start({ cwd: '/p', task: 't', label: 'one' })
  workers.start({ cwd: '/p', task: 't', label: 'two' })

  calls[0].emit(success)
  calls[1].emit({ type: 'result', subtype: 'error_during_execution', is_error: true, errors: ['boom'], session_id: 's-2' })
  await tick()

  expect(workers.list().map(w => w.said)).toEqual([['All tests pass.'], ['boom']])
})

test('agents are told how verbose and how technical to be', () => {
  const { workers, calls, style } = setup()
  style.verbosity = 2
  style.technicality = 9

  workers.start({ cwd: '/p', task: 't', label: 'portal' })

  const { systemPrompt } = calls[0].options
  expect(systemPrompt).toMatchObject({ type: 'preset', preset: 'claude_code' })
  expect(systemPrompt.append).toContain('Verbosity is 2 on a scale of 1 to 10')
  expect(systemPrompt.append).toContain('Technicality is 9 on a scale of 1 to 10')
})

test('a level changed after an agent started reaches it with its next instruction', async () => {
  const { workers, calls, style } = setup()
  const w = workers.start({ cwd: '/p', task: 't', label: 'portal' })
  calls[0].emit(success)
  await tick()

  style.verbosity = 8
  workers.message(w.id, 'now update the docs')

  expect(await calls[1].text).toBe('[verbosity is now 8 on the scale of 1 to 10]\n\nnow update the docs')
})

test('an error result marks the worker failed', async () => {
  const { workers, calls, attention } = setup()
  workers.start({ cwd: '/p', task: 't', label: 'portal' })

  calls[0].emit({ type: 'result', subtype: 'error_during_execution', is_error: true, errors: ['boom'], session_id: 's-1' })
  await tick()

  expect(workers.list()[0].status).toBe('failed')
  expect(attention.items[0]).toMatchObject({ kind: 'failed', detail: 'boom' })
})

test('an agent that cannot talk to Claude Code fails with a note that the pet may need an update', async () => {
  const broken = (() =>
    Object.assign(
      (async function* () {
        throw new Error('Claude Code process exited with code 1')
      })(),
      { close() {} },
    )) as unknown as QueryFn
  const { workers, attention } = setup(undefined, broken)

  workers.start({ cwd: '/p', task: 'fix it', label: 'portal' })
  await tick()

  expect(workers.list()[0].status).toBe('failed')
  expect(attention.items[0].kind).toBe('failed')
  expect(attention.items[0].detail).toContain("I can't communicate with Claude Code")
  expect(attention.items[0].detail).toContain('I might need an update')
  expect(attention.items[0].detail).toContain('Claude Code process exited with code 1')
})

test('messaging a finished worker resumes its session', async () => {
  const { workers, calls } = setup()
  const w = workers.start({ cwd: '/p', task: 't', label: 'portal' })
  calls[0].emit(success)
  await tick()

  workers.message(w.id, 'now update the docs')

  expect(workers.list()[0].status).toBe('running')
  expect(calls[1].options.resume).toBe('s-1')
  expect(await calls[1].text).toBe('now update the docs')
})

test('a message sent while the worker is busy is delivered when its turn ends', async () => {
  const { workers, calls, attention } = setup()
  const w = workers.start({ cwd: '/p', task: 't', label: 'portal' })

  workers.message(w.id, 'also bump the version')
  expect(calls).toHaveLength(1)
  calls[0].emit(success)
  await tick()

  expect(await calls[1].text).toBe('also bump the version')
  expect(workers.list()[0].status).toBe('running')
  expect(attention.items).toHaveLength(0)
})

test('stop() ends the run and withdraws its pending prompts', async () => {
  const { workers, calls, attention } = setup()
  const w = workers.start({ cwd: '/p', task: 't', label: 'portal' })
  const decision = calls[0].options.canUseTool('Bash', { command: 'ls' }, {})

  workers.stop(w.id)
  await tick()

  expect(calls[0].closed).toBe(true)
  expect(workers.list()[0].status).toBe('stopped')
  expect(attention.items).toHaveLength(0)
  expect(await decision).toMatchObject({ behavior: 'deny' })
})

test('closing an agent shuts it down, clears what it had waiting on the user and forgets it', async () => {
  const { workers, calls, attention, save } = setup()
  const busy = workers.start({ cwd: '/p', task: 't', label: 'busy' })
  const finished = workers.start({ cwd: '/p', task: 't', label: 'finished' })
  const kept = workers.start({ cwd: '/p', task: 't', label: 'kept' })
  const decision = calls[0].options.canUseTool('Bash', { command: 'ls' }, {})
  calls[1].emit(success)
  await tick()
  expect(attention.items.map(i => i.kind)).toEqual(['permission', 'done'])

  workers.remove(busy.id)
  workers.remove(finished.id)
  workers.remove(finished.id) // a second click on the same close button
  await tick()

  expect(calls[0].closed).toBe(true)
  expect(await decision).toMatchObject({ behavior: 'deny' })
  expect(attention.items).toHaveLength(0)
  expect(workers.list().map(w => w.id)).toEqual([kept.id])
  expect(calls[2].closed).toBe(false)
  expect(save).toHaveBeenLastCalledWith(workers.list())
})

test('workers that were running when the app last quit come back as interrupted', () => {
  const { workers, attention } = setup([
    { id: 'a', label: 'portal', cwd: '/p', task: 't', status: 'running', sessionId: 's-9' },
    { id: 'b', label: 'ada', cwd: '/a', task: 't', status: 'done' },
  ])

  expect(workers.list().map(w => w.status)).toEqual(['interrupted', 'done'])
  expect(attention.items).toHaveLength(1)
  expect(attention.items[0]).toMatchObject({ kind: 'interrupted', agent: { id: 'a' } })
})

test('choosing to resume an interrupted worker continues its session', async () => {
  const { workers, calls, attention } = setup([
    { id: 'a', label: 'portal', cwd: '/p', task: 't', status: 'running', sessionId: 's-9' },
  ])

  attention.reply(attention.items[0].id, { action: 'resume' })
  await tick()

  expect(calls[0].options.resume).toBe('s-9')
  expect(workers.list()[0].status).toBe('running')
})
