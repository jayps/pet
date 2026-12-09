export const PET_IDS = ['cat', 'alien', 'puppy', 'robot', 'axolotl', 'owl', 'dragon', 'redpanda', 'bunny', 'capybara', 'ghost', 'octopus', 'unicorn'] as const
export type PetId = (typeof PET_IDS)[number]

export type Config = {
  petId: PetId
  petName: string
  projectRoots: string[]
  /** How much the pet says, 1 (as concise as possible) to 10 (every detail). */
  verbosity?: number
  /** How technical the pet and its agents sound, 1 (no technical language) to 10 (developer level). */
  technicality?: number
  position?: { x: number; y: number }
}

export const DEFAULT_VERBOSITY = 3
export const DEFAULT_TECHNICALITY = 5

export type AgentRef = { id: string; label: string }

export type Question = {
  question: string
  header?: string
  options: { label: string; description?: string }[]
  multiSelect?: boolean
}

export type AttentionKind = 'question' | 'permission' | 'done' | 'failed' | 'interrupted' | 'external'

/** Something the pet needs to put in front of the user. */
export type Attention = {
  id: string
  agent: AgentRef
  kind: AttentionKind
  /** Headline: the permission sentence, or a one-line notice. */
  text: string
  /** Longer body: command being run, the agent's final message, an error. */
  detail?: string
  questions?: Question[]
  /** When set, the user can open this session in a terminal: `claude <args>` run in `cwd`. */
  open?: { cwd: string; args: string[] }
}

export type Reply = {
  allow?: boolean
  answers?: Record<string, string | string[]>
  action?: 'resume' | 'open'
  /** The item was withdrawn (agent stopped, app quitting) before the user replied. */
  cancelled?: boolean
}

export type WorkerStatus = 'running' | 'done' | 'failed' | 'stopped' | 'interrupted'

export type WorkerInfo = {
  id: string
  label: string
  cwd: string
  task: string
  status: WorkerStatus
  sessionId?: string
  lastResult?: string
  /** What the agent has said so far, oldest first: its stream, which the user can open. */
  said?: string[]
}

export type ChatLine = { from: 'user' | 'pet'; text: string }

/** What the pet is doing in a game of fetch: watching the ball, running after it, or bringing it back. */
export type FetchPose = 'watch' | 'chase' | 'retrieve'

/** Everything the pet window needs to draw itself. Pushed whole on every change. */
export type Snapshot = {
  pet: { id: PetId; name: string }
  attention: Attention[]
  workers: WorkerInfo[]
  thinking: boolean
  chat: ChatLine[]
  /** Set while a ball is out. `facing` is the way the pet is running: 1 right, -1 left. */
  fetch?: { pose: FetchPose; facing: 1 | -1 }
}
