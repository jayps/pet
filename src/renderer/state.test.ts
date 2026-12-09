import { expect, test } from 'vitest'
import { PET_IDS } from '../shared/types'
import { ACTIVITIES, pickActivity, resolveState, type Inputs } from './state'

const calm: Inputs = {
  carried: false,
  petted: false,
  thinking: false,
  engaged: false,
  chatOpen: false,
  attention: [],
  workersRunning: false,
  activity: null,
}

test('left alone, the pet does its current idle activity', () => {
  expect(resolveState(calm)).toBe('idle')
  expect(resolveState({ ...calm, activity: 'nap' })).toBe('nap')
})

test('running agents put the pet in supervising mode instead of idling', () => {
  expect(resolveState({ ...calm, workersRunning: true, activity: 'nap' })).toBe('supervising')
})

test('something waiting on the user outranks idling and supervising', () => {
  expect(resolveState({ ...calm, workersRunning: true, attention: ['question'] })).toBe('alert')
  expect(resolveState({ ...calm, attention: ['permission'] })).toBe('alert')
  expect(resolveState({ ...calm, attention: ['done'] })).toBe('celebrate')
  expect(resolveState({ ...calm, attention: ['failed'] })).toBe('concerned')
})

test('the oldest waiting item decides the mood', () => {
  expect(resolveState({ ...calm, attention: ['failed', 'done'] })).toBe('concerned')
})

test('the pet listens while the user is engaged with the bubble, and thinks while replying', () => {
  expect(resolveState({ ...calm, chatOpen: true })).toBe('listening')
  expect(resolveState({ ...calm, attention: ['question'], engaged: true })).toBe('listening')
  expect(resolveState({ ...calm, chatOpen: true, thinking: true })).toBe('thinking')
})

test('being picked up or stroked wins over everything', () => {
  const busy: Inputs = { ...calm, thinking: true, attention: ['question'], petted: true }
  expect(resolveState(busy)).toBe('petted')
  expect(resolveState({ ...busy, carried: true })).toBe('carried')
})

test('running after the ball or bringing it back outranks agent work, but only being picked up stops it', () => {
  const busy: Inputs = { ...calm, thinking: true, attention: ['question'], fetch: 'chase' }
  expect(resolveState(busy)).toBe('chase')
  expect(resolveState({ ...busy, fetch: 'retrieve' })).toBe('retrieve')
  expect(resolveState({ ...busy, carried: true })).toBe('carried')
})

test('with a ball out the pet watches it instead of idling, unless there is something else to do', () => {
  expect(resolveState({ ...calm, fetch: 'watch', activity: 'nap' })).toBe('watch')
  expect(resolveState({ ...calm, fetch: 'watch', workersRunning: true })).toBe('supervising')
  expect(resolveState({ ...calm, fetch: 'watch', attention: ['question'] })).toBe('alert')
})

test('the next idle activity is never the one just finished', () => {
  for (const pet of PET_IDS) {
    const names = ACTIVITIES[pet].map(a => a.name)
    for (const last of names) {
      for (let i = 0; i < names.length; i++) {
        const pick = pickActivity(pet, last, () => i / names.length)
        expect(names).toContain(pick.name)
        expect(pick.name).not.toBe(last)
      }
    }
  }
})
