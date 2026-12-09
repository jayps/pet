import type { CanUseTool, PermissionResult, SDKUserMessage } from '@anthropic-ai/claude-agent-sdk'
import type { AgentRef, Question } from '../shared/types'
import type { AttentionQueue } from './attention'

const DETAIL_LIMIT = 600

function describe(input: Record<string, unknown>): string {
  const text = typeof input.command === 'string' ? input.command : JSON.stringify(input, null, 1)
  return text.length > DETAIL_LIMIT ? text.slice(0, DETAIL_LIMIT) + '…' : text
}

/**
 * The SDK calls this both for tool permissions and for the agent's own questions.
 * Either way the user answers through the pet, and the answer goes straight back to the agent.
 */
export function relayToUser(attention: AttentionQueue, agent: AgentRef): CanUseTool {
  return async (toolName, input, options): Promise<PermissionResult> => {
    if (toolName === 'AskUserQuestion') {
      const questions = input.questions as Question[]
      const reply = await attention.ask({ agent, kind: 'question', text: questions[0]?.question ?? '', questions })
      if (!reply.answers) return { behavior: 'deny', message: 'The user did not answer.' }
      return { behavior: 'allow', updatedInput: { questions, answers: reply.answers } }
    }
    const reply = await attention.ask({
      agent,
      kind: 'permission',
      text: options.title ?? `${agent.label} wants to use ${toolName}`,
      detail: describe(input),
    })
    return reply.allow
      ? { behavior: 'allow', updatedInput: input }
      : { behavior: 'deny', message: 'The user declined this action.' }
  }
}

export const userMessage = (text: string): SDKUserMessage => ({
  type: 'user',
  message: { role: 'user', content: text },
  parent_tool_use_id: null,
})
