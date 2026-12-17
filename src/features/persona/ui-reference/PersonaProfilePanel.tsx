import { useMemo, useState } from 'react'
import { BookmarkCheck, Check, Pencil, Save, Star } from 'lucide-react'
import {
  ACCOUNT_CARD_MODULES,
  MODULE_META,
  fieldValue,
  formatDateTime,
  moduleFields,
  packagingNameOf,
  parseMainProfile,
  positioningNameOf,
  type AccountCardModuleId,
  type PersonaRecord,
  type ProfileField,
  type WritingMemoryUpdate,
} from './model.ts'
import WritingMemoryCard from './WritingMemoryCard.tsx'

export interface PersonaProfilePanelProps {
  record: PersonaRecord
  onSaveModule: (moduleId: AccountCardModuleId, fields: ProfileField[]) => boolean
  onSaveRaw: (content: string) => boolean
  onPreviewAction: (label: string) => void
  onChangeCombo: () => void
  onEditQuestionnaire: () => void
  onSetDefault: () => void
  onSaveWriting: (update: WritingMemoryUpdate, label: string) => boolean
}

/**
 * 人设主档：5 个核心模块（人物优势 / 目标人群与需求 / 定位方案 / 账号包装建议 / 表达红线）
 * + 单模块与全局编辑 + 旧版原文折叠 + 写作记忆卡。
 */
