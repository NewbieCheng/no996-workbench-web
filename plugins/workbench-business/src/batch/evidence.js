/**
 * Pure Skill evidence validation for one completed batch child. A candidate is
 * accepted only when the loaded `skill` tool actually returned the pinned
 * instruction body and a later model answer passes the action output contract.
 */
import { resolveStudioAction } from '../../../../shared/studio-actions.ts'
import { STUDIO_SKILLS } from '../../../../shared/studio-skill-manifest.ts'
import { validateStudioOutput } from '../../../../shared/studio-action-validation.ts'
import { sha256 } from './contract.js'

function textOf(content) {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  return content
    .filter((part) => part && part.type === 'text' && typeof part.text === 'string')
    .map((part) => part.text)
    .join('')
}

export function contentFromEventMessage(message) {
  return textOf(message?.content)
}

export function pinnedSkillFor(actionId) {
  return resolveStudioAction(actionId, STUDIO_SKILLS)
}

export function analyzeChildEvents(events, row, normalizedRow, actualSkill, model) {
  const sorted = [...events].filter((event) => typeof event?.seq === 'number').sort((a, b) => a.seq - b.seq)
  const calls = sorted.filter((event) => event.type === 'tool/call')
  const results = new Map(
    sorted
      .filter((event) => event.type === 'tool/result')
      .map((event) => [event.data?.message?.toolCallId, event]),
  )
  const answers = sorted.filter(
    (event) => event.type === 'assistant/message' && event.data?.message?.source?.kind === 'model',
  )
  const answer = answers.at(-1)
  if (!answer) {
    return { pending: true, code: 'RESULT_PENDING', message: '子会话尚未返回最终结果。' }
  }
  const answerText = textOf(answer.data?.message?.content).trim()
  if (!answerText) {
    const failed = answers.some((event) => event.seq === answer.seq && event.data?.message?.error)
    if (!failed) return { pending: true, code: 'RESULT_PENDING', message: '子会话结果仍在生成。' }
    return { code: 'RESULT_EMPTY', message: '子会话没有可校验的最终文本。' }
  }
  const skillCalls = calls.filter((call) => call.data?.name === 'skill')
  if (skillCalls.length !== 1) {
    return {
      code: skillCalls.length === 0 ? 'SKILL_NOT_INVOKED' : 'SKILL_INVOCATION_INVALID',
      message:
        skillCalls.length === 0
          ? '子会话没有实际调用 skill 工具，不能作为成功结果。'
          : '子会话调用了多余或不同名称的 skill，结果不能作为候选。',
      answer,
    }
  }
  const call = skillCalls[0]
  let args = null
  try {
    args = JSON.parse(call.data?.arguments ?? '')
  } catch {
    args = null
  }
  if (args?.name !== row.skill.name) {
    return {
      code: 'SKILL_INVOCATION_MISMATCH',
      message: `子会话调用的 Skill 不是动作绑定的「${row.skill.name}」。`,
      call,
      answer,
    }
  }
  const result = results.get(call.data?.callId)
  if (!result || result.seq <= call.seq) {
    return {
      code: 'SKILL_NOT_INVOKED',
      message: '没有找到成功完成的 Skill 工具回执。',
      call,
      answer,
    }
  }
  const message = result.data?.message
  if (!message || message.isError === true) {
    return {
      code: 'SKILL_INVOCATION_FAILED',
      message: 'skill 工具调用返回失败，不能生成候选。',
      call,
      result,
      answer,
    }
  }
  const resultText = contentFromEventMessage(message)
  if (!actualSkill?.content || !resultText.includes(actualSkill.content)) {
    return {
      code: 'SKILL_VERSION_MISMATCH',
      message: 'skill 工具回执未包含当前已核验版本的指令正文。',
      call,
      result,
      answer,
    }
  }
  if (answer.seq <= result.seq) {
    return { pending: true, code: 'RESULT_PENDING', message: 'Skill 已加载，但最终结果尚未返回。' }
  }
  let binding
  try {
    binding = resolveStudioAction(row.actionId, STUDIO_SKILLS)
  } catch (error) {
    return { code: 'SKILL_VERSION_MISMATCH', message: error instanceof Error ? error.message : '动作绑定已失效。' }
  }
  let items
  try {
    items = validateStudioOutput(binding.action, normalizedRow.input, answerText)
  } catch (error) {
    return {
      code: 'INVALID_OUTPUT',
      message: error instanceof Error ? error.message : '返回文本没有通过动作校验。',
      call,
      result,
      answer,
      outputText: answerText,
    }
  }
  const invocation = {
    mode: 'tool',
    toolCallId: call.data?.callId ?? null,
    sourceKind: 'tool/result',
    seq: result.seq,
    callSeq: call.seq,
    turn: answer.data?.turn,
  }
  return {
    ok: true,
    items: items.map((text) => ({ text })),
    text: items.join('\n'),
    rawText: answerText,
    seq: answer.seq,
    turn: answer.data?.turn,
    invocation,
    outputDigest: sha256(answerText),
    model,
    answer,
    call,
    result,
  }
}
