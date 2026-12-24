/**
 * 全工作台统一的「用户版 / 开发版」显示切换控件（品牌侧增量件）。
 *
 * - 数据来源只有 shared/workbench-ui/client/ui-mode.tsx 的全局偏好；
 *   点击写回 `no996.workbench.ui-mode.global.v1`，不参与鉴权、不写业务数据。
 * - 宽栏渲染清晰的两项分段（aria-pressed），窄栏/折叠态渲染单个图标按钮，
 *   标题与 aria-label 说明当前模式及下一模式；全部走通用工作台公共控件
 *   Button / IconButton（无原生 select，也不手写原生按钮样式）。
 * - 样式在同目录 ui-mode-control.css，由插件入口并入已有的
 *   `<style data-no996-brand>` 注入（见 README / 接入说明）。
 */
import { Code2, UserRound } from 'lucide-react'
import { Button, IconButton } from '../../../../../shared/workbench-ui/client/ui.tsx'
import {
  GLOBAL_UI_MODE_OPTIONS,
  useGlobalUiMode,
  type UiMode,
} from '../../../../../shared/workbench-ui/client/ui-mode.tsx'

export interface UiModeControlProps {
  /** 侧栏展开态（默认 true）。窄栏传 false 时折叠为图标切换按钮。 */
  wide?: boolean
  /** 宽控件显示「界面」短标签，默认关闭以适配侧栏底部。 */
  showLabel?: boolean
  className?: string
}

const MODE_LABELS: Record<UiMode, string> = {
  user: '用户版',
  developer: '开发版',
}

const MODE_ICONS: Record<UiMode, typeof UserRound> = {
  user: UserRound,
  developer: Code2,
}

const SWITCH_TITLE = '界面显示：用户版只保留日常常用入口；开发版显示完整工具、高级设置与调试信息。只保存在本机浏览器，不改变权限或数据。'

export function UiModeControl({
  wide = true,
  showLabel = false,
  className = '',
}: UiModeControlProps) {
  const [mode, setMode] = useGlobalUiMode()

  if (!wide) {
    const next: UiMode = mode === 'developer' ? 'user' : 'developer'
    const Icon = MODE_ICONS[mode]
    return (
      <IconButton
        label={`当前${MODE_LABELS[mode]}，点击切换到${MODE_LABELS[next]}`}
        icon={<Icon size={15} aria-hidden="true" />}
        variant="ghost"
        size="sm"
        className={['no996-ui-mode-toggle', className].filter(Boolean).join(' ')}
        data-no996-ui-mode-control=""
        data-no996-ui-mode={mode}
        title={`${SWITCH_TITLE} 当前：${MODE_LABELS[mode]}；点击切换到${MODE_LABELS[next]}。`}
        onClick={() => setMode(next)}
      />
    )
  }

  return (
    <div
      className={['no996-ui-mode', className].filter(Boolean).join(' ')}
      role="group"
      aria-label="界面显示模式"
      title={SWITCH_TITLE}
      data-no996-ui-mode-control=""
      data-no996-ui-mode={mode}
    >
      {showLabel ? <span className="no996-ui-mode__label" aria-hidden="true">界面</span> : null}
      <span className="no996-ui-mode__track">
        {GLOBAL_UI_MODE_OPTIONS.map((option) => {
          const active = mode === option.value
          return (
            <Button
              key={option.value}
              variant="ghost"
              size="sm"
              className={`no996-ui-mode__option${active ? ' is-active' : ''}`}
              data-no996-ui-mode-option={option.value}
              aria-pressed={active}
              aria-label={`${option.label}：${option.description}`}
              title={`${option.label}：${option.description}。${SWITCH_TITLE}`}
              onClick={() => {
                if (!active) setMode(option.value)
              }}
            >
              {option.label}
            </Button>
          )
        })}
      </span>
    </div>
  )
}
