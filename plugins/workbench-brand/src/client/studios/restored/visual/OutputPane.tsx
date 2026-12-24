/**
 * 受控的文字方案输出面板：按执行 / 改写阶段展示候选、出处、过期提示与操作回调。
 *
 * 只读取 result / rewrite 等 props，不保存草稿、不直接提交执行。
 */
import { useId } from 'react'
import { Copy, Sparkles } from 'lucide-react'
import type { VisualPageId } from '../../pages/visual-model.ts'
import { Button, Input, TextArea } from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import { candidateDisplayLabel } from './model.ts'
import type { ExecResultState, RewriteRunState, VisualCandidateField } from './config.ts'
export function OutputPane({
  pageId,
  result,
  rewrite,
  stale = false,
  summaryPills,
  onCopy,
  onSaveDraft,
  onAdopt,
  onCandidateChange,
  onRewrite,
  onCancel,
  saving = false,
}: {
  pageId: VisualPageId
  result: ExecResultState
  rewrite: RewriteRunState
  stale?: boolean
  summaryPills?: readonly string[]
  onCopy: (text: string) => void
  onSaveDraft: () => void
  onAdopt: () => void
  onCandidateChange: (key: string, value: string) => void
  onRewrite: (field: VisualCandidateField) => void
  onCancel: () => void
  saving?: boolean
}) {
  const uid = useId()
  const rewriteRunning = rewrite.phase === 'running'
  const copyValue = result.candidates
    .map((field) => ({ label: candidateDisplayLabel(field.label), value: field.value.trim() }))
    .filter((field) => field.value.length > 0)
    .map((field) => `${field.label}：${field.value}`)
    .join('\n\n')
  const paneTitle = result.phase === 'done'
    ? 'AI 文字结果'
    : result.phase === 'running'
      ? '正在执行'
      : '产出预览'
  return (
    <div className="rv-pane rv-pane--right">
      <div className="rv-cardHead">
        <h2 className="rv-cardTitle">
          <Sparkles size={14} aria-hidden="true" />
          <span>{paneTitle}</span>
          <span className="rv-cardMeta">仅文字方案</span>
        </h2>
        <div className="rv-actions">
          {result.phase === 'done' && copyValue ? (
            <Button
              type="button"
              className="rv-btn rv-btn--sm"
              variant="outline"
              size="sm"
              icon={<Copy size={12} aria-hidden="true" />}
              onClick={() => onCopy(copyValue)}
            >
              复制文字
            </Button>
          ) : null}
          <Button type="button" className="rv-btn rv-btn--sm" variant="outline" size="sm" onClick={onSaveDraft} disabled={saving}>
            {saving ? '正在保存…' : '保存草稿'}
          </Button>
        </div>
      </div>

      {result.phase === 'running' ? (
        <div className="rv-idleCanvas" role="status" aria-live="polite">
          <span className="rv-idleIcon" aria-hidden="true"><Sparkles size={20} /></span>
          <p className="rv-idleTitle">正在执行…</p>
          <p className="rv-idleDesc">正在通过当前空间官方会话处理，请稍候。取消不会清空已填写的需求。</p>
          <Button type="button" className="rv-btn" variant="outline" onClick={onCancel}>取消执行</Button>
        </div>
      ) : result.phase === 'pending' ? (
        <div className="rv-idleCanvas" role="status" aria-live="polite">
          <span className="rv-idleIcon" aria-hidden="true"><Sparkles size={20} /></span>
          <p className="rv-idleTitle">执行尚未完成回填</p>
          <p className="rv-notice">{result.message || '任务仍在进行，请稍候或在右侧官方会话中确认。'}</p>
          <p className="rv-idleDesc">当前没有可回填的结果，左侧草稿保持不变。</p>
        </div>
      ) : result.phase === 'cancelled' ? (
        <div className="rv-idleCanvas" role="status" aria-live="polite">
          <p className="rv-idleTitle">已取消本次执行</p>
          <p className="rv-notice">{result.message || '已取消本次执行；输入、未采用结果与草稿均保留。'}</p>
        </div>
      ) : result.phase === 'error' ? (
        <div className="rv-idleCanvas" role="alert">
          <p className="rv-idleTitle">执行未完成</p>
          <p className="rv-error">{result.message || '执行失败，请稍后重试。'}</p>
          <p className="rv-idleDesc">左侧草稿保持不变，不会把草稿或对话文字当作 AI 结果回填。</p>
        </div>
      ) : result.phase === 'done' ? (
        <>
          <p className="rv-notice" role="status" aria-live="polite" data-visual-result-message="">
            {result.message}{result.adopted ? ' 已采用到当前草稿。' : ''}
          </p>
          <p className="rv-cardMeta" data-visual-result-source={result.lastMode ?? 'unknown'}>
            {result.lastMode === 'rewrite'
              ? `来源：官方会话局部改写${result.rewriteTargetLabel ? `（${result.rewriteTargetLabel}）` : ''}`
              : '来源：官方会话生成'}
            {result.edited ? ' · 含人工编辑' : ''}
            {result.receiptId ? ` · 回执 ${result.receiptId}` : ''}
            {result.sessionId ? ` · 会话 ${result.sessionId}` : ''}
            {result.turn !== undefined ? ` · 第 ${result.turn} 轮` : ''}
            {result.seq !== undefined ? ` · 事件 ${result.seq}` : ''}
          </p>
          {stale ? (
            <p className="rv-notice" role="status" aria-live="polite" data-visual-result-stale="">
              左侧表单已变更，旧候选仅供复制。请重新生成后再改写或采用。
            </p>
          ) : null}
          {rewrite.phase === 'running' ? (
            <div className="rv-actions" role="status" aria-live="polite" data-visual-rewrite-state="running">
              <span className="rv-notice">{rewrite.message}</span>
              <Button type="button" className="rv-btn rv-btn--sm" variant="outline" size="sm" onClick={onCancel}>取消执行</Button>
            </div>
          ) : rewrite.phase === 'pending' ? (
            <p
              className="rv-notice"
              role="status"
              aria-live="polite"
              data-visual-rewrite-state="pending"
            >
              局部改写尚未完成回填：{rewrite.message}；原有候选结果保持不变。
            </p>
          ) : rewrite.phase === 'cancelled' ? (
            <p
              className="rv-notice"
              role="status"
              aria-live="polite"
              data-visual-rewrite-state="cancelled"
            >
              {rewrite.message} 原有候选结果保持不变。
            </p>
          ) : rewrite.phase === 'error' ? (
            <p
              className="rv-error"
              role="alert"
              data-visual-rewrite-state="error"
            >
              局部改写未完成：{rewrite.message}；原有候选结果保持不变。
            </p>
          ) : null}
          <p className="rv-idleDesc" style={{ maxWidth: 'none', textAlign: 'left' }}>
            以下为官方会话返回的文字方案，可继续编辑后「采用到创作」，或仅对某一项发起「改写此项」。本页不生成或上传图片。
          </p>
          <div className="rv-refList">
            {result.candidates.map((field) => {
              const inputId = `${uid}-candidate-${field.key.replace(/[^A-Za-z0-9_-]/g, '-')}`
              return (
                <div key={field.key} className="rv-field" data-visual-candidate={field.key}>
                  <label className="rv-label" htmlFor={inputId}>
                    <span>{field.label}</span>
                    <span className="rv-count">{field.value.length}/{field.maxLength}</span>
                  </label>
                  {field.multiline ? (
                    <TextArea
                      id={inputId}
                      className="rv-textarea"
                      rows={field.key === 'aiPlan' || field.key.endsWith(':copy') ? 3 : 2}
                      value={field.value}
                      maxLength={field.maxLength}
                      disabled={rewriteRunning}
                      data-visual-candidate-input={field.key}
                      onChange={(event) => onCandidateChange(field.key, event.currentTarget.value)}
                    />
                  ) : (
                    <Input
                      id={inputId}
                      type="text"
                      className="rv-input"
                      value={field.value}
                      maxLength={field.maxLength}
                      disabled={rewriteRunning}
                      data-visual-candidate-input={field.key}
                      onChange={(event) => onCandidateChange(field.key, event.currentTarget.value)}
                    />
                  )}
                  <div className="rv-actions" style={{ justifyContent: 'space-between' }}>
                    {field.hint ? (
                      <span className="rv-count" style={{ textAlign: 'left' }}>{field.hint}</span>
                    ) : <span />}
                    <Button
                      type="button"
                      className="rv-btn rv-btn--sm"
                      variant="outline"
                      size="sm"
                      data-visual-rewrite-target={field.key}
                      disabled={stale || rewriteRunning || !field.value.trim()}
                      aria-label={`改写此项：${candidateDisplayLabel(field.label)}`}
                      title="只局部改写这一项候选，不改动其他字段与左侧草稿"
                      onClick={() => onRewrite(field)}
                    >
                      {rewriteRunning && rewrite.targetKey === field.key ? '正在改写…' : '改写此项'}
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
          <div className="rv-actions">
            <Button
              type="button"
              className="rv-primaryBtn"
              variant="primary"
              style={{ height: 34 }}
              onClick={onAdopt}
              disabled={stale || rewriteRunning || result.adopted}
              icon={<Sparkles size={14} aria-hidden="true" />}
            >
              {result.adopted ? '再次采用修改' : '采用到创作'}
            </Button>
          </div>
        </>
      ) : (
        <div className="rv-idleCanvas">
          <span className="rv-idleIcon" aria-hidden="true"><Sparkles size={20} /></span>
          <p className="rv-idleTitle">准备就绪</p>
          <p className="rv-idleDesc">填写左侧核心信息后点击「生成文字方案」。结果仅为可编辑的文字方案，不是图片成品；确认后可「采用到创作」。</p>
          {summaryPills && summaryPills.length > 0 ? (
            <div className="rv-idlePills">
              {summaryPills.filter(Boolean).map((pill) => (
                <span key={pill} className="rv-idlePill">{pill}</span>
              ))}
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}
