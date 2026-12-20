import { TEAM_ARCHITECTURES } from '../../../shared/team-architectures.ts'
import { TEAM_IMAGE_PRESET, TEAM_LEAD_PRESET } from '../../../shared/team-presets.ts'

const fail = (status, message) => ({ status, body: { ok: false, error: { message } } })
const occupied = () => fail(409, '工作群已有内容或正在启动，请刷新查看，勿重复执行。')

function instructionFor(step, steps, task, instruction) {
  const downstream = steps.filter(other => other.after.includes(step.id)).map(other => other.id)
  return [
    `你是 ${step.id}，仅执行原生共享任务 ${task.id}：${step.duty}。不要另建任务、发布或向主管自动发送消息。`,
    '先用 team_task_get 核对状态，已完成或非本人负责则停止。未分派且已就绪时按最新 revision 认领；并发冲突先回读。',
    step.after.length ? `等待 ${step.after.join('、')} 通过 send_message 交接。未收到全部成果或依赖未完成时，简短回复待命并结束本轮，不轮询。` : '',
    '核验交付后才按最新 revision 完成任务。若无法完成，保留未完成并说明原因。',
    downstream.length ? `完成后用 send_message 分别向 ${downstream.join('、')} 交接已核实成果与授权引用。` : '',
    '在本会话完整展示交付结果或阻塞原因。',
    `用户工作指令：\n${instruction}`,
  ].filter(Boolean).join('\n')
}

// One explicit owner action on an unused lead. No retry, dispatch loop, private
// task store or root prompt: the native catalog and board are the receipt.
export function createTeamInitializer(ctx) {
  const starting = new Set()
  return async ({method, body}, signal) => {
    if (method !== 'POST') return fail(405, '仅允许 POST')
    const { sessionId, architecture, quickKind, instruction } = body ?? {}
    if (typeof sessionId !== 'string' || !sessionId.trim() || sessionId.length > 256 ||
        typeof architecture !== 'string' || !Object.hasOwn(TEAM_ARCHITECTURES, architecture) ||
        (quickKind !== undefined && !['text','image'].includes(quickKind)) ||
        typeof instruction !== 'string' || !instruction.trim() ||
        Object.keys(body).some(key => !['sessionId','architecture','instruction','quickKind'].includes(key))) {
      return fail(400, '请指定有效的工作群、架构和工作指令。')
    }
    if (starting.has(sessionId)) return occupied()
    starting.add(sessionId)
    let writing = false
    try {
      const sessions = ctx?.get('sessionController')
      const teams = ctx?.get('agentTeams')
      const agents = ctx?.get('subagents')
      if (!sessions || !teams || !agents?.getProvider('spawn')?.continuable) return fail(503, '原生团队服务未就绪。')
      const projection = await sessions.projections({sessionId}, signal)
      if (projection?.kind !== 'sequenced' || projection.values.agentPreset !== TEAM_LEAD_PRESET) {
        return fail(403, '请选择本空间的团队主管主会话。')
      }
      signal.throwIfAborted()
      const {agent: parent} = await sessions.resolveAgent(sessionId)
      if (!parent || parent.id !== sessionId || agents.rootOf(parent) !== parent || !teams.isEnabled(parent)) {
        return fail(403, '请开启当前主管会话的原生团队。')
      }
      const { steps } = TEAM_ARCHITECTURES[architecture]
      if ((await agents.listDescendants(sessionId, signal)).length || teams.listTasks(parent).length ||
          parent.status !== 'idle' || parent.session.deriveMessages().length) return occupied()
      const route = parent.model.current()
      if (!route?.provider || !route.model) return fail(409, '请在原生主管会话选择可用模型再执行。')
      const { running, limit } = agents.capacityOf(parent)
      const maxDepth = agents.resolveMaxDepth()
      if (maxDepth === 0 || limit - running < steps.length) return fail(409, '原生子智能体深度或空闲容量不足。')

      const tasks = new Map()
      const members = []
      writing = true
      for (const step of steps) {
        const task = await teams.createTask(parent, {
          subject: step.name, description: step.duty, blockedBy: step.after.map(id => tasks.get(id).id),
        }, signal)
        tasks.set(step.id, task)
      }
      // Register receivers first. Native reassign rejects blocked tasks, so
      // downstream members claim after actual handoff, not by guessed ID.
      for (const step of [...steps].reverse()) {
        const task = tasks.get(step.id)
        const run = await agents.startActivation({
          parent, provider: 'spawn', name: step.id, label: step.name, maxDepth,
          agentPreset: architecture === 'quick' && quickKind === 'image' ? TEAM_IMAGE_PRESET : step.preset,
          prompt: [{type:'text', text: instructionFor(step, steps, task, instruction.trim())}],
          signal, delivery: 'caller',
        })
        // Admission, not completion. DSH owns the live children after acceptance.
        void run.result.catch(() => {})
        members.unshift({name: step.id, id: run.childId})
        const current = teams.getTask(parent, task.id)
        if (current.ready && !current.ownerId && current.status === 'pending') {
          try {
            await teams.updateTask(parent, {taskId:task.id, expectedRevision:current.revision, action:'reassign', owner:run.childId}, signal)
          } catch (error) {
            if (error?.code !== 'TEAM_TASK_STALE_REVISION' || teams.getTask(parent, task.id).ownerId !== run.childId) throw error
          }
        }
      }
      return { status:200, body:{ok:true, data:{sessionId, members, taskIds:[...tasks.values()].map(task => task.id)}} }
    } catch {
      return writing ? fail(409, '启动结果未完全确认，可能已有成员执行。请刷新共享任务，勿重复派工。')
        : fail(503, '无法核验原生团队，请检查本空间的主管会话和模型设置。')
    } finally {
      starting.delete(sessionId)
    }
  }
}
