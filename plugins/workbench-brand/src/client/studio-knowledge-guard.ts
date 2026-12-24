import type { StudioKnowledgeClient } from './studio-knowledge.ts'
import { verifyStudioInputKnowledgeReferences } from './studio-knowledge-refs.ts'
import type { StudioExecutionAdapter } from './studios/types.ts'

/**
 * Wrap an authorized studio execution adapter with a fail-closed freshness check
 * for user-selected knowledge references. A failed check never reaches the
 * underlying official bridge: no session is created and no prompt is sent.
 */
export function guardStudioExecutionWithKnowledge(
  base: StudioExecutionAdapter,
  knowledgeClient: StudioKnowledgeClient,
): StudioExecutionAdapter {
  return {
    id: base.id,
    status: () => base.status(),
    submit: async (input, submitOptions) => {
      const freshness = await verifyStudioInputKnowledgeReferences(knowledgeClient, input)
      if (!freshness.ok) {
        const message = freshness.message || '知识库资料版本无法核对；本次未发送模型请求。'
        return { status: 'failed', error: message, message }
      }
      return base.submit(input, submitOptions)
    },
  }
}
