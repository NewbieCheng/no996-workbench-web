import { Component, useEffect, useMemo, useRef, useState, type ErrorInfo, type ReactNode } from 'react'
import { Island } from './island/Island.tsx'
import islandCss from './island/island.css'
import type { IslandMember } from './island/seating.ts'
import type { NativeMember, Stage3Role, Stage3Template } from './api.ts'

export interface Stage3IslandProps {
  template: Stage3Template | null
  roles: Stage3Role[]
  members: NativeMember[]
  selectedRoleId?: string
  isPreview: boolean
  onSelectRole: (roleId: string) => void
  onOpenMember: (memberId: string) => void
  /** Observed owner handoff (member ids) to forward to the first-version island. */
  transfer?: Stage3Transfer
  /** Called by the island only after it accepts a valid transfer for seated members. */
  onTransfer?: (transfer: Stage3Transfer) => void
}

export interface Stage3Transfer {
  from: string
  to: string
  seq: number
}

function sameMember(role: Stage3Role, members: NativeMember[]): NativeMember | undefined {
  if (!role.presetId) return undefined
  return members.find((member) => member.agentPreset === role.presetId)
}

class IslandErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }
  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // The fallback keeps the role list usable when WebGL or a host API is unavailable.
  }
  render(): ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

function probeWebgl(): boolean {
  if (typeof document === 'undefined') return true
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
  } catch {
    return false
  }
}

