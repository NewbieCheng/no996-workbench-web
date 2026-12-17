import { useEffect, useRef, useState } from 'react'
import type { TeamMember } from '../../../shared/team-contract.ts'
import { memberStatusLabel, memberStatusTone } from './mission-model.ts'
import { createSpaceScene, type SpaceSceneController } from './space-scene.ts'

export interface SpaceStageProps {
  members: readonly TeamMember[]
  /** 3D 中高亮的成员：选中的成员，或选中任务的负责人。 */
  highlightRef: string | null
  /** 当前真正被选中的成员（用于 aria-pressed 与选中态）。 */
  selectedMemberRef: string | null
  onSelectMember: (memberRef: string) => void
}

/**
 * 3D 工位舞台：只把真实成员交给 Three.js 场景；无 WebGL2、初始化失败、
 * 上下文丢失或渲染异常时回退为同数据的平面成员卡。
 */
export function SpaceStage({ members, highlightRef, selectedMemberRef, onSelectMember }: SpaceStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const labelsRef = useRef<HTMLDivElement | null>(null)
  const controllerRef = useRef<SpaceSceneController | null>(null)
  const onSelectRef = useRef(onSelectMember)
  onSelectRef.current = onSelectMember
  const [fallback, setFallback] = useState(false)
  const hasMembers = members.length > 0

  useEffect(() => {
    if (!hasMembers || fallback) return
    const container = containerRef.current
    const canvas = canvasRef.current
    const labels = labelsRef.current
    if (!container || !canvas || !labels) return
    let active = true
    const controller = createSpaceScene({
      container,
      canvas,
      labelsLayer: labels,
      onSelectMember: (memberRef) => onSelectRef.current(memberRef),
      onFail: () => {
        if (active) setFallback(true)
      },
    })
    if (!controller) {
      setFallback(true)
      return
    }
    controllerRef.current = controller
    return () => {
      active = false
      controllerRef.current = null
      controller.dispose()
    }
  }, [hasMembers, fallback])

  useEffect(() => {
    const controller = controllerRef.current
    if (!controller) return
    controller.update(members, highlightRef)
  }, [members, highlightRef, hasMembers, fallback])

  return (
    <div
      ref={containerRef}
      className={`mission-stage${hasMembers ? '' : ' mission-stage--empty'}${fallback ? ' mission-stage--fallback' : ''}`}
      data-fallback={fallback ? 'true' : undefined}
    >
      {!hasMembers ? (
        <div className="mission-stage-empty" role="status">
          <p className="mission-stage-empty__title">当前快照没有真实成员</p>
          <p className="mission-stage-empty__text">
            3D 空间只展示 DSH 实际建立、且已被观察到的成员，不预置固定角色，也不画空工位。
            在右侧主会话中建立成员后再回到这里查看。
          </p>
        </div>
      ) : fallback ? (
        <div className="mission-space-fallback" role="status">
          <p className="mission-space-fallback__title">
            3D 场景不可用（未提供 WebGL2 或渲染上下文丢失），已回退为平面成员卡。
          </p>
          <ul className="mission-space-cards" aria-label="真实成员卡">
            {members.map((member) => (
              <li key={member.memberRef}>
                <button
                  type="button"
                  className={`mission-space-card mission-space-card--${memberStatusTone(member.status)}${
                    highlightRef === member.memberRef ? ' is-highlight' : ''
                  }${selectedMemberRef === member.memberRef ? ' is-selected' : ''}`}
                  aria-pressed={selectedMemberRef === member.memberRef}
                  aria-label={`选择成员：${member.displayName}，${member.roleLabel}，${memberStatusLabel(member.status)}${
                    highlightRef === member.memberRef ? '，当前高亮工位' : ''
                  }`}
                  onClick={() => onSelectMember(member.memberRef)}
                >
                  <span className="mission-space-card__name">{member.displayName}</span>
                  <span className="mission-space-card__role">
                    {member.roleLabel}
                    {member.sessionKind === 'root' ? ' · 根' : ''}
                  </span>
                  <span className={`mission-tag mission-tag--${memberStatusTone(member.status)}`}>
                    {memberStatusLabel(member.status)}
                  </span>
                  <span className="mission-space-card__meta">关联任务 {member.taskRefs.length}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <>
          <canvas
            ref={canvasRef}
            className="mission-stage-canvas"
            role="img"
            aria-label="3D 团队成员工位：拖动旋转，滚轮缩放，点击工位选中成员"
          />
          <div ref={labelsRef} className="mission-space-labels" role="group" aria-label="成员工位姓名标签" />
          <p className="mission-stage-hint">
            拖动旋转 · 滚轮缩放 · 点击工位或姓名标签选中成员；窗口失焦或页面不可见时暂停渲染。
          </p>
        </>
      )}
    </div>
  )
}
