/**
 * 总控台「演示视图」专用快照：只读演示缓存，不连真实团队、不写本地工作群、
 * 不沉淀记忆。成员与任务来自工作台已经登记的能力员工花名册与本项目口径，
 * 页面必须持续显示「演示数据」标识。
 */
import {
  TEAM_SCHEMA_VERSION,
  type TeamActivity,
  type TeamMember,
  type TeamMessage,
  type TeamSnapshot,
  type TeamTask,
  type TeamTaskStatus,
} from '../../../shared/team-contract.ts'
import {
  CAPABILITY_EMPLOYEES,
  CAPABILITY_GROUP_LABELS,
} from './capability-roster.ts'

const ROOT_REF = 's-000000000000'
const demoRoomId = 'demo'
const demoNow = 1_767_000_000_000

function shortRef(prefix: 's' | 't' | 'a', index: number): string {
  return `${prefix}-${(index + 1).toString(16).padStart(12, '0')}`
}

/** 每位能力员工一个演示任务；status 与 blockedBy 组成一条可读的创作流水线。 */
const demoPlan: readonly { status: TeamTaskStatus; blockedBy: number[] }[] = [
  { status: 'completed', blockedBy: [] }, // 人设账号卡
  { status: 'completed', blockedBy: [] }, // 产品中心
  { status: 'in_progress', blockedBy: [] }, // 产品细节图
  { status: 'pending', blockedBy: [2] }, // 模板海报 ← 产品细节图
  { status: 'pending', blockedBy: [3] }, // 海报复刻 ← 模板海报
  { status: 'in_progress', blockedBy: [1] }, // 电商详情页 ← 产品中心
  { status: 'pending', blockedBy: [1] }, // 产品定位 ← 产品中心
  { status: 'pending', blockedBy: [1] }, // 爆款标题 ← 产品中心
  { status: 'in_progress', blockedBy: [0] }, // 视频脚本 ← 人设账号卡
  { status: 'pending', blockedBy: [8] }, // 直播脚本 ← 视频脚本
  { status: 'in_progress', blockedBy: [0] }, // 小红书工坊 ← 人设账号卡
  { status: 'in_progress', blockedBy: [0] }, // 公众号工坊 ← 人设账号卡
  { status: 'pending', blockedBy: [0] }, // 朋友圈运营 ← 人设账号卡
  { status: 'pending', blockedBy: [11] }, // 配音工坊 ← 公众号工坊
  { status: 'pending', blockedBy: [13] }, // 数字人 ← 配音工坊
  { status: 'pending', blockedBy: [7] }, // 采集与素材 ← 爆款标题
  { status: 'pending', blockedBy: [] }, // 账号与资产
  { status: 'pending', blockedBy: [] }, // 会员方案
]

function memberStatusFor(taskStatus: TeamTaskStatus): TeamMember['status'] {
  if (taskStatus === 'in_progress') return 'running'
  if (taskStatus === 'completed') return 'finished'
  return 'idle'
}

