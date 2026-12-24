import { TEAM_LEAD_PRESET } from '../../../../../../shared/team-presets.ts'
import { Pressable } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import type { Projection, Transfer } from './types.ts'
import type { Stage3Mode } from './config.ts'

export interface HomeToastsProps {
  readonly connecting?: boolean
  readonly connectionError?: string
  readonly onRetryConnection?: () => void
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
  connecting,
  connectionError,
  onRetryConnection,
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
      {connecting && <div className="no996-s3__toast" role="status">正在连接团队…</div>}
      {connectionError && !connecting && <div className="no996-s3__toast is-error" role="alert">团队连接失败：{connectionError}
        <Pressable className="no996-s3__link" onClick={onRetryConnection}>重试</Pressable>
        <Pressable className="no996-s3__link" onClick={onOpenPlugins}>管理插件</Pressable></div>}
      {dispatchError && <div className="no996-s3__toast is-error" role="alert">{dispatchError}
        <Pressable className="no996-s3__link" onClick={onCheckTasks}>核对任务</Pressable></div>}
      {error && <div className="no996-s3__toast is-error" role="alert">{error}
        <Pressable className="no996-s3__link" onClick={root ? onRefresh : onOpenPlugins}>{root ? '重新读取' : '管理插件'}</Pressable></div>}
      {notice && <div className="no996-s3__toast">{notice}</div>}
      {transfer && mode !== 'island' && <div className="no996-s3__toast">任务交接：{transfer.label}
        <Pressable className="no996-s3__link" onClick={onOpenIsland}>查看 3D 空间</Pressable></div>}
      {projection && !enabled && !starting && !connecting && <div className="no996-s3__toast">当前会话未开启团队模式
        {projection.agentPreset === TEAM_LEAD_PRESET ? <Pressable className="no996-s3__link" onClick={onStartTeam}>开启团队</Pressable>
          : <Pressable className="no996-s3__link" onClick={onOpenMain}>前往原会话设置</Pressable>}</div>}
    </div>
  )
}
