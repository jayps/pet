import type { FetchPose, PetId } from '../shared/types'

/**
 * A game of fetch as plain numbers, in screen pixels and seconds. No Electron in here: the app
 * calls tick() on a timer and moves the ball's and the pet's windows to wherever this says.
 *
 * The pet is one point: its reach, the spot on the ground beside its feet where a ball would lie.
 */

export type Point = { x: number; y: number }
export type Box = { x: number; y: number; width: number; height: number }
export type Ball = Point & { vx: number; vy: number }

/** How a pet goes about fetching. */
export type Temper = {
  /** Running speed, pixels a second. */
  run: number
  /** How high it will leave the ground for a ball. Infinity: it flies. */
  hop: number
  /** Seconds it watches the ball go before setting off. */
  delay: number
  /** How close it has to get to take the ball. */
  reach: number
  /** Goes to where the ball will come to rest and waits there, rather than running after it. */
  anticipate?: boolean
}

const STEADY: Temper = { run: 1000, hop: 120, delay: 0, reach: 60 }

export const TEMPERS: Record<PetId, Temper> = {
  cat: { ...STEADY, delay: 0.5 }, // will get to it when it suits
  alien: { ...STEADY, run: 900, hop: 260, delay: 0.15 }, // low-gravity leaps
  puppy: { ...STEADY, run: 1400, hop: 140 }, // off before the ball has left your hand
  robot: { ...STEADY, run: 800, hop: 40, delay: 0.3, anticipate: true }, // calculates, then waits at the spot
  axolotl: { ...STEADY, run: 750, hop: 100, delay: 0.2 },
  owl: { ...STEADY, run: 1100, hop: Infinity, delay: 0.4 }, // considers, then swoops
  dragon: { ...STEADY, hop: Infinity, delay: 0.1 },
  redpanda: { ...STEADY, run: 1100, hop: 160, delay: 0.2 },
  bunny: { ...STEADY, run: 1250, hop: 240, delay: 0.05 }, // great bounding leaps
  capybara: { ...STEADY, run: 480, hop: 30, delay: 0.8 }, // ambles over once the fuss has died down
  ghost: { ...STEADY, run: 850, hop: Infinity, delay: 0.2 }, // drifts straight to it
  octopus: { ...STEADY, run: 650, hop: 90, delay: 0.25, reach: 110 }, // slow, but with long arms
  unicorn: { ...STEADY, run: 1300, hop: 200, delay: 0.1 }, // gallops
}

export type Game = {
  /** The screen the game is played on. The ball never leaves it. */
  box: Box
  temper: Temper
  ball: Ball
  pet: Point
  /** Where the pet sat when the game began, and where it brings the ball back to. */
  home: Point
  /** loose: lying or bouncing about, nobody after it. leave: the ball was put away and the pet is walking home. */
  phase: 'loose' | 'held' | 'thrown' | 'retrieve' | 'leave' | 'over'
  facing: 1 | -1
  /** Where the hand has just been while holding the ball, to work out the throw. */
  trail: (Point & { t: number })[]
  /** After a throw: seconds left before the pet sets off, and where the ball will come to rest. */
  wait: number
  landing: Point
}

export const RADIUS = 22
const GRAVITY = 2600
/** The share of its speed the ball keeps when it hits an edge. */
const BOUNCE = 0.72
const MAX_THROW = 4200
/** The pet's mouth, above its reach. */
const MOUTH = -44
/** Kept between the pet's reach and the side of the screen, so most of it stays in view. */
const SIDE_ROOM = 70
const TRAIL_MS = 80

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))
const floorOf = (box: Box) => box.y + box.height - RADIUS
const inside = (p: Point, box: Box): Point => ({
  x: clamp(p.x, box.x + RADIUS, box.x + box.width - RADIUS),
  y: clamp(p.y, box.y + RADIUS, floorOf(box)),
})
const still = (p: Point): Ball => ({ ...p, vx: 0, vy: 0 })

/** Moves the ball on by dt: gravity pulls it down, every edge of the box bounces it back, the floor slows its roll. */
export function step(ball: Ball, box: Box, dt: number): Ball {
  let vx = ball.vx
  let vy = ball.vy + GRAVITY * dt
  const free = { x: ball.x + vx * dt, y: ball.y + vy * dt }
  const { x, y } = inside(free, box)
  if (x !== free.x) vx = -vx * BOUNCE
  if (y !== free.y) vy = -vy * BOUNCE
  if (y === floorOf(box)) {
    if (Math.abs(vy) < 90) vy = 0 // too slow to leave the floor again
    vx = Math.abs(vx) < 12 ? 0 : vx * (1 - 1.8 * dt)
  }
  return { x, y, vx, vy }
}

export const atRest = (ball: Ball, box: Box) => ball.y === floorOf(box) && ball.vx === 0 && ball.vy === 0

/** Nothing is moving, so the clock can stop until the ball is picked up. */
export const settled = (g: Game) => g.phase === 'loose' && atRest(g.ball, g.box)

