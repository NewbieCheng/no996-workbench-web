import { History, Save } from 'lucide-react'
import { Button } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { ManualTitleItem } from '../options.ts'
import type { TitlesHandoffState, TitlesRunState } from './TitlesForm.tsx'

export interface TitlesMetricsProps {
  readonly items: readonly ManualTitleItem[]
  readonly selectedId: string | null
}

/**
 * Real, locally provable counts only. Renders nothing until at least one
 * title draft exists, so the page never shows empty metric placeholders.
 */
export function TitlesMetrics({ items, selectedId }: TitlesMetricsProps) {
  if (items.length === 0) return null
  const aiCount = items.filter((item) => item.origin === 'ai').length
  const manualCount = items.length - aiCount
  const target = items.find((item) => item.id === selectedId) ?? null
  const targetIndex = target ? items.indexOf(target) : -1
  return (
    <dl className="tl-metrics" aria-label="标题草稿计数">
      <div className="tl-metric" data-tl-metric="total">
        <dt>候选标题</dt>
        <dd className="tl-metric__value">{items.length} 条</dd>
        <span className="tl-metric__hint">当前本地草稿</span>
      </div>
      <div className="tl-metric" data-tl-metric="ai">
        <dt>AI 回填</dt>
        <dd className="tl-metric__value">{aiCount} 条</dd>
        <span className="tl-metric__hint">{aiCount > 0 ? '来自官方执行结果' : '尚无 AI 回填'}</span>
      </div>
      <div className="tl-metric" data-tl-metric="manual">
        <dt>手动草稿</dt>
        <dd className="tl-metric__value">{manualCount} 条</dd>
        <span className="tl-metric__hint">{manualCount > 0 ? '本地手写或整理' : '尚未手写标题'}</span>
      </div>
      <div className="tl-metric" data-tl-metric="target">
        <dt>改写目标</dt>
        <dd className="tl-metric__value">{target ? '已选' : '未选'}</dd>
        <span className="tl-metric__hint">
          {target ? `第 ${targetIndex + 1} 条 · ${target.origin === 'ai' ? 'AI 回填' : '手动草稿'}` : '在候选卡片中指定'}
        </span>
      </div>
    </dl>
  )
}

export interface TitlesRelayProps {
  readonly items: readonly ManualTitleItem[]
  readonly selectedId: string | null
  readonly runState: TitlesRunState
  readonly runMessage: string
  readonly handoffState: TitlesHandoffState
  readonly handoffAvailable: boolean
  readonly studioReady: boolean
  readonly savingHistory: boolean
  readonly historyReady: boolean
  readonly onSaveVersion: () => void
  readonly onOpenHistory: () => void
  readonly onClearTarget: () => void
}

const RUN_STATE_TEXT: Readonly<Record<TitlesRunState, { readonly label: string; readonly hint: string }>> = {
  idle: { label: '尚未运行 AI', hint: '填写受众与主题后可生成；也可直接手写标题。' },
  running: { label: 'AI 运行中', hint: '正在等待官方执行返回，本地草稿保持不变。' },
  pending: { label: '等待回填', hint: '官方执行尚未回填，结果请以原会话与后续提示为准。' },
  error: { label: '执行未完成', hint: '现有本地草稿保持不变，可核对上方提示后重试。' },
  done: { label: '执行已结束', hint: '本次官方执行已结束，可结合上方提示查看候选。' },
}

const HANDOFF_STATE_TEXT: Readonly<Record<TitlesHandoffState, { readonly label: string; readonly hint: string }>> = {
  idle: { label: '尚未带入', hint: '可将整份草稿或单条标题带入原生对话，不会自动发送。' },
  sending: { label: '正在带入', hint: '正在打开官方对话并带入草稿…' },
  done: { label: '已带入对话', hint: '草稿已带入原生对话，发送由你在官方输入框中确认。' },
  error: { label: '带入未成功', hint: '本地草稿已保留，可稍后重试。' },
}

/**
 * Process summary driven only by real page state: candidate rows, selection,
 * execution status and native-chat handoff state. No fabricated scores,
 * iterations or relay-stage receipts are rendered.
 */