export function Stage3Island({ template, roles, members, selectedRoleId, isPreview, onSelectRole, onOpenMember, transfer, onTransfer }: Stage3IslandProps) {
  const controlsRef = useRef<{ zoom(direction: number): void; reset(): void } | null>(null)
  const [dark, setDark] = useState(false)
  // Probe during the very first render: otherwise <Island> would mount for one
  // commit even without WebGL and could accept a transfer before the fallback
  // list replaces it (the fallback list must never consume/claim the event).
  const [webgl, setWebgl] = useState(probeWebgl)
  const isPreviewMode = isPreview || members.length === 0

  // First-version island.css is imported as text by the esbuild CSS loader. It must
  // actually be attached while this view is mounted (the source's side-effect CSS
  // import is intentionally dropped by esbuild) and removed when leaving the view.
  useEffect(() => {
    if (typeof document === 'undefined') return undefined
    const style = document.createElement('style')
    style.setAttribute('data-no996-brand-island', '')
    style.textContent = islandCss
    document.head.appendChild(style)
    return () => { style.remove() }
  }, [])

  useEffect(() => {
    const read = () => {
      try {
        const body = document.body
        const root = document.documentElement
        setDark(
          body.hasAttribute('data-ds-dark-theme') ||
          body.classList.contains('dark') ||
          root.classList.contains('dark') ||
          root.getAttribute('data-theme') === 'dark',
        )
      } catch {
        setDark(false)
      }
    }
    read()
    let observer: MutationObserver | undefined
    try {
      observer = new MutationObserver(read)
      observer.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme', 'class', 'data-theme'] })
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] })
    } catch {
      observer = undefined
    }
    return () => observer?.disconnect()
  }, [])

  useEffect(() => {
    setWebgl(probeWebgl())
  }, [])

  const islandMembers = useMemo<IslandMember[]>(() => {
    const list: IslandMember[] = []
    for (const role of roles) {
      const real = sameMember(role, members)
      const stationIndex = typeof role.workstation === 'number' && Number.isInteger(role.workstation) ? role.workstation : null
      if (real) {
        list.push({
          id: real.id,
          label: real.label || real.name || role.name,
          name: real.label || real.name || role.name,
          role: role.name,
          stationIndex,
          posesIndex: stationIndex,
          status: 'member',
          selected: role.id === selectedRoleId,
        })
        continue
      }
      if (isPreviewMode) {
        // Preview figures only represent declared preset roles and are visibly marked
        // "预设岗位 · 未启动"; they are never passed as real members/tasks.
        list.push({
          id: `preset-preview:${role.id}`,
          label: role.name,
          name: role.name,
          role: role.name,
          stationIndex,
          posesIndex: stationIndex,
          status: 'preset-preview',
          selected: role.id === selectedRoleId,
        })
      }
    }
    return list
  }, [roles, members, selectedRoleId, isPreviewMode])

  const selectedIslandId = useMemo(() => {
    if (!selectedRoleId) return undefined
    const real = islandMembers.find((member) => !String(member.id).startsWith('preset-preview:') && member.selected)
    if (real) return String(real.id)
    const preview = islandMembers.find((member) => String(member.id) === `preset-preview:${selectedRoleId}`)
    return preview ? String(preview.id) : undefined
  }, [islandMembers, selectedRoleId])

  const onIslandSelect = (memberId: string) => {
    if (memberId.startsWith('preset-preview:')) {
      const roleId = memberId.slice('preset-preview:'.length)
      if (roles.some((role) => role.id === roleId)) onSelectRole(roleId)
      return
    }
    const role = roles.find((item) => sameMember(item, members)?.id === memberId)
    if (role) onSelectRole(role.id)
    else onOpenMember(memberId)
  }

  const fallback = (
    <div className="no996-s3-island__fallback" data-stage3-island-fallback="">
      <div className="no996-s3-island__fallbackHead">
        <span className="no996-s3-tag no996-s3-tag--sample">3D 渲染不可用 · 已保留工位列表</span>
        <strong>{template?.name ?? '组织架构'} · 七个物理工位</strong>
        <p>{webgl ? '3D 场景加载失败，可改用平面指挥或按下方工位列表选择岗位。' : '当前浏览器未提供 WebGL。仍可按工位列表选择岗位、查看职责并打开原生会话；这不代表 3D 已通过。'}</p>
      </div>
      <div className="no996-s3-island__seats" role="group" aria-label="工位列表（3D 降级）">
        {roles.map((role) => {
          const real = sameMember(role, members)
          const selected = role.id === selectedRoleId
          return (
            <button
              key={role.id}
              type="button"
              className={`no996-s3-island__seat${selected ? ' is-selected' : ''}`}
              data-stage3-island-seat={role.id}
              data-stage3-island-seat-index={typeof role.workstation === 'number' ? role.workstation : ''}
              aria-pressed={selected}
              onClick={() => onSelectRole(role.id)}
            >
              <span>{role.name}</span>
              <small>{real ? `成员 ${real.label || real.name || real.id.slice(0, 8)}` : '预设岗位 · 未启动'}</small>
            </button>
          )
        })}
      </div>
    </div>
  )

  return (
    <div className="no996-s3-island" data-stage3-island="">
      <div className="no996-s3-island__bar">
        <div>
          <span className="no996-s3__label">首版 Tideline 小岛 · 七工位</span>
          <small>
            {isPreview
              ? '推荐预览：顶标人物为预设岗位，不代表在线成员'
              : members.length > 0
                ? `真实成员 ${members.length} 人 · 未启动岗位以空席表示`
                : '已采用架构：尚无真实成员，当前按预设岗位示位，未启动席位不代表在线成员'}
            {' · '}拖动旋转，滚轮缩放；工位由岗位稳定映射
          </small>
        </div>
        <div className="no996-s3-island__controls">
          <button type="button" className="no996-s3__btn no996-s3__btn--small" data-stage3-island-zoom-in="" onClick={() => controlsRef.current?.zoom(1)} aria-label="放大 3D 场景">放大</button>
          <button type="button" className="no996-s3__btn no996-s3__btn--small" data-stage3-island-zoom-out="" onClick={() => controlsRef.current?.zoom(-1)} aria-label="缩小 3D 场景">缩小</button>
          <button type="button" className="no996-s3__btn no996-s3__btn--small" data-stage3-island-reset="" onClick={() => controlsRef.current?.reset()} aria-label="复位 3D 镜头">复位</button>
        </div>
      </div>
      <div className="no996-s3-island__canvas">
        {webgl ? (
          <IslandErrorBoundary fallback={fallback}>
            <Island
              members={islandMembers}
              selectedId={selectedIslandId}
              onSelectMember={onIslandSelect}
              transfer={transfer}
              onTransfer={onTransfer}
              controls={controlsRef}
              daylight={dark ? 'dark' : 'light'}
            />
          </IslandErrorBoundary>
        ) : fallback}
      </div>
      <div className="no996-s3-island__legend">
        <span><i className="no996-s3-dot no996-s3-dot--live" />真实成员</span>
        <span><i className="no996-s3-dot no996-s3-dot--preview" />预设岗位 · 未启动</span>
        <span>物理工位：露台 / 策划中枢 / 专家位一~四 / 球场；空岗保持空席，不伪造员工。</span>
      </div>
    </div>
  )
}
