import { useState } from 'react'
import { ChevronLeft, ChevronRight, Download } from 'lucide-react'
import { EXT_IMPORT_PAGE_SIZE, PLATFORM_META } from './fixtures.ts'
import { computeMaterialImport } from './model.ts'
import type { MaterialImportComputation, PluginMaterialCandidate, SavedMaterial } from './types.ts'

export interface MaterialImportControlProps {
  candidates: readonly PluginMaterialCandidate[]
  materials: readonly SavedMaterial[]
  onImport: (computation: MaterialImportComputation) => void
}

/**
 * “从插件导入”预览：原版 Popover 的本地替代实现。
 * 支持打开 / 关闭、分页、勾选、确认导入、跳过重复与结果反馈；只修改本页内存示例状态。
 */
export default function MaterialImportControl({ candidates, materials, onImport }: MaterialImportControlProps) {
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState(0)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const [tone, setTone] = useState<'ok' | 'error' | ''>('')

  const pageCount = Math.max(1, Math.ceil(candidates.length / EXT_IMPORT_PAGE_SIZE))
  const safePage = Math.min(page, pageCount - 1)
  const visible = candidates.slice(safePage * EXT_IMPORT_PAGE_SIZE, safePage * EXT_IMPORT_PAGE_SIZE + EXT_IMPORT_PAGE_SIZE)

  function toggleOpen() {
    setOpen((previous) => {
      const next = !previous
      if (next) {
        setPage(0)
        setSelectedIds([])
        setMessage('')
        setTone('')
      }
      return next
    })
  }

  function toggleRow(id: string) {
    setSelectedIds((previous) =>
      previous.includes(id) ? previous.filter((value) => value !== id) : [...previous, id],
    )
    setMessage('')
    setTone('')
  }

  function changePage(next: number) {
    setPage(Math.min(pageCount - 1, Math.max(0, next)))
    setMessage('')
    setTone('')
  }

  function handleImport() {
    const selectedCandidates = candidates.filter((candidate) => selectedIds.includes(candidate.id))
    const computation = computeMaterialImport(materials, selectedCandidates)
    onImport(computation)
    setSelectedIds([])
    setMessage(computation.message)
    setTone(computation.tone)
  }

  return (
    <div className="extref-import">
      <button
        type="button"
        className={`extref-btn extref-btn--outline extref-btn--sm extref-import__trigger${open ? ' is-open' : ''}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={toggleOpen}
      >
        <Download size={14} className="extref-import__trigger-icon" aria-hidden="true" />
        从插件导入
      </button>

      {open ? (
        <div className="extref-import__panel" role="dialog" aria-label="从插件导入素材">
          <header className="extref-import__head">
            <h3 className="extref-import__title">从插件导入素材（示例）</h3>
            <p className="extref-import__hint">
              预览并勾选后加入素材库；同编号素材会跳过。仅加入当前页面示例，不读取真实插件或写入存储。
            </p>
          </header>

          <div className="extref-import__list">
            {visible.map((entry) => {
              const checked = selectedIds.includes(entry.id)
              const exists = materials.some((material) => material.id === entry.id)
              return (
                <label key={entry.id} className={`extref-import__row${checked ? ' is-selected' : ''}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleRow(entry.id)}
                    aria-label={`选择导入：${entry.title}`}
                  />
                  <span className="extref-import__row-thumb" aria-hidden="true">
                    <img src={entry.media.covers[0] ?? entry.media.images[0] ?? ''} alt="" width={34} height={42} />
                  </span>
                  <span className="extref-import__row-body">
                    <span className="extref-import__row-title">{entry.title || '无标题'}</span>
                    <span className="extref-import__row-meta">
                      {PLATFORM_META[entry.platformId].label} · {entry.author || '未知作者'}
                      {exists ? ' · 库中已存在' : ''}
                    </span>
                  </span>
                </label>
              )
            })}
            {visible.length === 0 ? <p className="extref-import__empty">插件中暂无示例素材。</p> : null}
            {message ? (
              <p
                className="extref-import__status"
                data-tone={tone || undefined}
                role="status"
                data-testid="material-import-message"
              >
                {message}
              </p>
            ) : null}
          </div>

          <footer className="extref-import__foot">
            <button
              type="button"
              className="extref-btn extref-btn--outline extref-btn--xs"
              disabled={safePage <= 0}
              onClick={() => changePage(safePage - 1)}
            >
              <ChevronLeft size={13} /> 上一页
            </button>
            <span className="extref-import__pager" aria-live="polite">
              {safePage + 1} / {pageCount}
            </span>
            <button
              type="button"
              className="extref-btn extref-btn--outline extref-btn--xs"
              disabled={safePage >= pageCount - 1}
              onClick={() => changePage(safePage + 1)}
            >
              下一页 <ChevronRight size={13} />
            </button>
            <span className="extref-import__spacer" />
            <button
              type="button"
              className="extref-btn extref-btn--primary extref-btn--xs"
              disabled={selectedIds.length === 0}
              onClick={handleImport}
            >
              确认导入（{selectedIds.length}）
            </button>
          </footer>
        </div>
      ) : null}
    </div>
  )
}