export function TitlesRelay({
  items, selectedId, runState, runMessage, handoffState, handoffAvailable, studioReady,
  savingHistory, historyReady, onSaveVersion, onOpenHistory, onClearTarget,
}: TitlesRelayProps) {
  const aiCount = items.filter((item) => item.origin === 'ai').length
  const manualCount = items.length - aiCount
  const target = items.find((item) => item.id === selectedId) ?? null
  const targetIndex = target ? items.indexOf(target) : -1
  const run = RUN_STATE_TEXT[runState]
  const runHint = runMessage.trim() || run.hint
  const saveDisabled = savingHistory || !historyReady
  const saveTitle = !historyReady
    ? '业务存储尚未就绪，暂不能保存历史版本'
    : savingHistory
      ? '正在保存当前草稿为历史版本'
      : '将当前草稿保存为新的历史版本'
  const handoff = handoffState === 'idle' && !handoffAvailable
    ? { label: '入口不可用', hint: '当前宿主未提供原生对话入口，仍可在本地编辑与复制。' }
    : HANDOFF_STATE_TEXT[handoffState]
  const actions = [
    items.length > 0
      ? '复制、编辑或删除候选；选中一条后可点「改写所选标题」。'
      : '可在候选区下方手写一条标题草稿。',
    handoffAvailable
      ? '可将整份草稿或单条标题「带到 AI 对话」，不会自动发送。'
      : '当前宿主未提供原生对话入口。',
    studioReady
      ? '填写受众与主题后可生成新标题。'
      : 'AI 生成当前未就绪，可先手写或编辑本地草稿。',
  ]
  return (
    <aside className="tl-relay" aria-label="创作状态">
      <div className="tl-relay__status">
        <div className="tl-relay__head">
          <span className="tl-kicker">状态 · STATUS</span>
          <h2 className="tl-relay__title">创作状态</h2>
        </div>
        <div className="tl-relay__round">
          <span className="tl-roundChip">{run.label}</span>
          <span className="tl-relay__roundHint">{runHint}</span>
        </div>
      </div>
      <dl className="tl-relay__facts">
        <div className="tl-relay__fact" data-tl-relay="candidates">
          <dt>候选草稿</dt>
          <dd>
            <strong>{items.length} 条</strong>
            <span>
              {items.length > 0
                ? `AI 回填 ${aiCount} 条 · 手动草稿 ${manualCount} 条`
                : '尚无标题草稿，可在简报区生成或手写。'}
            </span>
          </dd>
        </div>
        <div className="tl-relay__fact" data-tl-relay="target">
          <dt>改写目标</dt>
          <dd>
            <strong>{target ? `第 ${targetIndex + 1} 条` : '未选择'}</strong>
            <span>{target ? target.text : '在候选卡片点「设为改写目标」后可局部改写。'}</span>
            {target ? (
              <div className="tl-relay__factAction">
                <Button size="sm" onClick={onClearTarget}>取消改写目标</Button>
              </div>
            ) : null}
          </dd>
        </div>
        <div className="tl-relay__fact" data-tl-relay="handoff">
          <dt>对话草稿</dt>
          <dd>
            <strong>{handoff.label}</strong>
            <span>{handoff.hint}</span>
          </dd>
        </div>
      </dl>
      <div className="tl-relay__actions">
        <div className="tl-relay__quick">
          <Button
            variant="primary"
            size="sm"
            disabled={saveDisabled}
            title={saveTitle}
            onClick={onSaveVersion}
            icon={<Save size={13} aria-hidden="true" />}
          >
            {savingHistory ? '正在保存…' : '保存版本'}
          </Button>
          <Button
            size="sm"
            onClick={onOpenHistory}
            icon={<History size={13} aria-hidden="true" />}
          >
            查看历史
          </Button>
        </div>
        <details className="tl-relay__guide">
          <summary>可用操作与说明</summary>
          <p className="tl-hint">
            只汇总本页真实候选、执行状态与可用操作；暂无真实数据支撑的指标不展示占位值。
          </p>
          <ul>
            {actions.map((action) => <li key={action}>{action}</li>)}
          </ul>
        </details>
      </div>
    </aside>
  )
}
