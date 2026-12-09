import { randomUUID } from 'node:crypto'
import type { Attention, Reply } from '../shared/types'

/** The list of things waiting on the user. Every entry is a promise the agent side awaits. */
export class AttentionQueue {
  items: Attention[] = []
  private waiting = new Map<string, (reply: Reply) => void>()

  constructor(private onChange: () => void) {}

  ask(item: Omit<Attention, 'id'>): Promise<Reply> {
    const id = randomUUID()
    this.items.push({ ...item, id })
    this.onChange()
    return new Promise(resolve => this.waiting.set(id, resolve))
  }

  reply(id: string, reply: Reply) {
    const resolve = this.waiting.get(id)
    if (!resolve) return
    this.waiting.delete(id)
    this.items = this.items.filter(i => i.id !== id)
    this.onChange()
    resolve(reply)
  }

  /** Withdraw everything an agent was waiting on, e.g. because it was stopped. */
  cancel(agentId: string) {
    for (const item of this.items.filter(i => i.agent.id === agentId)) this.reply(item.id, { cancelled: true })
  }
}
