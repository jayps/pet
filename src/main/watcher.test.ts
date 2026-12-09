import { expect, test } from 'vitest'
import { newlyBlocked } from './watcher'

const session = (sessionId: string, state: string, extra = {}) => ({
  sessionId,
  name: sessionId,
  cwd: '/p/' + sessionId,
  kind: 'background',
  state,
  ...extra,
})

test('reports sessions that became blocked since the previous poll', () => {
  const prev = [session('a', 'busy'), session('b', 'blocked')]
  const next = [session('a', 'blocked'), session('b', 'blocked'), session('c', 'busy')]
  expect(newlyBlocked(prev, next, new Set()).map(s => s.sessionId)).toEqual(['a'])
})

test('interactive sessions report their state under "status"', () => {
  const prev = [{ sessionId: 'a', name: 'a', cwd: '/p', kind: 'interactive', status: 'busy' }]
  const next = [{ sessionId: 'a', name: 'a', cwd: '/p', kind: 'interactive', status: 'blocked' }]
  expect(newlyBlocked(prev, next, new Set())).toHaveLength(1)
})

test('the first poll is a baseline: nothing is reported', () => {
  expect(newlyBlocked(null, [session('a', 'blocked')], new Set())).toEqual([])
})

test("ignores the pet's own sessions", () => {
  const prev = [session('mine', 'busy')]
  const next = [session('mine', 'blocked')]
  expect(newlyBlocked(prev, next, new Set(['mine']))).toEqual([])
})