export function createMissionDemoSnapshot(now: number = demoNow): TeamSnapshot {
  const tasks: TeamTask[] = CAPABILITY_EMPLOYEES.map((employee, index) => {
    const plan = demoPlan[index] ?? { status: 'pending' as const, blockedBy: [] }
    const blockedBy = plan.blockedBy
      .map((blockerIndex) => shortRef('t', blockerIndex))
      .filter((ref) => ref !== shortRef('t', index))
    const ready =
      plan.status === 'pending' &&
      blockedBy.every((ref) => {
        const blockerIndex = Number.parseInt(ref.slice(2), 16) - 1
        return demoPlan[blockerIndex]?.status === 'completed'
      })
    return {
      taskRef: shortRef('t', index),
      subject: `${employee.name} · ${employee.outputs}`,
      description: employee.duty,
      status: plan.status,
      ownerRef: shortRef('s', index + 1),
      blockedBy,
      ready,
      writeScopes: [],
      revision: 1,
      source: 'native',
    }
  })

  const members: TeamMember[] = [
    {
      memberRef: ROOT_REF,
      parentRef: null,
      displayName: '四海',
      roleLabel: '项目总管 · 今天不加班',
      sessionKind: 'root',
      status: 'idle',
      taskRefs: tasks.map((task) => task.taskRef),
      lastSummary: '演示模式：统筹 18 位能力员工完成一轮工作台内容生产。',
      source: 'native',
    },
    ...CAPABILITY_EMPLOYEES.map((employee, index): TeamMember => {
      const task = tasks[index]!
      return {
        memberRef: shortRef('s', index + 1),
        parentRef: ROOT_REF,
        displayName: employee.name,
        roleLabel: `${CAPABILITY_GROUP_LABELS[employee.group]} · 能力员工`,
        sessionKind: 'subagent',
        status: memberStatusFor(task.status),
        taskRefs: [task.taskRef],
        lastSummary: `${employee.outputs}（演示）`,
        source: 'native',
      }
    }),
  ]

  const activities: TeamActivity[] = tasks.slice(0, 8).flatMap((task, index) => {
    const actorRef = task.ownerRef!
    const base = now - (tasks.length - index) * 90_000
    const items: TeamActivity[] = [
      {
        activityRef: shortRef('a', index * 2),
        kind: 'turn',
        actorRef,
        actorKind: 'subagent',
        status: index < 2 ? 'done' : task.status === 'in_progress' ? 'started' : 'ended',
        turn: 1,
        ...(index < 2 ? { turnOutcome: 'completed' as const } : {}),
        occurredAt: base,
        timeKnown: true,
        observedAt: base,
        ...(index < 2 ? { endedAt: base + 30_000, endedTimeKnown: true } : {}),
      },
      {
        activityRef: shortRef('a', index * 2 + 1),
        kind: 'tool',
        actorRef,
        actorKind: 'subagent',
        status: index < 2 ? 'done' : task.status === 'in_progress' ? 'started' : 'ended',
        toolName: 'capability-workbench',
        occurredAt: base + 5_000,
        timeKnown: true,
        observedAt: base + 5_000,
        ...(index < 2 ? { endedAt: base + 25_000, endedTimeKnown: true } : {}),
      },
    ]
    return items
  })

  const messages: TeamMessage[] = [
    {
      messageRef: 'm-demo-0001',
      roomId: demoRoomId,
      kind: 'note',
      actor: 'user',
      actorRef: 'local-demo',
      text: '演示：先把人设账号卡和产品中心立住，再让标题、视频脚本、小红书、公众号同步展开。',
      requestId: '00000000-0000-4000-8000-000000000001',
      createdAt: now - 600_000,
    },
    {
      messageRef: 'm-demo-0002',
      roomId: demoRoomId,
      kind: 'note',
      actor: 'user',
      actorRef: 'local-demo',
      text: '演示：产品细节图和电商详情页已经在跑，模板海报和配音等前置完成后领取。',
      requestId: '00000000-0000-4000-8000-000000000002',
      createdAt: now - 480_000,
    },
    {
      messageRef: 'm-demo-0003',
      roomId: demoRoomId,
      kind: 'note',
      actor: 'user',
      actorRef: 'local-demo',
      text: '演示：这是只读演示数据，不写入真实工作群，也不会创建真实成员或任务。',
      requestId: '00000000-0000-4000-8000-000000000003',
      createdAt: now - 360_000,
    },
  ]

  return {
    schemaVersion: TEAM_SCHEMA_VERSION,
    generatedAt: now,
    native: { observed: false, rootRef: ROOT_REF },
    scope: { conversationId: null, rootRef: ROOT_REF, projectRef: null },
    mode: { enabled: true, status: 'on' },
    capabilities: {
      observeTree: true,
      readBoard: true,
      readActivity: true,
      sendToLead: false,
      setMode: false,
      note: false,
    },
    members,
    tasks,
    activities,
    messages,
    room: { id: demoRoomId, title: '演示工作群（只读，不写入真实群）' },
    failure: null,
  }
}