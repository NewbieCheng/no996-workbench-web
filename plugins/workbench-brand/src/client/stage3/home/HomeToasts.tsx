import { TEAM_LEAD_PRESET } from '../../../../../../shared/team-presets.ts'
import type { Projection, Transfer } from './types.ts'
import type { Stage3Mode } from './config.ts'

export interface HomeToastsProps {
  readonly dispatchError: string
  readonly error: string
  readonly notice: string
  readonly transfer?: Transfer
  readonly mode: Stage3Mode
  readonly projection: Projection | null
  readonly enabled: boolean
  readonly starting: boolean
  readonly root: string
  readonly onCheckTasks: () => void
  readonly onRefresh: () => void
  readonly onOpenPlugins: () => void
  readonly onOpenIsland: () => void
  readonly onStartTeam: () => void
  readonly onOpenMain: () => void
}

/** Transient bottom-right status stack; truthfully reports real receipt/refresh states only. */
export function HomeToasts({
  dispatchError,
  error,
  notice,
  transfer,
  mode,
  projection,
  enabled,
  starting,
  root,
  onCheckTasks,
  onRefresh,
  onOpenPlugins,
  onOpenIsland,
  onStartTeam,
  onOpenMain,
}: HomeToastsProps) {
  return (
    <div className="no996-s3__toasts" aria-live="polite">
      {dispatchError && <div className="no996-s3__toast is-error" role="alert">{dispatchError}
        <button className="no996-s3__link" onClick={onCheckTasks}>核对任务</button></div>}
      {error && <div className="no996-s3__toast is-error" role="alert">{error}
        <button className="no996-s3__link" onClick={root ? onRefresh : onOpenPlugins}>{root ? '重新读取' : '管理插件'}</button></div>}
      {notice && <div className="no996-s3__toast">{notice}</div>}
      {transfer && mode !== 'island' && <div className="no996-s3__toast">任务交接：{transfer.label}
        <button className="no996-s3__link" onClick={onOpenIsland}>查看 3D 空间</button></div>}
      {projection && !enabled && !starting && <div className="no996-s3__toast">当前会话未开启团队模式
        {projection.agentPreset === TEAM_LEAD_PRESET ? <button className="no996-s3__link" onClick={onStartTeam}>开启团队</button>
          : <button className="no996-s3__link" onClick={onOpenMain}>前往原会话设置</button>}</div>}
    </div>
  )
}
