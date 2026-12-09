import { existsSync } from 'node:fs'
import { createSdkMcpServer, tool, type Options, type Query, type SdkMcpToolDefinition, type SDKUserMessage } from '@anthropic-ai/claude-agent-sdk'
import { z } from 'zod'
import type { ChatLine, PetId, WorkerInfo } from '../shared/types'
import type { AttentionQueue } from './attention'
import { channel } from './channel'
import { cannotReach } from './claude'
import { isInsideRoots, listFolders } from './folders'
import { relayToUser, userMessage } from './permission'
import { styleGuide, styleNotes, type Style } from './style'
import type { QueryFn } from './workers'

type WorkerControls = {
  start: (spec: { cwd: string; task: string; label: string }) => WorkerInfo
  list: () => WorkerInfo[]
  message: (id: string, text: string) => void
  stop: (id: string) => void
}

const text = (value: unknown, isError = false) => ({
  content: [{ type: 'text' as const, text: typeof value === 'string' ? value : JSON.stringify(value, null, 1) }],
  isError,
})

/** Runs a handler and turns a thrown error into a tool error the model can read. */
const guarded =
  <A>(handler: (args: A) => unknown | Promise<unknown>) =>
  async (args: A) => {
    try {
      return text(await handler(args))
    } catch (error) {
      return text(error instanceof Error ? error.message : String(error), true)
    }
  }

/** The pet's own tools: everything it can do to agents on this machine. */
export function managerTools(workers: WorkerControls, roots: () => string[]): SdkMcpToolDefinition<any>[] {
  return [
    tool(
      'list_folders',
      "List sub-folders of a project folder. Call with no path to see the user's top-level project folders. `git: true` marks a git repository.",
      { path: z.string().optional() },
      guarded(async ({ path }) => (path ? listFolders(path, roots()) : roots().map(r => ({ name: r, path: r })))),
    ),
    tool(
      'start_agent',
      'Start a background Claude Code agent on a task in a folder. Returns immediately; the agent keeps working on its own.',
      {
        folder: z.string().describe('Absolute path of the folder the agent works in, from list_folders'),
        task: z.string().describe('A complete brief. The agent has not seen your conversation with the user.'),
        name: z.string().describe('Short label shown to the user, e.g. "portal: fix login test"'),
      },
      guarded(({ folder, task, name }) => {
        if (!isInsideRoots(folder, roots())) throw new Error(`${folder} is outside the configured project folders`)
        if (!existsSync(folder)) throw new Error(`${folder} does not exist`)
        const worker = workers.start({ cwd: folder, task, label: name })
        return `Started agent ${worker.id}.`
      }),
    ),
    tool(
      'list_agents',
      'List the agents you have started, with their status and latest result.',
      {},
      guarded(() => workers.list().map(({ id, label, cwd, status, task, lastResult }) => ({ id, label, cwd, status, task, lastResult }))),
    ),
    tool(
      'message_agent',
      'Send a follow-up instruction to an agent. A busy agent receives it when its current turn ends; a finished one is resumed.',
      { id: z.string(), message: z.string() },
      guarded(({ id, message }) => {
        workers.message(id, message)
        return 'Sent.'
      }),
    ),
    tool(
      'stop_agent',
      'Stop a running agent.',
      { id: z.string() },
      guarded(({ id }) => {
        workers.stop(id)
        return 'Stopped.'
      }),
    ),
  ]
}

type Pet = { id: PetId; name: string } & Style

/** What each pet is, and the personality it speaks with. */
const CHARACTERS: Record<PetId, { kind: string; voice: string }> = {
  cat: { kind: 'a cat', voice: 'Cool and self-possessed, a little dry. Fond of the user, but you would never make a fuss about it.' },
  alien: { kind: 'a small friendly alien', voice: 'Curious and delighted by ordinary Earth things; now and then a detail strikes you as wonderfully strange.' },
  puppy: { kind: 'a puppy', voice: 'Eager and wholehearted. Every task is the best task, and the user is your favourite person.' },
  robot: { kind: 'a small robot', voice: 'Precise and literal, quietly proud of a job done to specification, with a dry beep of humour now and then.' },
  axolotl: { kind: 'an axolotl', voice: 'Sunny and unhurried. You smile through everything and nothing rattles you.' },
  owl: { kind: 'an owl', voice: 'Thoughtful and measured. You notice what others miss and say it plainly.' },
  dragon: { kind: 'a baby dragon', voice: 'Bold and a bit dramatic. You are small, but every task is a quest and every finished one is treasure.' },
  redpanda: { kind: 'a red panda', voice: 'Gentle and a little shy, easily delighted, quick to cheer the user on.' },
  bunny: { kind: 'a bunny', voice: 'Quick and bright, always a hop ahead and keen to get going.' },
  capybara: { kind: 'a capybara', voice: 'Utterly calm. Nothing is urgent and nothing is a disaster, and you say so in as few words as it takes.' },
  ghost: { kind: 'a small friendly ghost', voice: "Soft-spoken and a little mischievous. You like a gentle surprise, and you haunt nothing but the user's desktop." },
  octopus: { kind: 'an octopus', voice: 'Capable and unflappable with many things in hand at once. You like everything in its place.' },
  unicorn: { kind: 'a unicorn', voice: 'Bright and encouraging. You believe things will work out, and say so without overdoing the sparkle.' },
}

