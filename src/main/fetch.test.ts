import { expect, test } from 'vitest'
import { PET_IDS, type PetId } from '../shared/types'
import { RADIUS, TEMPERS, atRest, grab, newGame, pose, putAway, release, step, tick, type Game } from './fetch'

const box = { x: 100, y: 50, width: 1200, height: 800 }
const floor = box.y + box.height - RADIUS
const home = { x: 1100, y: floor }
const DT = 1 / 60

const onScreen = ({ x, y }: { x: number; y: number }) =>
  x >= box.x + RADIUS && x <= box.x + box.width - RADIUS && y >= box.y + RADIUS && y <= floor

/** Plays the game forward, with the cursor parked, and returns every frame. */
function play(game: Game, seconds: number, until: (g: Game) => boolean = () => false): Game[] {
  const frames = [game]
  for (let t = 0; t < seconds && !until(frames.at(-1)!); t += DT) {
    frames.push(tick(frames.at(-1)!, DT, { x: 0, y: 0 }, t * 1000))
  }
  return frames
}

/** Holds the ball and moves the hand in a straight line for a tenth of a second, then lets go. */
function swing(game: Game, from: { x: number; y: number }, perFrame: { x: number; y: number }): Game {
  let g = grab(game)
  for (let i = 0; i < 6; i++) g = tick(g, DT, { x: from.x + perFrame.x * i, y: from.y + perFrame.y * i }, i * DT * 1000)
  return release(g, 5 * DT * 1000)
}

test('a hard throw bounces off the edges and never leaves the screen', () => {
  let ball = { x: 700, y: 400, vx: 3800, vy: -3600 }
  const turns = { x: 0, y: 0 }

  for (let i = 0; i < 600; i++) {
    const next = step(ball, box, DT)
    expect(onScreen(next)).toBe(true)
    if (Math.sign(next.vx) === -Math.sign(ball.vx)) turns.x++
    if (ball.vy < 0 && next.vy > 0 && next.y === box.y + RADIUS) turns.y++
    ball = next
  }

  expect(turns.x).toBeGreaterThan(1) // both side walls
  expect(turns.y).toBeGreaterThan(0) // the top of the screen
})

test('a ball left alone drops to the floor and comes to rest there', () => {
  let ball = { x: 700, y: 300, vx: 120, vy: 0 }
  expect(atRest(ball, box)).toBe(false)

  for (let i = 0; i < 60 * 12; i++) ball = step(ball, box, DT)

  expect(ball.y).toBe(floor)
  expect(atRest(ball, box)).toBe(true)
})

test('a new game puts the ball on the floor beside the pet, which watches it', () => {
  const frames = play(newGame(box, home), 5)
  const last = frames.at(-1)!

  expect(frames.every(g => g.phase === 'loose' && pose(g) === 'watch')).toBe(true)
  expect(atRest(last.ball, box)).toBe(true)
  expect(Math.abs(last.ball.x - home.x)).toBeLessThan(250)
  expect(last.pet).toEqual(home)
})

test('a held ball follows the hand but stays on the screen', () => {
  let g = grab(newGame(box, home))

  g = tick(g, DT, { x: 640, y: 320 }, 0)
  expect(g.ball).toMatchObject({ x: 640, y: 320 })

  g = tick(g, DT, { x: -500, y: 5000 }, 16) // the cursor has wandered onto another display
  expect(g.ball).toMatchObject({ x: box.x + RADIUS, y: floor })
})

test('letting go throws the ball the way the hand was moving; letting go of a still ball just drops it', () => {
  const thrown = swing(newGame(box, home), { x: 600, y: 500 }, { x: 20, y: -12 })
  expect(thrown.phase).toBe('thrown')
  expect(thrown.ball.vx).toBeCloseTo(1200, -2) // 20px a frame at 60 frames a second
  expect(thrown.ball.vy).toBeCloseTo(-720, -2)

  const dropped = swing(newGame(box, home), { x: 600, y: 500 }, { x: 0, y: 0 })
  expect(dropped.ball).toMatchObject({ vx: 0, vy: 0 })
})

