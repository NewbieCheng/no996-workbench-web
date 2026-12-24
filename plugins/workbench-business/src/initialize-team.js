/**
 * Legacy POST /local/v1/stage3/initialize compatibility adapter.
 *
 * There is no private task/member dispatcher here anymore: the old
 * quick/parallel/delivery names expand through shared built-in batch templates
 * into ordinary validated Skill actions and go through the same batch
 * preview/confirm service (one root, one official shared board, idempotent
 * receipts). Image creation is intentionally blocked because no image tool or
 * verified attachment path is authorized here.
 */
import { randomUUID } from 'node:crypto'
import { TEAM_ARCHITECTURES } from '../../../shared/team-architectures.ts'
import { buildStudioBatchTemplate } from '../../../shared/studio-batch-templates.ts'

const PREVIEW_PATH = '/local/v1/stage3/batch/preview'
const CONFIRM_PATH = '/local/v1/stage3/batch/confirm'
const fail = (status, message) => ({ status, body: { ok: false, error: { code: status === 409 ? 'REQUEST_CONFLICT' : 'INVALID_INPUT', message } } })
const occupied = () => fail(409, '工作群已有内容或正在启动，请刷新查看，勿重复执行。')

export function createTeamInitializer(batchHandler) {
  const starting = new Set()
  return async ({ method, body }, signal) => {
    if (method !== 'POST') return fail(405, '仅允许 POST')
    const { sessionId, architecture, quickKind, instruction } = body ?? {}
    if (typeof sessionId !== 'string' || !sessionId.trim() || sessionId.length > 256 ||
        typeof architecture !== 'string' || !Object.hasOwn(TEAM_ARCHITECTURES, architecture) ||
        (quickKind !== undefined && !['text', 'image', 'video'].includes(quickKind)) ||
        typeof instruction !== 'string' || !instruction.trim() ||
        Object.keys(body).some((key) => !['sessionId', 'architecture', 'instruction', 'quickKind'].includes(key))) {
      return fail(400, '请指定有效的工作群、架构和工作指令。')
    }
    if (!batchHandler || typeof batchHandler !== 'function') return fail(503, '批量计划服务未就绪。')
    if (starting.has(sessionId)) return occupied()
    starting.add(sessionId)
    try {
      if (architecture === 'quick' && quickKind === 'image') {
        return fail(409, '图片创作需要授权生图工具与可核验附件回执，旧图片架构派工已退役。请使用文字动作或授权的批量计划。')
      }
      if (architecture === 'quick' && quickKind === 'video') {
        return fail(409, '视频剪辑请打开左侧「插件拓展 → 视频创作台」或使用主对话指派 openfilm-video-editing 预设。')
      }
      if (architecture === 'multimedia') {
        return fail(409, '全案影音交付涉及多模态剪辑节点，请先在主对话中由团队主管调度 openfilm-video-editing 或使用批量计划。')
      }
      const rows = buildStudioBatchTemplate(architecture, {
        topic: instruction,
        draftText: instruction,
        criteria: '核对表达是否清楚、是否夸大事实；只给出审核意见，不改写原文。',
      })
      const preview = await batchHandler({
        method: 'POST', path: PREVIEW_PATH, body: { rows, leadSessionId: sessionId },
      }, signal)
      if (preview.status !== 200 || preview.body?.ok !== true) {
        return {
          status: preview.status === 200 ? 409 : preview.status,
          body: preview.body ?? { ok: false, error: { code: 'BATCH_PREVIEW_FAILED', message: '无法核验批量模板计划。' } },
        }
      }
      const plan = preview.body.data
      if (!plan.valid) {
        const first = plan.issues?.[0]?.message
        return fail(409, first ? `当前主管根或环境不能受理该模板：${first}` : '批量模板计划未通过预览。')
      }
      const confirm = await batchHandler({
        method: 'POST', path: CONFIRM_PATH,
        body: {
          rows, leadSessionId: sessionId,
          clientMutationId: `legacy-${randomUUID()}`,
          planDigest: plan.planDigest,
        },
      }, signal)
      if (confirm.status !== 200 || confirm.body?.ok !== true) {
        return {
          status: confirm.status === 200 ? 409 : confirm.status,
          body: confirm.body ?? { ok: false, error: { code: 'BATCH_CONFIRM_FAILED', message: '启动结果未确认，请刷新工作群，勿重复派工。' } },
        }
      }
      const receipt = confirm.body.data
      const mapped = (receipt.rows ?? []).map((row) => ({
        name: row.rowId,
        id: row.memberId,
        taskId: row.taskId,
      }))
      const members = mapped.map(({ name, id }) => ({ name, id }))
      const taskIds = mapped.map(({ taskId }) => taskId)
      if (members.some((member) => typeof member.id !== 'string' || !member.id) ||
          taskIds.some((taskId) => typeof taskId !== 'string' || !taskId) ||
          taskIds.length !== rows.length) {
        return fail(409, '启动回执不完整，请先刷新工作群核对，勿重复派工。')
      }
      return { status: 200, body: { ok: true, data: { sessionId, members, taskIds } } }
    } catch (error) {
      return fail(409, error instanceof Error && error.message
        ? `批量计划未能确认：${error.message} 请刷新工作群核对，系统不会自动重发。`
        : '启动结果未完全确认，可能已有成员执行。请刷新共享任务，勿重复派工。')
    } finally {
      starting.delete(sessionId)
    }
  }
}
