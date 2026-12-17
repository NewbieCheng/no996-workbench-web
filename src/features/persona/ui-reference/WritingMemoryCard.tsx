import { useEffect, useMemo, useState } from 'react'
import { Check, RotateCcw, Sparkles, X } from 'lucide-react'
import {
  applyManualWritingEdit,
  buildPersonaSummary,
  confirmWritingMemory,
  formatDateTime,
  normalizeWritingMemory,
  previewWritingMemory,
  rollbackWritingMemory,
  type CandidateDecision,
  type PersonaRecord,
  type WritingExtraction,
  type WritingMemoryRule,
  type WritingMemoryUpdate,
} from './model.ts'

export interface WritingMemoryCardProps {
  record: PersonaRecord
  /** 把写作资料更新交给页面写入内存记录；返回 false 表示被「演示保存失败」拦下。 */
  onSaveState: (update: WritingMemoryUpdate, label: string) => boolean
}

const SOURCE_LABEL: Record<string, string> = {
  sample: '样文',
  correction: '明确纠正',
  questionnaire: '问卷',
  manual: '手动维护',
  legacy: '已有写法',
}

function inline(text: string, max = 80): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  return clean.length > max ? `${clean.slice(0, max)}…` : clean
}

/**
 * 人设与写作记忆卡（补丁 02 新增 UI 的独立实现）。
 *
 * 状态覆盖：人设摘要 / 对齐问卷字段 / 表达偏好 / 近期同类样文 / 明确纠正 /
 * 提取候选与差异预览 / 采用或拒绝候选 / 确认应用 / 待确认缺口 / 已确认规则 / 版本回退。
 * 所有操作只读写本页内存记录，不调用模型、不写存储。
 */
