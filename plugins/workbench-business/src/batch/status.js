/**
 * Read-only batch status projection. The official root projection, task board
 * and child history remain the sole source of truth; rows only become
 * candidates when real Skill tool evidence and action validation both pass.
 */
import { TEAM_LEAD_PRESET } from '../../../../shared/team-presets.ts'
import { STUDIO_CONTRACT_VERSION } from '../../../../shared/studio-actions.ts'
import {
  CHILD_PAGE_MAX,
  fail,
  ok,
  parseStatusBody,
  publicReceipt,
} from './contract.js'
import { analyzeChildEvents } from './evidence.js'
import { checkActualSkill } from './live.js'

export function createStatusReader({ ctx, ledger }) {
  return async function status(rawBody, signal) {
    const parsed = parseStatusBody(rawBody)
    if (parsed.error) return fail(400, 'INVALID_INPUT', parsed.error)
    const clientMutationId = parsed.clientMutationId
    let state
    try {
      state = await ledger.load()
    } catch (error) {
      return fail(503, error?.code ?? 'STORAGE_UNAVAILABLE', error?.message ?? '批量回执暂时不可用。')
    }
    const receipt = state.receipts.find((item) => item.clientMutationId === clientMutationId)
    if (!receipt) return fail(404, 'BATCH_NOT_FOUND', '未找到该批量回执，请重新确认或查看官方工作群。')
    if (!receipt.rootSessionId) {
      return fail(409, 'BATCH_CONFIRM_AMBIGUOUS', '该批次没有可读取的主管根，无法核对实时结果。', { receipt: publicReceipt(receipt) })
    }
    const sessions = ctx?.get?.('sessionController')
    const teams = ctx?.get?.('agentTeams')
    const skills = ctx?.get?.('skills')
    if (!sessions || !teams || !skills?.get) {
      return fail(503, 'TEAM_UNAVAILABLE', '当前空间原生团队服务未就绪，暂不能核对批量结果。')
    }
    let rootProjection
    try {
      rootProjection = await sessions.projections({ sessionId: receipt.rootSessionId }, signal)
    } catch {
      return fail(503, 'PROJECTION_UNAVAILABLE', '无法读取主管根的官方投影，请稍后刷新。')
    }
    if (
      rootProjection?.kind !== 'sequenced' ||
      rootProjection.values?.agentPreset !== TEAM_LEAD_PRESET ||
      !rootProjection.values?.agentTeam?.enabled
    ) {
      return fail(409, 'ROOT_UNAVAILABLE', '主管根或原生团队不可用，无法核对批量结果。')
    }
    const tasks = Array.isArray(rootProjection.values.agentTeam.tasks) ? rootProjection.values.agentTeam.tasks : []
    const catalog = Array.isArray(rootProjection.values.subagentCatalog) ? rootProjection.values.subagentCatalog : []
    const rows = []
    for (const mapping of receipt.rows) {
      const task = tasks.find((item) => item.id === mapping.taskId) ?? null
      const base = {
        rowId: mapping.rowId,
        actionId: mapping.actionId,
        pageId: mapping.pageId,
        label: mapping.label,
        skill: mapping.skill,
        presetId: mapping.presetId,
        dependsOn: mapping.dependsOn,
        projectId: mapping.projectId ?? null,
        taskId: mapping.taskId,
        memberId: mapping.memberId,
        memberName: mapping.memberName,
        task: task
          ? {
              id: task.id,
              status: task.status,
              ownerId: task.ownerId ?? null,
              revision: task.revision ?? null,
              blockedBy: Array.isArray(task.blockedBy) ? task.blockedBy : [],
            }
          : null,
      }
      if (!mapping.taskId || !task) {
        rows.push({
          ...base,
          status: receipt.status === 'ambiguous' ? 'failed' : 'pending',
          validation: 'pending',
          ...(receipt.status === 'ambiguous'
            ? { error: { code: 'TASK_MISSING', message: '该行任务尚未在官方任务板出现，请以官方任务板为准。' } }
            : {}),
        })
        continue
      }
      if (task.status !== 'completed') {
        const ownerMismatch = Boolean(task.ownerId && mapping.memberId && task.ownerId !== mapping.memberId)
        rows.push({
          ...base,
          status: ownerMismatch ? 'failed' : task.status === 'in_progress' ? 'in_progress' : 'pending',
          validation: 'pending',
          ...(ownerMismatch
            ? { error: { code: 'TASK_OWNER_MISMATCH', message: '官方任务负责人与受理成员不一致，未生成候选。' } }
            : {}),
        })
        continue
      }
      if (!mapping.memberId || task.ownerId !== mapping.memberId || !catalog.some((item) => item.id === mapping.memberId)) {
        rows.push({
          ...base,
          status: 'failed',
          validation: 'failed',
          error: { code: 'MEMBER_MAPPING_MISMATCH', message: '官方任务的负责人与受理成员不一致，未生成候选。' },
        })
        continue
      }
      let childProjection
      try {
        childProjection = await sessions.projections({ sessionId: mapping.memberId }, signal)
      } catch {
        rows.push({
          ...base,
          status: 'pending',
          validation: 'pending',
          error: { code: 'PROJECTION_PENDING', message: '子成员投影暂时不可读取，请稍后刷新。' },
        })
        continue
      }
      const childValues = childProjection?.values ?? {}
      if (childValues.agentPreset !== mapping.presetId) {
        rows.push({
          ...base,
          status: 'failed',
          validation: 'failed',
          error: { code: 'PRESET_MISMATCH', message: '子成员实际预设与行路由不一致，未生成候选。' },
        })
        continue
      }
      const selection = childValues.modelSelection?.lastUsed ?? childValues.modelSelection?.next ?? null
      const model = selection?.provider && selection?.model ? { provider: selection.provider, model: selection.model } : null
      if (!model) {
        rows.push({
          ...base,
          status: 'failed',
          validation: 'failed',
          error: { code: 'MODEL_MISMATCH', message: '无法从子成员投影核对实际模型，未生成候选。' },
        })
        continue
      }
      let page
      try {
        page = await sessions.events(
          {
            address: {
              kind: 'subagent',
              parentSessionId: receipt.rootSessionId,
              childSessionId: mapping.memberId,
              mode: 'continuable',
            },
            maxMessages: CHILD_PAGE_MAX,
          },
          signal,
        )
      } catch {
        rows.push({
          ...base,
          status: 'pending',
          validation: 'pending',
          error: { code: 'CHILD_HISTORY_PENDING', message: '子成员历史暂时不可读取，请稍后刷新。' },
        })
        continue
      }
      if (page?.hasMore === true) {
        rows.push({
          ...base,
          status: 'failed',
          validation: 'failed',
          error: { code: 'CHILD_HISTORY_INCOMPLETE', message: '子成员历史页未完整读取，不能确认 Skill 调用与完整结果。' },
        })
        continue
      }
      const events = Array.isArray(page?.records)
        ? page.records.filter((record) => record?.type === 'event' && record.event).map((record) => record.event)
        : []
      const checked = await checkActualSkill(ctx, mapping.skill, mapping.actionId)
      if (checked.code) {
        rows.push({ ...base, status: 'failed', validation: 'failed', error: { code: checked.code, message: checked.message } })
        continue
      }
      if (!mapping.input || typeof mapping.input !== 'object' || Array.isArray(mapping.input)) {
        rows.push({
          ...base,
          status: 'failed',
          validation: 'failed',
          error: { code: 'INPUT_CONTEXT_MISSING', message: '此批次输入上下文不在当前运行内存中，请从原页面重新核对。' },
        })
        continue
      }
      const normalizedRow = { rowId: mapping.rowId, actionId: mapping.actionId, input: mapping.input }
      const analysis = analyzeChildEvents(events, mapping, normalizedRow, checked.actual, model)
      if (analysis.pending) {
        rows.push({
          ...base,
          status: 'pending',
          validation: 'pending',
          error: { code: analysis.code, message: analysis.message },
        })
        continue
      }
      if (!analysis.ok) {
        rows.push({
          ...base,
          status: 'failed',
          validation: 'failed',
          error: { code: analysis.code, message: analysis.message },
        })
        continue
      }
      const evidence = {
        actionId: mapping.actionId,
        actionContractVersion: STUDIO_CONTRACT_VERSION,
        rowId: mapping.rowId,
        skill: {
          name: mapping.skill.name,
          version: mapping.skill.version,
          contentHash: mapping.skill.contentHash,
          provider: checked.pinned.provider,
        },
        invocation: analysis.invocation,
        presetId: mapping.presetId,
        model,
        sessionId: mapping.memberId,
        taskId: mapping.taskId,
        memberId: mapping.memberId,
        seq: analysis.seq,
        turn: analysis.turn,
        inputDigest: mapping.inputDigest ?? null,
        outputDigest: analysis.outputDigest,
        validation: 'passed',
        adoption: 'candidate',
      }
      const runtimeState = analysis.ok
        ? 'completed'
        : base.task?.status === 'in_progress'
          ? 'task_active'
          : base.task?.status === 'pending'
            ? 'task_pending'
            : base.task?.status === 'completed'
              ? 'completed'
              : 'unknown'
      rows.push({
        ...base,
        status: 'candidate',
        runtimeState,
        validation: 'passed',
        seq: analysis.seq,
        turn: analysis.turn,
        invocation: analysis.invocation,
        evidence,
        candidate: {
          actionId: mapping.actionId,
          pageId: mapping.pageId,
          items: analysis.items,
          text: analysis.text,
          evidence,
          input: { ...mapping.input },
          ...(mapping.projectId ? { projectId: mapping.projectId } : {}),
        },
      })
    }
    return ok({
      receipt: publicReceipt(receipt),
      root: {
        sessionId: receipt.rootSessionId,
        agentPreset: rootProjection.values.agentPreset,
        agentTeam: {
          enabled: rootProjection.values.agentTeam.enabled,
          tasks: tasks.map((task) => ({
            id: task.id,
            subject: task.subject,
            status: task.status,
            ownerId: task.ownerId ?? null,
            blockedBy: Array.isArray(task.blockedBy) ? task.blockedBy : [],
            revision: task.revision ?? null,
          })),
        },
        subagentCatalog: catalog.map((item) => ({
          id: item.id,
          name: item.name,
          ...(typeof item.mode === 'string' ? { mode: item.mode } : {}),
        })),
      },
      rows,
    })
  }
}
