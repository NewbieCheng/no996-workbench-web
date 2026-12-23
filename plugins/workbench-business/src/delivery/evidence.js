/**
 * Pure verification of one child's committed event history. Success requires
 * a successful `skill` tool call whose actual loaded instruction body matches
 * the pinned current manifest, followed by a non-empty final model answer from
 * a later sequence. Ordinary subagent completion is not enough.
 */
import { STUDIO_SKILLS } from '../../../../shared/studio-skill-manifest.ts'
import { resolveStudioAction } from '../../../../shared/studio-actions.ts'
import { MAX_CONTENT, isRecord } from './contract.js'

function textOf(content) {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  return content
    .filter((part) => part && part.type === 'text' && typeof part.text === 'string')
    .map((part) => part.text)
    .join('')
}

export function extractVerifiedDelivery(events, actualSkill, ownerId, rootId) {
  const sorted = events
    .filter((event) => isRecord(event) && typeof event.seq === 'number')
    .sort((a, b) => a.seq - b.seq)
  const results = new Map(
    sorted
      .filter((event) => event.type === 'tool/result')
      .map((event) => [event.data?.message?.toolCallId, event]),
  )
  const answers = sorted.filter((event) =>
    event.type === 'assistant/message' && event.data?.message?.source?.kind === 'model')
  const answer = answers.at(-1)
  if (!answer) return { pending: true, code: 'RESULT_PENDING' }
  const answerText = textOf(answer.data?.message?.content).trim()
  if (!answerText) {
    const failed = answers.some((event) => event.seq === answer.seq && event.data?.message?.error)
    return failed || Array.isArray(answer.data?.message?.content) ? { code: 'RESULT_EMPTY' } : { pending: true, code: 'RESULT_PENDING' }
  }

  const calls = sorted.filter((event) => event.type === 'tool/call' && event.data?.name === 'skill')
  if (calls.length === 0) return { code: 'SKILL_NOT_INVOKED' }
  // A specialist may inspect/load one Skill; choose the latest complete call
  // for THIS member. Never reuse a sibling's call or a non-skill text answer.
  const call = calls.at(-1)
  const result = results.get(call.data?.callId)
  if (!result || result.seq <= call.seq) return { code: 'SKILL_NOT_INVOKED' }
  if (result.data?.message?.isError === true) return { code: 'SKILL_INVOCATION_FAILED' }
  let args
  try { args = JSON.parse(call.data?.arguments ?? '') } catch { args = null }
  if (typeof args?.name !== 'string' || !args.name) return { code: 'SKILL_INVOCATION_INVALID' }
  const resultText = textOf(result.data?.message?.content)
  if (!actualSkill?.content || !resultText.includes(actualSkill.content)) {
    return { code: 'SKILL_VERSION_MISMATCH' }
  }
  if (answer.seq <= result.seq) return { pending: true, code: 'RESULT_PENDING' }

  const manifests = STUDIO_SKILLS.filter((item) => item.name === args.name)
  if (manifests.length !== 1) return { code: 'SKILL_INVOCATION_MISMATCH' }
  const manifest = manifests[0]
  let binding
  try {
    binding = resolveStudioAction(manifest.actionId, STUDIO_SKILLS)
  } catch {
    return { code: 'SKILL_ROUTE_MISMATCH' }
  }
  if (binding.skill.name !== actualSkill.name) return { code: 'SKILL_INVOCATION_MISMATCH' }
  return {
    ok: true,
    answer,
    answerText: answerText.slice(0, MAX_CONTENT),
    call,
    result,
    binding,
    manifest,
    invocation: {
      mode: 'tool',
      sourceKind: 'tool/result',
      toolCallId: typeof call.data?.callId === 'string' ? call.data.callId : null,
      resultSeq: result.seq,
      callSeq: call.seq,
    },
  }
}