export function WritingMemoryCard({ record, onSaveState }: WritingMemoryCardProps) {
  const memoryView = useMemo(() => normalizeWritingMemory(record), [record])
  const baseSummary = useMemo(() => buildPersonaSummary(record), [record])

  const [styleDraft, setStyleDraft] = useState(record.writingStyle)
  const [samplesDraft, setSamplesDraft] = useState(record.writingSamples)
  const [correction, setCorrection] = useState('')
  const [extraction, setExtraction] = useState<WritingExtraction | null>(null)
  const [decisions, setDecisions] = useState<Record<string, CandidateDecision>>({})
  const [localError, setLocalError] = useState('')

  useEffect(() => {
    setStyleDraft(record.writingStyle)
  }, [record.writingStyle])

  useEffect(() => {
    setSamplesDraft(record.writingSamples)
  }, [record.writingSamples])

  const pendingCandidates: WritingMemoryRule[] = extraction?.candidates ?? memoryView.pendingCandidates
  const summaryText = extraction?.summary || memoryView.summary || baseSummary.summary
  const todoItems = extraction?.todoItems ?? memoryView.todoItems ?? baseSummary.todoItems
  const analysisLines = extraction?.analysis.lines ?? memoryView.lastAnalysis ?? []
  const originalSentences = extraction
    ? extraction.originalSentences
    : (memoryView.lastSentences ?? []).map((line) => ({
        text: line.replace(/^(样文|明确纠正)：/, ''),
        source: line.startsWith('明确纠正') ? ('correction' as const) : ('sample' as const),
        length: 0,
      }))
  const versions = memoryView.versions
  const acceptedCount = pendingCandidates.filter((candidate) => decisions[candidate.id] !== 'reject').length
  const rejectedCount = pendingCandidates.length - acceptedCount

  function handleSaveProfile() {
    const next = applyManualWritingEdit(record, {
      writingStyle: styleDraft,
      writingSamples: samplesDraft,
    })
    const ok = onSaveState(
      {
        writingStyle: next.writingStyle,
        writingSamples: next.writingSamples,
        writingMemory: next.writingMemory,
        summary: next.summary,
      },
      '保存写作资料',
    )
    if (ok) {
      setExtraction(null)
      setLocalError('')
    }
  }

  function handleExtract() {
    if (!samplesDraft.trim() && !correction.trim()) {
      setLocalError('请先粘贴样文或填写明确纠正，再点“提取候选并预览差异”。')
      return
    }
    const next = previewWritingMemory(record, samplesDraft, correction)
    setExtraction(next.extraction)
    setDecisions(
      Object.fromEntries(next.extraction.candidates.map((candidate) => [candidate.id, 'accept' as CandidateDecision])),
    )
    setLocalError('')
    onSaveState(
      {
        writingStyle: next.writingStyle,
        writingSamples: next.writingSamples,
        writingMemory: next.writingMemory,
        summary: next.summary,
      },
      '提取候选并预览差异',
    )
  }

  function handleConfirm() {
    if (!pendingCandidates.length) return
    const pendingSource: PersonaRecord = {
      ...record,
      writingMemory: { ...memoryView, pendingCandidates },
    }
    const next = confirmWritingMemory(pendingSource, decisions, pendingCandidates)
    const ok = onSaveState(
      {
        writingStyle: next.writingStyle,
        writingSamples: next.writingSamples,
        writingMemory: next.writingMemory,
        summary: next.summary,
      },
      '确认应用写作规则',
    )
    if (ok) {
      setExtraction(null)
      setCorrection('')
      setDecisions({})
      setLocalError('')
    }
  }

  function handleRollback(versionId: string) {
    const next = rollbackWritingMemory(record, versionId)
    if (!next) {
      setLocalError('未找到这个版本，无法回退。')
      return
    }
    const ok = onSaveState(
      {
        writingStyle: next.writingStyle,
        writingSamples: next.writingSamples,
        writingMemory: next.writingMemory,
        summary: next.summary,
      },
      `回退写作记忆至「${next.restoredLabel}」`,
    )
    if (ok) {
      setExtraction(null)
      setDecisions({})
      setCorrection('')
      setLocalError('')
    }
  }

  return (
    <section
      className="pr-writing"
      data-testid="writing-profile-card"
      data-writing-memory="true"
      aria-labelledby="pr-writing-title"
    >
      <header className="pr-writing__head">
        <div>
          <span className="pr-eyebrow">补丁 02 新增</span>
          <h3 className="pr-card-title" id="pr-writing-title">
            人设与写作记忆
          </h3>
        </div>
        <span className="pr-chip pr-chip--soft">仅本页示例</span>
      </header>

      <section className="pr-writing__section" data-testid="persona-summary">
        <h4 className="pr-writing__title">人设摘要</h4>
        <p className="pr-writing__summary">{summaryText}</p>
        <details className="pr-writing__aligned">
          <summary>已对齐问卷字段（{baseSummary.alignedFields.length} 项）</summary>
          <ul>
            {baseSummary.alignedFields.map((field) => (
              <li key={field.field} data-aligned-field={field.field}>
                <span className="pr-writing__field-label">{field.label}</span>：{field.value}
                <span className="pr-writing__muted">（{field.source}）</span>
              </li>
            ))}
            {!baseSummary.alignedFields.length ? <li>问卷中还没有可对齐的身份/优势字段。</li> : null}
          </ul>
        </details>
      </section>

      <section className="pr-writing__section">
        <div className="pr-field">
          <label className="pr-field__label" htmlFor="persona-writing-style">
            表达偏好
          </label>
          <textarea
            id="persona-writing-style"
            className="pr-input pr-textarea"
            rows={3}
            value={styleDraft}
            placeholder="例如：短句，直接交代安排；少用感叹号和空泛抒情。"
            aria-label="表达偏好"
            onChange={(event) => setStyleDraft(event.target.value)}
          />
        </div>
        <div className="pr-field">
          <label className="pr-field__label" htmlFor="persona-writing-samples">
            近期同类样文
          </label>
          <p className="pr-field__hint">
            只学习语气、句长、开头和收尾；样文里的旧经历、金额、联系方式不会当作本次事实。每条样文之间空一行，建议写 2–5 条。
          </p>
          <textarea
            id="persona-writing-samples"
            className="pr-input pr-textarea"
            rows={7}
            value={samplesDraft}
            placeholder="粘贴自己已发布、满意的同类朋友圈，每条之间空一行。"
            aria-label="朋友圈样文"
            onChange={(event) => setSamplesDraft(event.target.value)}
          />
        </div>
        <div className="pr-field">
          <label className="pr-field__label" htmlFor="persona-writing-correction">
            明确纠正（本次提取用，可留空）
          </label>
          <textarea
            id="persona-writing-correction"
            className="pr-input pr-textarea"
            rows={2}
            value={correction}
            placeholder="例如：不要用问句；先说缘由再给安排。"
            aria-label="明确纠正"
            onChange={(event) => setCorrection(event.target.value)}
          />
        </div>

        {localError ? (
          <p className="pr-form-error" role="alert">
            {localError}
          </p>
        ) : null}

        <div className="pr-writing__actions">
          <button
            type="button"
            className="pr-btn pr-btn--outline pr-btn--sm"
            data-writing-action="save-profile"
            onClick={handleSaveProfile}
          >
            保存写作资料
          </button>
          <button
            type="button"
            className="pr-btn pr-btn--primary pr-btn--sm"
            data-writing-action="extract"
            onClick={handleExtract}
          >
            <Sparkles size={14} aria-hidden="true" />
            提取候选并预览差异
          </button>
        </div>
      </section>

      {originalSentences.length || analysisLines.length ? (
        <section className="pr-writing__section" data-testid="writing-memory-preview">
          <h4 className="pr-writing__title">第 1–3 步：摘原句与归纳</h4>
          <div className="pr-sentences" data-testid="original-sentences">
            {originalSentences.map((sentence, index) => (
              <span
                key={`${sentence.text}-${index}`}
                className="pr-sentence-chip"
                data-sentence-source={sentence.source}
              >
                <span className="pr-writing__muted">
                  {sentence.source === 'correction' ? '明确纠正' : '样文'}
                  {sentence.length ? ` ${sentence.length} 字` : ''}：
                </span>
                {inline(sentence.text, 60)}
              </span>
            ))}
            {!originalSentences.length ? <span className="pr-writing__muted">暂无原句</span> : null}
          </div>
          <div className="pr-analysis" data-testid="writing-analysis">
            <p className="pr-analysis__title">表达习惯归纳</p>
            {analysisLines.length ? (
              analysisLines.map((line) => <p key={line}>{line}</p>)
            ) : (
              <p className="pr-writing__muted">点击“提取候选并预览差异”后生成句长、用词与避用项归纳。</p>
            )}
          </div>
        </section>
      ) : null}

      <section className="pr-writing__section" data-testid="writing-candidates">
        <div className="pr-writing__row">
          <h4 className="pr-writing__title">第 4–5 步：预览差异与确认候选</h4>
          <span className="pr-writing__muted">待确认 {pendingCandidates.length} 条</span>
        </div>
        {pendingCandidates.length ? (
          <div className="pr-candidates">
            {pendingCandidates.map((candidate) => {
              const decision = decisions[candidate.id] ?? 'accept'
              return (
                <div
                  key={candidate.id}
                  className={`pr-candidate${decision === 'reject' ? ' is-rejected' : ''}`}
                  data-candidate-id={candidate.id}
                  data-candidate-decision={decision}
                >
                  <div className="pr-candidate__head">
                    <span className="pr-candidate__source">
                      {SOURCE_LABEL[candidate.source ?? 'sample'] ?? candidate.source}
                    </span>
                    <strong>{candidate.text}</strong>
                  </div>
                  <p className="pr-candidate__meta">依据：{candidate.basis}</p>
                  <p className="pr-candidate__meta">适用：{candidate.scope}</p>
                  <div className="pr-candidate__actions">
                    <button
                      type="button"
                      className={`pr-btn pr-btn--sm ${decision === 'accept' ? 'pr-btn--primary' : 'pr-btn--outline'}`}
                      data-decision="accept"
                      aria-pressed={decision === 'accept'}
                      onClick={() => setDecisions((prev) => ({ ...prev, [candidate.id]: 'accept' }))}
                    >
                      <Check size={14} aria-hidden="true" />
                      采用
                    </button>
                    <button
                      type="button"
                      className={`pr-btn pr-btn--sm ${decision === 'reject' ? 'pr-btn--primary' : 'pr-btn--outline'}`}
                      data-decision="reject"
                      aria-pressed={decision === 'reject'}
                      onClick={() => setDecisions((prev) => ({ ...prev, [candidate.id]: 'reject' }))}
                    >
                      <X size={14} aria-hidden="true" />
                      拒绝
                    </button>
                  </div>
                </div>
              )
            })}
            <div className="pr-candidate__confirm">
              <button
                type="button"
                className="pr-btn pr-btn--primary pr-btn--sm"
                data-writing-action="confirm"
                onClick={handleConfirm}
              >
                确认应用（采用 {acceptedCount} / 拒绝 {rejectedCount}）
              </button>
              <span className="pr-writing__muted">
                确认前只留在本稿候选区，不改当前写法；拒绝项不会进入下次稿件。
              </span>
            </div>
          </div>
        ) : (
          <p className="pr-writing__muted">
            先粘贴样文或填写明确纠正，再点“提取候选并预览差异”。候选确认前不会写回当前写法。
          </p>
        )}
      </section>

      <section className="pr-writing__section" data-testid="writing-todo">
        <h4 className="pr-writing__title">待确认项 / 缺口</h4>
        {todoItems.length ? (
          <ul className="pr-writing__list">
            {todoItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ) : (
          <p className="pr-writing__muted">资料暂无缺口。</p>
        )}
      </section>

      <section className="pr-writing__section" data-testid="writing-memory-rules">
        <h4 className="pr-writing__title">已确认写法规则（{memoryView.rules.length} 条）</h4>
        {memoryView.rules.length ? (
          <ul className="pr-rules">
            {memoryView.rules.map((rule) => (
              <li key={rule.id} className="pr-rule" data-writing-rule={rule.id}>
                <p>{rule.text}</p>
                <p className="pr-writing__muted">
                  依据：{rule.basis} · 适用：{rule.scope}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="pr-writing__muted">还没有已确认写法，可手动填写表达偏好或确认候选。</p>
        )}
      </section>

      <section className="pr-writing__section" data-testid="writing-memory-versions">
        <h4 className="pr-writing__title">版本记录（{versions.length} 个）</h4>
        {versions.length ? (
          <ul className="pr-versions">
            {versions.slice(0, 8).map((version) => (
              <li key={version.id} className="pr-version" data-version-id={version.id}>
                <div className="pr-version__info">
                  <p className="pr-version__label">
                    {version.label} · {formatDateTime(version.createdAt)}
                  </p>
                  <p className="pr-version__summary">{inline(version.summary, 70)}</p>
                </div>
                <button
                  type="button"
                  className="pr-btn pr-btn--outline pr-btn--sm"
                  data-rollback-version={version.id}
                  onClick={() => handleRollback(version.id)}
                >
                  <RotateCcw size={13} aria-hidden="true" />
                  回退至此版本
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="pr-writing__muted">保存写作资料或确认规则后会自动留存版本，可随时回退。</p>
        )}
      </section>
    </section>
  )
}

export default WritingMemoryCard
