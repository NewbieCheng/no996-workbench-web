/**
 * 顶栏视图页签：创作 / 历史的受控切换控件。
 *
 * 共享顶栏外壳（RestoredHeader）仍由页面入口组合；页签、下拉与人设开关
 * 使用公共 workbench-ui 的标准控件，保留既有源码契约要求的顶栏外壳。
 */
import {
  Button,
  Pressable,
  Select,
} from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { RestoredHeader } from '../../shared/restored.tsx'
import { Icon } from '../icons.tsx'
import type { PageView, ScriptMode } from '../types.ts'

export interface ScriptViewTabsProps {
  readonly view: PageView
  readonly onViewChange: (next: PageView) => void
}

export function ScriptViewTabs({ view, onViewChange }: ScriptViewTabsProps) {
  const workVariant = view === 'work' ? 'primary' : 'secondary'
  const historyVariant = view === 'history' ? 'primary' : 'secondary'
  return (
    <div className="slr-tabs" role="tablist" aria-label="页面视图">
      <Button
        role="tab"
        size="sm"
        variant={workVariant}
        aria-selected={view === 'work'}
        onClick={() => onViewChange('work')}
      >
        创作
      </Button>
      <Button
        role="tab"
        size="sm"
        variant={historyVariant}
        aria-selected={view === 'history'}
        onClick={() => onViewChange('history')}
      >
        历史
      </Button>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 页面顶栏：标题、视图切换、人设开关与返回                                  */
/* ------------------------------------------------------------------ */

interface HeaderProps {
  readonly titleId: string
  readonly mode: ScriptMode
  readonly view: PageView
  readonly onViewChange: (next: PageView) => void
  readonly personaOn: boolean
  readonly onTogglePersona: () => void
  readonly onBack?: () => void
  readonly undoAvailable?: boolean
  readonly undoLabel?: string
  readonly onUndo?: () => void
}

export function ScriptPageHeader({
  titleId,
  mode,
  view,
  onViewChange,
  personaOn,
  onTogglePersona,
  onBack,
  undoAvailable = false,
  undoLabel = '',
  onUndo,
}: HeaderProps) {
  const isVideo = mode === 'video'
  return (
    <RestoredHeader
      titleId={titleId}
      title={isVideo ? '短视频创作' : '直播脚本'}
      onBack={onBack}
      leading={<ScriptViewTabs view={view} onViewChange={onViewChange} />}
      compact={
        <Select
          ariaLabel="页面视图"
          value={view}
          options={[
            { value: 'work', label: '创作' },
            { value: 'history', label: '历史' },
          ]}
          onChange={(value) => onViewChange(value as PageView)}
        />
      }
      actions={
        <>
          {onUndo ? (
            <Button
              size="sm"
              data-script-undo=""
              disabled={!undoAvailable}
              title={undoAvailable ? `撤销：${undoLabel || '上一步'}` : '暂无可撤销的操作'}
              aria-label={undoAvailable ? `撤销：${undoLabel || '上一步'}` : '撤销（暂无可撤销的操作）'}
              icon={<Icon name="refresh" size={13} />}
              onClick={onUndo}
            >
              撤销
            </Button>
          ) : null}
          <Pressable
            className={`slr-persona${personaOn ? ' is-on' : ''}`}
            aria-pressed={personaOn}
            aria-label={personaOn ? '已选用人设，点击关闭' : '未选用人设，点击开启'}
            title="控制本次执行是否附带可用的人设引用或人设文本"
            data-on={personaOn ? '' : undefined}
            onClick={onTogglePersona}
          >
            <Icon name="user" size={14} />
            <span>{personaOn ? '已附加人设' : '未附加人设'}</span>
            <span className="slr-switch" aria-hidden="true" />
          </Pressable>
        </>
      }
    />
  )
}
