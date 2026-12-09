import { randomUUID } from 'node:crypto'
import type { Options, Query, SDKResultMessage, query } from '@anthropic-ai/claude-agent-sdk'
import type { WorkerInfo } from '../shared/types'
import type { AttentionQueue } from './attention'
import { cannotReach } from './claude'
import { relayToUser, userMessage } from './permission'
import { styleGuide, styleNotes, type Style } from './style'

export type QueryFn = typeof query

type Deps = {
  query: QueryFn
  attention: AttentionQueue
  /** Called with the full list whenever a worker changes, to persist it and refresh the UI. */
  save: (workers: WorkerInfo[]) => void
  initial?: WorkerInfo[]
  /** Options applied to every worker session, e.g. which Claude Code binary to run. */
  options?: Options
  style: () => Style
}

type Run = { query: Query; queued: string[] }

const voice = (style: Style) => `\
You are working in the background for a user who reads what you write in a small speech bubble on their desktop. \
This is how you write to them: your updates as you go, your questions and your final report. It does not change how thoroughly you work.
- Lead with the outcome. Plain text: no markdown, backticks, bullets or headings.
- Your task was written for you by the user's assistant. The user has not read it, so do not refer to it as something they said.
${styleGuide(style)}`

/** Runs one Claude Code session per task. Each turn is its own process; follow-ups resume the session. */
export class Workers {
  private workers: WorkerInfo[]
  private runs = new Map<string, Run>()
  /** The levels each worker's session has been told, for the ones started or continued since launch. */
  private told = new Map<string, Style>()

  constructor(private deps: Deps) {
    this.workers = (deps.initial ?? []).map(w => (w.status === 'running' ? { ...w, status: 'interrupted' } : w))
    for (const w of this.workers.filter(w => w.status === 'interrupted')) {
      deps.attention
        .ask({ agent: w, kind: 'interrupted', text: `${w.label} was interrupted when I closed`, detail: w.task })
        .then(r => r.action === 'resume' && this.message(w.id, w.sessionId ? 'Continue where you left off.' : w.task))
    }
  }

  list(): WorkerInfo[] {
    return this.workers
  }

  sessionIds(): Set<string> {
    return new Set(this.workers.flatMap(w => w.sessionId ?? []))
  }

  start(spec: { cwd: string; task: string; label: string }): WorkerInfo {
    const worker: WorkerInfo = { id: randomUUID().slice(0, 8), ...spec, status: 'running' }
    this.workers.push(worker)
    void this.run(worker, spec.task)
    return worker
  }

  message(id: string, text: string) {
    const worker = this.find(id)
    const run = this.runs.get(id)
    if (run) run.queued.push(text)
    else void this.run(worker, text)
  }

  stop(id: string) {
    const worker = this.find(id)
    const run = this.runs.get(id)
    this.runs.delete(id)
    run?.query.close()
    this.deps.attention.cancel(id)
    worker.status = 'stopped'
    this.changed()
  }

  /** The user closed the agent: shut it down if it is running and forget it. Closing one that is already gone does nothing. */
  remove(id: string) {
    const index = this.workers.findIndex(w => w.id === id)
    if (index < 0) return
    this.stop(id)
    this.told.delete(id)
    this.workers.splice(index, 1)
    this.changed()
  }

  /** For app shutdown: ends every process but leaves the workers marked running, so they come back as interrupted. */
  stopAll() {
    for (const [id, run] of this.runs) {
      this.runs.delete(id)
      run.query.close()
    }
  }

  private find(id: string): WorkerInfo {
    const worker = this.workers.find(w => w.id === id)
    if (!worker) throw new Error(`No agent with id ${id}`)
    return worker
  }

  private changed() {
    this.deps.save(this.workers)
  }

  /** Adds a line to the worker's stream, unless it is empty or repeats the last one (a report is also the agent's last message). */
  private say(worker: WorkerInfo, text: string) {
    if (!text || worker.said?.at(-1) === text) return
    // ponytail: the stream keeps its latest 30 lines; the full transcript is in the session ("Open in terminal").
    worker.said = [...(worker.said ?? []), text].slice(-30)
    this.changed()
  }

  private async run(worker: WorkerInfo, text: string): Promise<void> {
    let endTurn!: () => void
    const turnEnded = new Promise<void>(r => (endTurn = r))
    const style = { ...this.deps.style() }
    // A new session reads the levels in its instructions. A resumed one keeps the instructions it began with.
    const notes = worker.sessionId ? styleNotes(this.told.get(worker.id), style) : []
    this.told.set(worker.id, style)
    // Streaming input with a single message: the stream stays open until the turn's result arrives.
    const prompt = (async function* () {
      yield userMessage([...notes, text].join('\n\n'))
      await turnEnded
    })()

    const q = this.deps.query({
      prompt,
      options: {
        ...this.deps.options,
        cwd: worker.cwd,
        resume: worker.sessionId,
        title: worker.label,
        systemPrompt: { type: 'preset', preset: 'claude_code', append: voice(style) },
        canUseTool: relayToUser(this.deps.attention, worker),
      },
    })
    const run: Run = { query: q, queued: [] }
    this.runs.set(worker.id, run)
    this.deps.attention.cancel(worker.id)
    worker.status = 'running'
    this.changed()

    let result: SDKResultMessage | undefined
    let crash: unknown
    try {
      for await (const message of q) {
        if ('session_id' in message && message.session_id) worker.sessionId = message.session_id
        if (message.type === 'assistant' && message.parent_tool_use_id === null) {
          this.say(worker, message.message.content.flatMap(b => (b.type === 'text' ? b.text : [])).join('').trim())
        }
        if (message.type === 'result') {
          result = message
          break
        }
      }
    } catch (error) {
      crash = error
    }
    endTurn()
    q.close()

    if (this.runs.get(worker.id) !== run) return // stopped while running
    this.runs.delete(worker.id)
    if (run.queued.length) return this.run(worker, run.queued.join('\n\n'))

    const open = worker.sessionId ? { cwd: worker.cwd, args: ['--resume', worker.sessionId] } : undefined
    if (result?.subtype === 'success' && !result.is_error) {
      worker.status = 'done'
      worker.lastResult = result.result
      this.say(worker, result.result.trim())
      void this.deps.attention.ask({ agent: worker, kind: 'done', text: `${worker.label} finished`, detail: result.result, open })
    } else {
      worker.status = 'failed'
      // No result at all means the session itself broke down, not that the agent reported a problem.
      const detail = !result ? cannotReach(crash) : result.subtype === 'success' ? result.result : result.errors.join('\n')
      worker.lastResult = detail
      this.say(worker, detail.trim())
      void this.deps.attention.ask({ agent: worker, kind: 'failed', text: `${worker.label} hit a problem`, detail, open })
    }
    this.changed()
  }
}