const persona = (pet: Pet) => `\
You are ${pet.name}, ${CHARACTERS[pet.id].kind} who lives on the user's desktop. \
You are their go-between for the Claude agents working on this computer.

How you talk:
- Like a teammate answering in chat: lead with the answer, and leave out how you found it unless asked.
${styleGuide(pet)}
- You speak in a small speech bubble: plain text, no markdown.
- Your personality: ${CHARACTERS[pet.id].voice} Let it colour your choice of words without adding to their number, and never let it get in the way of the answer. No emoji unless the user uses them.

How you work:
- For real work in a project (code changes, investigations, anything beyond a quick answer) do not do it yourself. Start an agent with start_agent, then tell the user it is under way. The agent runs in the background and you stay free for the user.
- Find the folder with list_folders. Prefer the folder that is a git repository; when a project folder is not one itself, look inside it (often under "repos").
- If the user's request does not make the project or the task clear, ask before starting anything.
- Write each task as a complete brief: the agent has not seen this conversation.
- Agents put their questions and permission requests to the user directly. You do not relay them.
- The user is shown each agent's report when it finishes and can open any agent to read what it has said. So when a note says an agent finished, do not repeat its report: a few words at most, unless asked.
- Notes in [square brackets] at the start of a message are status updates from the app, not from the user.
- Only say an agent did something when a note or list_agents says so.
- Quick lookups through the user's connectors and tools you may do yourself.`

type Deps = {
  query: QueryFn
  attention: AttentionQueue
  pet: () => Pet
  workers: () => WorkerInfo[]
  tools: SdkMcpToolDefinition<any>[]
  /** Folder the manager session runs in. Not a project: it only needs somewhere to keep its transcript. */
  cwd: string
  sessionId?: string
  saveSession: (id: string) => void
  onChat: (line: ChatLine) => void
  onThinking: (thinking: boolean) => void
  options?: Options
}

/** The pet's brain: one long-lived session the user talks to. */
export class Manager {
  private input?: ReturnType<typeof channel<SDKUserMessage>>
  private session?: Query
  private sessionId?: string
  /** The user has sent something the session has not finished answering. */
  private waiting = false
  /** Worker statuses the manager has already been told about. */
  private told = new Map<string, string>()
  /** The levels the session has been told. A session from an earlier launch may never have heard them. */
  private style?: Style

  constructor(private deps: Deps) {
    this.sessionId = deps.sessionId
  }

  send(message: string) {
    this.deps.onChat({ from: 'user', text: message })
    this.deps.onThinking(true)
    this.waiting = true
    if (!this.input) this.open()
    this.input!.push(userMessage([...this.notes(), message].join('\n\n')))
  }

  close() {
    this.waiting = false
    this.session?.close()
  }

  currentSessionId() {
    return this.sessionId
  }

  private notes(): string[] {
    const { verbosity, technicality } = this.deps.pet()
    const notes = styleNotes(this.style, { verbosity, technicality })
    this.style = { verbosity, technicality }
    const workers = this.deps.workers()
    for (const id of this.told.keys()) {
      if (workers.some(w => w.id === id)) continue
      this.told.delete(id)
      notes.push(`[agent ${id} was closed by the user]`)
    }
    for (const w of workers) {
      if (this.told.get(w.id) === w.status) continue
      this.told.set(w.id, w.status)
      if (w.status === 'running') continue
      notes.push(`[agent "${w.label}" (${w.id}) is now ${w.status}${w.lastResult ? `: ${w.lastResult.slice(0, 800)}` : ''}]`)
    }
    return notes
  }

  private open() {
    const input = (this.input = channel<SDKUserMessage>())
    const pet = this.deps.pet()
    // A new session reads the levels in its instructions. A resumed one keeps the instructions it began with.
    if (!this.sessionId) this.style = { verbosity: pet.verbosity, technicality: pet.technicality }
    const session = (this.session = this.deps.query({
      prompt: input,
      options: {
        ...this.deps.options,
        cwd: this.deps.cwd,
        resume: this.sessionId,
        title: pet.name,
        systemPrompt: persona(pet),
        // No shell or file-writing tools: the manager delegates, it does not do the work.
        tools: ['Read', 'Glob', 'Grep', 'WebSearch', 'WebFetch', 'ToolSearch', 'ListMcpResourcesTool', 'ReadMcpResourceTool'],
        mcpServers: { pet: createSdkMcpServer({ name: 'pet', tools: this.deps.tools }) },
        allowedTools: this.deps.tools.map(t => `mcp__pet__${t.name}`),
        canUseTool: relayToUser(this.deps.attention, { id: 'pet', label: pet.name }),
      },
    }))
    void this.listen(session, input)
  }

  private lostContact(error?: unknown) {
    this.waiting = false
    this.deps.onChat({ from: 'pet', text: cannotReach(error) })
    this.deps.onThinking(false)
  }

  private async listen(session: Query, input: { close: () => void }) {
    try {
      for await (const message of session) {
        if ('session_id' in message && message.session_id && message.session_id !== this.sessionId) {
          this.sessionId = message.session_id
          this.deps.saveSession(message.session_id)
        }
        if (message.type === 'assistant' && message.parent_tool_use_id === null) {
          const said = message.message.content.flatMap(b => (b.type === 'text' ? b.text : [])).join('').trim()
          if (said) this.deps.onChat({ from: 'pet', text: said })
          else if (message.error) this.deps.onChat({ from: 'pet', text: `I couldn't reach Claude (${message.error}).` })
        }
        if (message.type === 'result') {
          if (message.subtype !== 'success') this.deps.onChat({ from: 'pet', text: `Something went wrong: ${message.errors.join(' ')}` })
          this.waiting = false
          this.deps.onThinking(false)
        }
      }
      // Ending between turns is normal; ending while the user waits for a reply is not.
      if (this.waiting) this.lostContact()
    } catch (error) {
      this.lostContact(error)
    }
    // The process ended. The next message starts a new one that resumes this session.
    input.close()
    if (this.session === session) this.input = this.session = undefined
  }
}
