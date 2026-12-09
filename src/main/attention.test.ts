import { expect, test, vi } from 'vitest'
import { AttentionQueue } from './attention'

const agent = { id: 'w1', label: 'portal' }

test('ask() queues an item and resolves with the user reply', async () => {
  const onChange = vi.fn()
  const q = new AttentionQueue(onChange)

  const pending = q.ask({ agent, kind: 'permission', text: 'Run npm test?' })
  expect(q.items).toHaveLength(1)
  expect(q.items[0]).toMatchObject({ kind: 'permission', text: 'Run npm test?' })

  q.reply(q.items[0].id, { allow: true })

  await expect(pending).resolves.toEqual({ allow: true })
  expect(q.items).toHaveLength(0)
  expect(onChange).toHaveBeenCalledTimes(2)
})

test('cancel() withdraws every item for an agent and leaves the others', async () => {
  const q = new AttentionQueue(() => {})
  const mine = q.ask({ agent, kind: 'permission', text: 'a' })
  q.ask({ agent: { id: 'w2', label: 'ada' }, kind: 'done', text: 'b' })

  q.cancel('w1')

  await expect(mine).resolves.toEqual({ cancelled: true })
  expect(q.items.map(i => i.agent.id)).toEqual(['w2'])
})

test('reply() to an unknown id is ignored', () => {
  const q = new AttentionQueue(() => {})
  expect(() => q.reply('nope', { allow: true })).not.toThrow()
})
