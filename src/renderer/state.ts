import type { AttentionKind, FetchPose, PetId } from '../shared/types'

export type Activity = { name: string; seconds: number }

const SHARED: Activity[] = [
  { name: 'nap', seconds: 24 },
  { name: 'read', seconds: 22 },
  { name: 'phone', seconds: 18 },
  { name: 'stretch', seconds: 4.5 },
  { name: 'sip', seconds: 14 },
  { name: 'music', seconds: 18 },
  { name: 'watch', seconds: 12 },
]

/** What each pet does when left alone. Every name is a `data-state` value the pet's stylesheet animates. */
export const ACTIVITIES: Record<PetId, Activity[]> = {
  cat: [
    ...SHARED,
    { name: 'groom', seconds: 10 },
    { name: 'yarn', seconds: 14 },
    { name: 'butterfly', seconds: 14 },
    { name: 'knock', seconds: 8 },
    { name: 'loaf', seconds: 22 },
  ],
  alien: [
    ...SHARED,
    { name: 'tune', seconds: 10 },
    { name: 'tinker', seconds: 14 },
    { name: 'juggle', seconds: 12 },
    { name: 'telescope', seconds: 14 },
    { name: 'meditate', seconds: 18 },
  ],
  puppy: [...SHARED, { name: 'chasetail', seconds: 7 }, { name: 'chew', seconds: 14 }, { name: 'headtilt', seconds: 10 }],
  robot: [...SHARED, { name: 'tinker', seconds: 14 }, { name: 'recharge', seconds: 16 }, { name: 'compute', seconds: 12 }],
  axolotl: [...SHARED, { name: 'bubbles', seconds: 12 }, { name: 'gillwiggle', seconds: 8 }],
  owl: [...SHARED, { name: 'telescope', seconds: 14 }, { name: 'hoot', seconds: 10 }, { name: 'swivel', seconds: 6 }],
  dragon: [...SHARED, { name: 'toast', seconds: 14 }, { name: 'hoard', seconds: 20 }, { name: 'wingbeat', seconds: 8 }],
  redpanda: [...SHARED, { name: 'bamboo', seconds: 15 }, { name: 'standup', seconds: 5 }],
  bunny: [...SHARED, { name: 'butterfly', seconds: 14 }, { name: 'carrot', seconds: 15 }, { name: 'binky', seconds: 6 }],
  capybara: [...SHARED, { name: 'loaf', seconds: 22 }, { name: 'soak', seconds: 22 }, { name: 'balance', seconds: 12 }],
  ghost: [...SHARED, { name: 'boo', seconds: 5 }, { name: 'wander', seconds: 12 }],
  octopus: [...SHARED, { name: 'juggle', seconds: 12 }, { name: 'ink', seconds: 8 }, { name: 'squiggle', seconds: 8 }],
  unicorn: [...SHARED, { name: 'rainbow', seconds: 12 }, { name: 'sparkle', seconds: 10 }, { name: 'prance', seconds: 8 }],
}

export function pickActivity(pet: PetId, last: string | null, random: () => number = Math.random): Activity {
  const pool = ACTIVITIES[pet].filter(a => a.name !== last)
  return pool[Math.floor(random() * pool.length)]
}

export type Inputs = {
  carried: boolean
  petted: boolean
  thinking: boolean
  /** The user is typing in, or pointing at, the bubble. */
  engaged: boolean
  chatOpen: boolean
  /** Kinds of the items waiting on the user, oldest first. */
  attention: AttentionKind[]
  workersRunning: boolean
  activity: string | null
  /** Set while a ball is out for a game of fetch. */
  fetch?: FetchPose
}

/** Picks the one state the pet shows. Earlier lines win. */
export function resolveState(i: Inputs): string {
  if (i.carried) return 'carried'
  if (i.fetch === 'chase' || i.fetch === 'retrieve') return i.fetch
  if (i.petted) return 'petted'
  if (i.thinking) return 'thinking'
  if (i.engaged) return 'listening'
  if (i.attention.length) {
    if (i.attention[0] === 'failed') return 'concerned'
    if (i.attention[0] === 'done') return 'celebrate'
    return 'alert'
  }
  if (i.chatOpen) return 'listening'
  if (i.workersRunning) return 'supervising'
  return i.fetch ?? i.activity ?? 'idle'
}
