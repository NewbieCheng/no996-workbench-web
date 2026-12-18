import { useRef } from 'react'
import type { TeamMember } from '../../../shared/team-contract.ts'
import Island from '../home/island/Island.tsx'
import { memberStatusLabel, memberStatusTone } from './mission-model.ts'

export interface SpaceStageProps {
  members: readonly TeamMember[]
  /** 3D 中高亮的成员：选中的成员，或选中任务的负责人。 */
  highlightRef: string | null
  /** 当前真正被选中的成员（用于 aria-pressed 与选中态）。 */
  selectedMemberRef: string | null
  onSelectMember: (memberRef: string) => void
}

/**
 * 海岛底座共 7 个角色位（总管位 + 6 个工位）。成员多于 7 人时，
 * 优先保留总管与当前聚焦成员，其余按花名册顺序补满；再次选中其他成员时自动换人上岛。
 */
const ISLAND_SEATS = 7

const SHORT_GROUP_LABELS: Record<string, string> = {
  内容创作组: '内容',
  视觉设计组: '视觉',
  音视频组: '音视频',
  商业运营组: '运营',
  获客增长组: '增长',
}

function shortRole(member: TeamMember): string {
  if (member.sessionKind === 'root') return '总管'
  const raw = member.roleLabel.split('·')[0]?.trim() || member.roleLabel
  return SHORT_GROUP_LABELS[raw] ?? raw
}

function roleColor(member: TeamMember): string {
  switch (memberStatusTone(member.status)) {
    case 'running':
      return 'var(--m-primary)'
    case 'error':
      return 'var(--m-destructive)'
    default:
      return 'var(--m-muted-fg)'
  }
}

function pickIslandMembers(members: readonly TeamMember[], focusRef: string | null): TeamMember[] {
  if (members.length <= ISLAND_SEATS) return [...members]
  const picked: TeamMember[] = []
  const add = (member: TeamMember | undefined) => {
    if (!member || picked.length >= ISLAND_SEATS || picked.some((item) => item.memberRef === member.memberRef)) return
    picked.push(member)
  }
  const focus = focusRef ? members.find((member) => member.memberRef === focusRef) : undefined
  add(members.find((member) => member.sessionKind === 'root'))
  add(focus)
  for (const member of members) add(member)
  return picked
}

/**
 * 3D 空间舞台：直接复用团队首页已经开发好的 3D 海岛底座（Three.js + 正交相机 +
 * OrbitControls + 静帧回退），把真实 DSH 成员映射到海岛的 7 个角色位上。
 */
export function SpaceStage({ members, highlightRef, selectedMemberRef, onSelectMember }: SpaceStageProps) {
  const controls = useRef<{ zoom: (direction: number) => void; reset: () => void } | null>(null)
  const focusRef = highlightRef ?? selectedMemberRef
  const visible = pickIslandMembers(members, focusRef)
  const islandMembers = visible.map((member) => ({
    id: member.memberRef,
    name: member.displayName,
    role: shortRole(member),
    task: member.lastSummary ?? memberStatusLabel(member.status),
    color: roleColor(member),
  }))
  const rosterKey = islandMembers.map((member) => member.id).join('|')
  const selectedIslandId = islandMembers.some((member) => member.id === focusRef) ? focusRef ?? undefined : undefined
  const hiddenCount = members.length - islandMembers.length
  const empty = members.length === 0

  return (
    <div className="mission-stage mission-stage--island" aria-label="3D 海岛工位">
      <Island
        key={rosterKey}
        members={islandMembers}
        selectedId={selectedIslandId}
        onSelect={onSelectMember}
        controls={controls}
      />
      {empty && (
        <div className="mission-stage-empty mission-stage-empty--island" role="status">
          <p className="mission-stage-empty__title">待开工 · 当前暂无活跃成员</p>
          <p className="mission-stage-empty__text">
            3D 空间只展示 DSH 实际建立、且已被观察到的成员。在右侧主会话中交办任务后，工位会按真实成员实时激活。
          </p>
        </div>
      )}
      {hiddenCount > 0 && (
        <p className="mission-stage-roster-note" role="status">
          海岛工位展示 {islandMembers.length} / {members.length} 位成员，选中其他成员会自动上岛
        </p>
      )}
      <div className="mission-cameras" role="group" aria-label="舞台视角">
        <button type="button" aria-label="放大海岛" title="放大" onClick={() => controls.current?.zoom(1)}>
          +
        </button>
        <button type="button" aria-label="缩小海岛" title="缩小" onClick={() => controls.current?.zoom(-1)}>
          −
        </button>
        <button type="button" aria-label="重置视角" title="重置视角" onClick={() => controls.current?.reset()}>
          ⟳
        </button>
      </div>
      <p className="mission-stage-hint">
        拖动旋转 · 滚轮或双指缩放 · 点击海岛上的姓名标签选中成员。
      </p>
    </div>
  )
}