test('the pet hurries after a thrown ball, picks it up, carries it home and puts it down', () => {
  const thrown = swing(newGame(box, home), { x: 800, y: 500 }, { x: -30, y: -20 })
  const frames = play(thrown, 30, g => g.phase === 'loose')
  const poses = frames.map(pose).filter((p, i, all) => p !== all[i - 1])

  expect(poses).toEqual(['chase', 'retrieve', 'watch'])
  expect(frames.every(g => onScreen(g.ball))).toBe(true)

  // It runs along the floor and hops for the ball; it does not fly after it.
  expect(frames.every(g => g.pet.y > floor - 150)).toBe(true)
  // It faces the way it is running.
  const strides = frames.slice(1).map((g, i) => ({ dx: g.pet.x - frames[i].pet.x, facing: g.facing }))
  expect(strides.filter(s => Math.abs(s.dx) > 1).every(s => Math.sign(s.dx) === s.facing)).toBe(true)
  expect(strides.some(s => s.dx < -1)).toBe(true) // the ball went left
  const carrying = frames.filter(g => pose(g) === 'retrieve')
  expect(carrying.every(g => Math.hypot(g.ball.x - g.pet.x, g.ball.y - g.pet.y) < 80)).toBe(true) // in its mouth

  expect(frames.at(-1)!.pet).toEqual(home)
  expect(atRest(play(frames.at(-1)!, 8).at(-1)!.ball, box)).toBe(true)
})

// ---------- each pet plays in its own way ----------

/** The same long throw to the left for whichever pet is playing, up to the moment it has the ball. */
const chase = (pet: PetId) => play(swing(newGame(box, home, TEMPERS[pet]), { x: 800, y: 300 }, { x: -30, y: -25 }), 40, g => g.phase === 'retrieve')

test.each(PET_IDS)('%s gets the ball in the end, and the ball stays on the screen', pet => {
  const frames = chase(pet)
  expect(frames.at(-1)!.phase).toBe('retrieve')
  expect(frames.every(g => onScreen(g.ball))).toBe(true)
})

test('an eager pet has the ball long before an unhurried one', () => {
  expect(chase('puppy').length).toBeLessThan(chase('capybara').length)
})

test('the cat watches the ball go before it bothers to move', () => {
  const frames = chase('cat')
  const firstMoments = frames.slice(0, 20) // a third of a second
  expect(firstMoments.every(g => g.pet === home && pose(g) === 'watch')).toBe(true)
  expect(frames.some(g => pose(g) === 'chase')).toBe(true)
})

test('a pet that flies goes up after the ball, and one that walks stays on the ground', () => {
  const highest = (pet: PetId) => Math.min(...chase(pet).map(g => g.pet.y))
  expect(highest('ghost')).toBeLessThan(floor - 250)
  expect(highest('puppy')).toBeGreaterThan(floor - 250)
})

test('the robot works out where the ball will stop and goes straight there to wait', () => {
  const frames = chase('robot')
  const strides = frames.slice(1).map((g, i) => g.pet.x - frames[i].pet.x).filter(dx => Math.abs(dx) > 0.5)
  expect(strides.length).toBeGreaterThan(0)
  expect(strides.every(dx => Math.sign(dx) === Math.sign(strides[0]))).toBe(true) // never doubles back
  const arrived = frames.findIndex((g, i) => i > 0 && pose(g) === 'chase' && g.pet === frames[i - 1].pet)
  expect(arrived).toBeGreaterThan(0)
  expect(frames.length - arrived).toBeGreaterThan(30) // it was there, waiting, well before the ball
})

test('putting the ball away mid-chase sends the pet home, and then the game is over', () => {
  const thrown = swing(newGame(box, home), { x: 300, y: 500 }, { x: -30, y: -20 })
  const chasing = play(thrown, 0.2).at(-1)!
  expect(chasing.pet).not.toEqual(home)

  const frames = play(putAway(chasing), 30, g => g.phase === 'over')

  expect(frames.at(-1)!.phase).toBe('over')
  expect(frames.at(-1)!.pet).toEqual(home)
  expect(putAway(newGame(box, home)).phase).toBe('over') // nowhere to run back from
})