const towardMiddle = (x: number, box: Box) => (x > box.x + box.width / 2 ? -1 : 1)

/** The ball is dropped beside the pet, on the side with more room. */
export function newGame(box: Box, pet: Point, temper: Temper = STEADY): Game {
  const facing = towardMiddle(pet.x, box)
  const ball = still(inside({ x: pet.x + facing * 90, y: pet.y - 60 }, box))
  return { box, temper, pet, home: pet, phase: 'loose', facing, trail: [], wait: 0, landing: ball, ball }
}

/** Where a ball will end up lying, found by playing it forward. */
function restingPlace(ball: Ball, box: Box): Point {
  // ponytail: plays up to 20 seconds of flight, once per throw. Solve it in closed form if that ever shows up in a profile.
  for (let i = 0; i < 1200 && !atRest(ball, box); i++) ball = step(ball, box, 1 / 60)
  return { x: ball.x, y: ball.y }
}

export const grab = (g: Game): Game => ({ ...g, phase: 'held', trail: [], ball: still(g.ball) })

/** Lets go: the ball leaves with the speed the hand had over its last moments. */
export function release(g: Game, now: number): Game {
  const recent = g.trail.filter(s => now - s.t <= TRAIL_MS)
  const first = recent[0]
  const last = recent.at(-1)
  const seconds = first && last ? (last.t - first.t) / 1000 : 0
  let vx = seconds > 0 ? (last!.x - first!.x) / seconds : 0
  let vy = seconds > 0 ? (last!.y - first!.y) / seconds : 0
  const speed = Math.hypot(vx, vy)
  if (speed > MAX_THROW) {
    vx *= MAX_THROW / speed
    vy *= MAX_THROW / speed
  }
  const ball = { ...g.ball, vx, vy }
  return { ...g, phase: 'thrown', trail: [], ball, wait: g.temper.delay, landing: restingPlace(ball, g.box) }
}

/** The ball is being taken away. A pet caught away from home walks back first. */
export const putAway = (g: Game): Game => ({ ...g, phase: g.pet.x === g.home.x && g.pet.y === g.home.y ? 'over' : 'leave' })

function approach(from: Point, to: Point, distance: number): Point {
  const gap = Math.hypot(to.x - from.x, to.y - from.y)
  if (gap <= distance) return to
  return { x: from.x + ((to.x - from.x) / gap) * distance, y: from.y + ((to.y - from.y) / gap) * distance }
}

/** Runs the pet toward a point and turns it to face the way it is going. */
function run(g: Game, to: Point, dt: number): Pick<Game, 'pet' | 'facing'> {
  const pet = approach(g.pet, to, g.temper.run * dt)
  const dx = pet.x - g.pet.x
  return { pet, facing: Math.abs(dx) > 0.01 ? (dx > 0 ? 1 : -1) : g.facing }
}

export function tick(g: Game, dt: number, cursor: Point, now: number): Game {
  const { box } = g
  switch (g.phase) {
    case 'loose':
      return { ...g, ball: step(g.ball, box, dt) }
    case 'held': {
      const at = inside(cursor, box)
      return { ...g, ball: still(at), trail: [...g.trail, { ...at, t: now }].filter(s => now - s.t <= TRAIL_MS) }
    }
    case 'thrown': {
      const ball = step(g.ball, box, dt)
      if (g.wait > 0) return { ...g, ball, wait: g.wait - dt }
      // Most pets stay on the ground under the ball and hop for it once it comes low enough. Some
      // fly to it; one works out where it will stop and is waiting there when it arrives.
      const goal = g.temper.anticipate && !atRest(ball, box) ? g.landing : ball
      const under = { x: clamp(goal.x, box.x + SIDE_ROOM, box.x + box.width - SIDE_ROOM), y: Math.max(goal.y, floorOf(box) - g.temper.hop) }
      const moved = run(g, under, dt)
      if (Math.hypot(moved.pet.x - ball.x, moved.pet.y - ball.y) > g.temper.reach) return { ...g, ...moved, ball }
      return { ...g, ...moved, phase: 'retrieve', ball: still(ball) }
    }
    case 'retrieve': {
      const moved = run(g, g.home, dt)
      const mouth = inside({ x: moved.pet.x, y: moved.pet.y + MOUTH }, box)
      if (moved.pet !== g.home) return { ...g, ...moved, ball: still(mouth) }
      // Home: the ball is tossed gently out in front.
      return { ...g, ...moved, phase: 'loose', ball: { ...mouth, vx: towardMiddle(g.home.x, box) * 240, vy: -260 } }
    }
    case 'leave': {
      const moved = run(g, g.home, dt)
      return { ...g, ...moved, phase: moved.pet === g.home ? 'over' : 'leave' }
    }
    case 'over':
      return g
  }
}

export function pose(g: Game): FetchPose {
  if (g.phase === 'thrown' && g.wait <= 0) return 'chase'
  return g.phase === 'retrieve' || g.phase === 'leave' ? 'retrieve' : 'watch'
}