export function PersonaProfilePanel({
  record,
  onSaveModule,
  onSaveRaw,
  onPreviewAction,
  onChangeCombo,
  onEditQuestionnaire,
  onSetDefault,
  onSaveWriting,
}: PersonaProfilePanelProps) {
  const parsed = useMemo(() => parseMainProfile(record.content), [record.content])
  const [globalEditing, setGlobalEditing] = useState(false)
  const [editingModule, setEditingModule] = useState<AccountCardModuleId | null>(null)
  const [drafts, setDrafts] = useState<Partial<Record<AccountCardModuleId, Record<string, string>>>>({})
  const [editingLegacy, setEditingLegacy] = useState(false)
  const [legacyDraft, setLegacyDraft] = useState(record.content)

  function buildDraft(moduleId: AccountCardModuleId): Record<string, string> {
    if (!parsed) return {}
    const block = parsed[moduleId]
    const next: Record<string, string> = {}
    for (const label of moduleFields(moduleId)) next[label] = fieldValue(block, label)
    return next
  }

  function startEditModule(moduleId: AccountCardModuleId) {
    setDrafts((prev) => ({ ...prev, [moduleId]: buildDraft(moduleId) }))
    setEditingModule(moduleId)
  }

  function toggleGlobalEdit() {
    if (globalEditing) {
      setGlobalEditing(false)
      setEditingModule(null)
      setDrafts({})
      return
    }
    if (!parsed) return
    const next: Partial<Record<AccountCardModuleId, Record<string, string>>> = {}
    for (const moduleId of ACCOUNT_CARD_MODULES) next[moduleId] = buildDraft(moduleId)
    setDrafts(next)
    setEditingModule(null)
    setGlobalEditing(true)
  }

  function cancelEdit(moduleId: AccountCardModuleId) {
    if (globalEditing) {
      setGlobalEditing(false)
      setEditingModule(null)
      setDrafts({})
      return
    }
    setEditingModule(null)
    setDrafts((prev) => {
      const next = { ...prev }
      delete next[moduleId]
      return next
    })
  }

  function saveModule(moduleId: AccountCardModuleId) {
    const draft = drafts[moduleId] ?? {}
    const fields: ProfileField[] = moduleFields(moduleId).map((label) => ({
      label,
      value: (draft[label] ?? '').trim() || '待补充',
    }))
    const ok = onSaveModule(moduleId, fields)
    if (!ok) return
    setDrafts((prev) => {
      const next = { ...prev }
      delete next[moduleId]
      return next
    })
    if (!globalEditing) setEditingModule(null)
  }

  function saveLegacy() {
    if (onSaveRaw(legacyDraft)) setEditingLegacy(false)
  }

  const positioningLabel = positioningNameOf(record)
  const packagingLabel = packagingNameOf(record)

  if (!parsed && !record.content.trim()) {
    return (
      <section className="pr-empty" data-testid="persona-profile-empty">
        <p className="pr-empty__title">暂无人设内容</p>
        <p className="pr-empty__text">这份记录还没有生成主档。可以回到问卷补充资料，或先选择主定位与表达风格。</p>
        <div className="pr-empty__actions">
          <button type="button" className="pr-btn pr-btn--primary pr-btn--sm" onClick={onEditQuestionnaire}>
            编辑问卷
          </button>
          <button type="button" className="pr-btn pr-btn--outline pr-btn--sm" onClick={onChangeCombo}>
            去选择主定位
          </button>
        </div>
      </section>
    )
  }

  if (!parsed && record.content.trim()) {
    return (
      <article className="pr-profile" data-testid="persona-profile-legacy">
        <header className="pr-hero">
          <div className="pr-hero__meta">
            <div className="pr-hero__title-row">
              <h2 className="pr-hero__title">旧版人设档案</h2>
              <div className="pr-hero__badges">
                <span className="pr-badge pr-badge--saved">
                  <Check size={12} aria-hidden="true" />
                  已保存
                </span>
                {record.isActive ? (
                  <span className="pr-badge pr-badge--default">
                    <BookmarkCheck size={12} aria-hidden="true" />
                    默认人设
                  </span>
                ) : null}
              </div>
            </div>
            <p className="pr-card-lead">
              当前为旧版或文本格式档案，无法按 5 个模块拆分展示；原文完整保留，可继续编辑。
            </p>
          </div>
          <div className="pr-hero__actions">
            <button type="button" className="pr-btn pr-btn--outline pr-btn--sm" onClick={() => onPreviewAction('复制全文')}>
              复制全文
            </button>
            <button type="button" className="pr-btn pr-btn--outline pr-btn--sm" onClick={() => onPreviewAction('导出 Markdown')}>
              导出 .md
            </button>
            <button
              type="button"
              className="pr-btn pr-btn--outline pr-btn--sm"
              onClick={() => {
                setLegacyDraft(record.content)
                setEditingLegacy((value) => !value)
              }}
            >
              <Pencil size={13} aria-hidden="true" />
              {editingLegacy ? '取消编辑' : '编辑原文'}
            </button>
            <button type="button" className="pr-btn pr-btn--ghost pr-btn--sm" onClick={onEditQuestionnaire}>
              编辑问卷
            </button>
          </div>
        </header>

        <section className={`pr-module${editingLegacy ? ' is-editing' : ''}`}>
          <header className="pr-module__head">
            <div className="pr-module__title-wrap">
              <span className="pr-module__num">00</span>
              <h3>档案原文</h3>
            </div>
          </header>
          {editingLegacy ? (
            <div className="pr-module__editor">
              <div className="pr-field">
                <label className="pr-field__label" htmlFor="pr-legacy-draft">
                  旧版档案原文
                </label>
                <textarea
                  id="pr-legacy-draft"
                  className="pr-input pr-textarea pr-textarea--mono"
                  rows={18}
                  value={legacyDraft}
                  onChange={(event) => setLegacyDraft(event.target.value)}
                />
              </div>
              <div className="pr-module__footer">
                <button type="button" className="pr-btn pr-btn--outline pr-btn--sm" onClick={() => setEditingLegacy(false)}>
                  取消
                </button>
                <button type="button" className="pr-btn pr-btn--primary pr-btn--sm" onClick={saveLegacy}>
                  <Save size={13} aria-hidden="true" />
                  保存档案
                </button>
              </div>
            </div>
          ) : (
            <pre className="pr-legacy-pre">{record.content}</pre>
          )}
        </section>
      </article>
    )
  }

  return (
    <article className="pr-profile" data-testid="persona-profile">
      <header className="pr-hero">
        <div className="pr-hero__meta">
          <div className="pr-hero__title-row">
            <h2 className="pr-hero__title">{record.name}</h2>
            <div className="pr-hero__badges">
              <span className="pr-badge pr-badge--saved">
                <Check size={12} aria-hidden="true" />
                已保存
              </span>
              {record.isActive ? (
                <span className="pr-badge pr-badge--default">
                  <BookmarkCheck size={12} aria-hidden="true" />
                  默认人设
                </span>
              ) : null}
              <span className="pr-badge pr-badge--demo">演示数据</span>
            </div>
          </div>
          <div className="pr-hero__tags">
            <span className="pr-pill">
              <span className="pr-pill__label">主定位</span>
              <strong className="pr-pill__value">{positioningLabel}</strong>
            </span>
            <span className="pr-pill">
              <span className="pr-pill__label">表达风格</span>
              <strong className="pr-pill__value">{packagingLabel}</strong>
            </span>
          </div>
          <p className="pr-hero__meta-line">
            最近保存：{formatDateTime(record.updatedAt) || '—'} · 本页示例数据，仅保存在当前页面内存
          </p>
        </div>
        <div className="pr-hero__actions">
          <button type="button" className="pr-btn pr-btn--outline pr-btn--sm" onClick={() => onPreviewAction('复制全文')}>
            复制全文
          </button>
          <button type="button" className="pr-btn pr-btn--outline pr-btn--sm" onClick={() => onPreviewAction('导出 Markdown')}>
            导出 .md
          </button>
          <button type="button" className="pr-btn pr-btn--outline pr-btn--sm" onClick={toggleGlobalEdit}>
            <Pencil size={13} aria-hidden="true" />
            {globalEditing ? '退出编辑' : '全局编辑'}
          </button>
          <button type="button" className="pr-btn pr-btn--ghost pr-btn--sm" onClick={onChangeCombo}>
            更换主定位与表达风格
          </button>
          <button type="button" className="pr-btn pr-btn--ghost pr-btn--sm" onClick={onEditQuestionnaire}>
            编辑问卷
          </button>
          {!record.isActive ? (
            <button type="button" className="pr-btn pr-btn--ghost pr-btn--sm" onClick={onSetDefault}>
              <Star size={13} aria-hidden="true" />
              设为默认
            </button>
          ) : null}
        </div>
      </header>

      <div className="pr-modules">
        {ACCOUNT_CARD_MODULES.map((moduleId) => {
          const block = parsed![moduleId]
          const editing = globalEditing || editingModule === moduleId
          const draft = drafts[moduleId] ?? {}
          const title =
            moduleId === 'positioning' || moduleId === 'packaging'
              ? block.title || MODULE_META[moduleId].label
              : MODULE_META[moduleId].label

          return (
            <section
              key={moduleId}
              id={`pr-module-${moduleId}`}
              className={`pr-module${editing ? ' is-editing' : ''}`}
              data-module={moduleId}
            >
              <header className="pr-module__head">
                <div className="pr-module__title-wrap">
                  <span className="pr-module__num">{MODULE_META[moduleId].number}</span>
                  <h3 className="pr-module__title">{title}</h3>
                </div>
                {editing ? (
                  <span className="pr-editing">
                    <span className="pr-editing__dot" aria-hidden="true" />
                    编辑中
                  </span>
                ) : (
                  <button
                    type="button"
                    className="pr-btn pr-btn--ghost pr-btn--sm"
                    disabled={editingModule !== null}
                    onClick={() => startEditModule(moduleId)}
                  >
                    <Pencil size={13} aria-hidden="true" />
                    编辑本模块
                  </button>
                )}
              </header>

              {editing ? (
                <div className="pr-module__editor">
                  <div className="pr-module__fields">
                    {moduleFields(moduleId).map((label) => {
                      const value = draft[label] ?? fieldValue(block, label)
                      return (
                        <div key={label} className="pr-field">
                          <label className="pr-field__label" htmlFor={`pr-edit-${moduleId}-${label}`}>
                            {label}
                          </label>
                          <textarea
                            id={`pr-edit-${moduleId}-${label}`}
                            className="pr-input pr-textarea"
                            rows={Math.min(5, Math.max(2, Math.ceil((value.length || 1) / 42)))}
                            value={value}
                            placeholder="请输入内容..."
                            onChange={(event) => {
                              const nextValue = event.target.value
                              setDrafts((prev) => ({
                                ...prev,
                                [moduleId]: { ...(prev[moduleId] ?? {}), [label]: nextValue },
                              }))
                            }}
                          />
                        </div>
                      )
                    })}
                  </div>
                  <div className="pr-module__footer">
                    <button
                      type="button"
                      className="pr-btn pr-btn--outline pr-btn--sm"
                      onClick={() => cancelEdit(moduleId)}
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      className="pr-btn pr-btn--primary pr-btn--sm"
                      onClick={() => saveModule(moduleId)}
                    >
                      <Save size={13} aria-hidden="true" />
                      保存本模块
                    </button>
                  </div>
                </div>
              ) : (
                <dl className="pr-fields">
                  {moduleFields(moduleId).map((label) => {
                    const value = fieldValue(block, label)
                    const empty = !value || value.trim() === '待补充'
                    return (
                      <div key={label} className="pr-fields__row">
                        <dt>{label}</dt>
                        <dd className={empty ? 'is-empty' : undefined}>{empty ? '待补充' : value}</dd>
                      </div>
                    )
                  })}
                </dl>
              )}
            </section>
          )
        })}
      </div>

      {record.legacyContent ? (
        <details className="pr-legacy">
          <summary>包含旧版人设档案记录 · 查看历史完整原文</summary>
          <p className="pr-legacy__note">旧版内容已填入上方模块，缺失信息标记为待补充；原始档案仅作为示例展示。</p>
          <pre>{record.legacyContent}</pre>
        </details>
      ) : null}

      <WritingMemoryCard key={record.id} record={record} onSaveState={onSaveWriting} />
    </article>
  )
}

export default PersonaProfilePanel
