import { useState } from 'react'
import { Eye, Pencil, Plus, Star } from 'lucide-react'
import {
  displayNameOf,
  displaySummaryOf,
  formatDate,
  packagingNameOf,
  validateRecordName,
  type PersonaRecord,
  type PersonaRecordsLayout,
} from './model.ts'

export interface PersonaRecordsPanelProps {
  records: PersonaRecord[]
  layout: PersonaRecordsLayout
  loading?: boolean
  onOpen: (record: PersonaRecord) => void
  onSetDefault: (record: PersonaRecord) => void
  onCreate: () => void
  /** 返回 null 表示成功；返回字符串表示错误提示（空名称或演示保存失败）。 */
  onRename: (id: string, name: string) => string | null
}

function ModeBadge({ mode }: { mode: PersonaRecord['mode'] }) {
  return (
    <span className={`pr-mode-badge${mode === 'advanced' ? ' is-advanced' : ''}`}>
      {mode === 'advanced' ? '高级版' : '简易版'}
    </span>
  )
}

/**
 * 人设记录 / 历史：卡片与列表两种布局、打开档案、设为默认、行内重命名、空态与加载态。
 */
export function PersonaRecordsPanel({
  records,
  layout,
  loading = false,
  onOpen,
  onSetDefault,
  onCreate,
  onRename,
}: PersonaRecordsPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftName, setDraftName] = useState('')
  const [renameError, setRenameError] = useState('')

  function beginRename(record: PersonaRecord) {
    setEditingId(record.id)
    setDraftName(record.name)
    setRenameError('')
  }

  function cancelRename() {
    setEditingId(null)
    setRenameError('')
  }

  function saveName(record: PersonaRecord) {
    const validation = validateRecordName(draftName)
    if (validation) {
      setRenameError(validation)
      return
    }
    const error = onRename(record.id, draftName)
    if (error) {
      setRenameError(error)
      return
    }
    setEditingId(null)
    setRenameError('')
  }

  function renderActions(record: PersonaRecord) {
    if (editingId === record.id) {
      return (
        <div className="pr-record-actions">
          <button type="button" className="pr-btn pr-btn--primary pr-btn--sm" onClick={() => saveName(record)}>
            保存名称
          </button>
          <button type="button" className="pr-btn pr-btn--ghost pr-btn--sm" onClick={cancelRename}>
            取消
          </button>
        </div>
      )
    }
    return (
      <div className="pr-record-actions">
        <button
          type="button"
          className="pr-btn pr-btn--ghost pr-btn--sm"
          aria-label={`查看档案：${record.name}`}
          onClick={() => onOpen(record)}
        >
          <Eye size={13} aria-hidden="true" />
          查看档案
        </button>
        {!record.isActive ? (
          <button
            type="button"
            className="pr-btn pr-btn--ghost pr-btn--sm"
            aria-label={`设为默认：${record.name}`}
            onClick={() => onSetDefault(record)}
          >
            <Star size={13} aria-hidden="true" />
            设为默认
          </button>
        ) : null}
        <button
          type="button"
          className="pr-btn pr-btn--ghost pr-btn--sm"
          aria-label={`重命名：${record.name}`}
          onClick={() => beginRename(record)}
        >
          <Pencil size={13} aria-hidden="true" />
          重命名
        </button>
      </div>
    )
  }

  function renderRenameInput(record: PersonaRecord, autoFocus = false) {
    return (
      <input
        className="pr-input pr-input--sm pr-rename-input"
        autoFocus={autoFocus}
        value={draftName}
        aria-label="人设档案名称"
        onChange={(event) => {
          setDraftName(event.target.value)
          if (renameError) setRenameError('')
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            saveName(record)
          } else if (event.key === 'Escape') {
            cancelRename()
          }
        }}
      />
    )
  }

  return (
    <section className="pr-records" data-testid="persona-records" aria-label="我的人设档案">
      <header className="pr-records__head">
        <div>
          <span className="pr-eyebrow">记录 / 历史</span>
          <h2 className="pr-card-title">我的人设档案</h2>
          <p className="pr-card-lead">
            这里展示只存在当前页面内存里的示例人设档案（共 {records.length} 份）；设为默认只改变本页的默认标记，刷新后回到初始样例。
          </p>
        </div>
        <span className="pr-progress-pill">{layout === 'cards' ? '卡片视图' : '列表视图'}</span>
      </header>

      {loading ? <p className="pr-records__loading">正在读取本页人设记录…</p> : null}

      {!loading && records.length === 0 ? (
        <div className="pr-empty" data-testid="persona-records-empty">
          <p className="pr-empty__title">还没有人设档案</p>
          <p className="pr-empty__text">
            先创建一份属于自己的定位卡片。也可以点击页面顶部“恢复示例数据”，载入预置的 3 份虚构档案。
          </p>
          <div className="pr-empty__actions">
            <button type="button" className="pr-btn pr-btn--primary" onClick={onCreate}>
              <Plus size={15} aria-hidden="true" />
              新建人设
            </button>
          </div>
        </div>
      ) : null}

      {!loading && records.length > 0 && layout === 'cards' ? (
        <div className="pr-records__grid">
          {records.map((record) => {
            const editing = editingId === record.id
            return (
              <article key={record.id} className="pr-record-card" data-record-id={record.id}>
                <header className="pr-record-card__head">
                  <div className="pr-record-card__badges">
                    <ModeBadge mode={record.mode} />
                    {record.isActive ? <span className="pr-badge pr-badge--default">默认人设</span> : null}
                    <span className="pr-record-card__date">{formatDate(record.updatedAt)}</span>
                  </div>
                  <div className="pr-record-card__title-row">
                    {!editing ? <h3 className="pr-record-card__title">{displayNameOf(record)}</h3> : null}
                    {!editing ? <div className="pr-record-card__header-actions">{renderActions(record)}</div> : null}
                  </div>
                  {editing ? (
                    <div className="pr-record-card__rename-row">
                      {renderRenameInput(record)}
                      {renderActions(record)}
                    </div>
                  ) : null}
                  {editing && renameError ? (
                    <p className="pr-record-card__error" role="alert">
                      {renameError}
                    </p>
                  ) : null}
                </header>
                <dl className="pr-record-card__content">
                  <div>
                    <dt>一句话定位</dt>
                    <dd>{displaySummaryOf(record)}</dd>
                  </div>
                  <div>
                    <dt>表达风格</dt>
                    <dd>{packagingNameOf(record)}</dd>
                  </div>
                </dl>
              </article>
            )
          })}
        </div>
      ) : null}

      {!loading && records.length > 0 && layout === 'list' ? (
        <div className="pr-records-table" role="table" aria-label="人设档案列表">
          <div className="pr-records-table__head" role="row">
            <span role="columnheader">更新日期</span>
            <span role="columnheader">档案名称</span>
            <span role="columnheader">一句话定位</span>
            <span role="columnheader">表达风格</span>
            <span role="columnheader">操作</span>
          </div>
          {records.map((record) => {
            const editing = editingId === record.id
            return (
              <div key={record.id} className="pr-records-table__row" role="row" data-record-id={record.id}>
                <span role="cell" className="pr-records-table__date">
                  {formatDate(record.updatedAt)}
                </span>
                <span role="cell" className="pr-records-table__name" data-persona-id={record.id}>
                  {editing ? (
                    <>
                      {renderRenameInput(record, true)}
                      {renameError ? (
                        <span className="pr-record-card__error" role="alert">
                          {renameError}
                        </span>
                      ) : null}
                    </>
                  ) : (
                    <>
                      <span className="pr-records-table__name-text">{displayNameOf(record)}</span>
                      <ModeBadge mode={record.mode} />
                      {record.isActive ? <span className="pr-badge pr-badge--default">默认</span> : null}
                    </>
                  )}
                </span>
                <span role="cell" className="pr-records-table__summary">
                  {displaySummaryOf(record)}
                </span>
                <span role="cell">{packagingNameOf(record)}</span>
                <span role="cell" className="pr-records-table__actions">
                  {renderActions(record)}
                </span>
              </div>
            )
          })}
        </div>
      ) : null}
    </section>
  )
}

export default PersonaRecordsPanel
