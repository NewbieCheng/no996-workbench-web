import type { Dispatch, MouseEvent } from 'react'
import { Copy, Download, X } from 'lucide-react'
import type { MomentsAction } from '../model.ts'
import type { MomentsRefState } from '../types.ts'

interface Props {
  state: MomentsRefState
  dispatch: Dispatch<MomentsAction>
}

export default function MomentsExportDialog({ state, dispatch }: Props) {
  const exp = state.export
  if (!exp.open) return null
  const onBackdrop = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) dispatch({ type: 'close-export' })
  }

  return (
    <div className="mr-overlay mr-overlay--center" onClick={onBackdrop}>
      <div className="mr-dialog mr-export" role="dialog" aria-modal="true" aria-label="导出朋友圈内容（示例）">
        <header className="mr-dialog__head">
          <h3>导出朋友圈内容（示例）</h3>
          <button type="button" className="mr-icon-btn" aria-label="关闭导出弹层" onClick={() => dispatch({ type: 'close-export' })}>
            <X size={16} aria-hidden="true" />
          </button>
        </header>
        <p className="mr-dialog__desc">
          选择日期范围，生成示例 Markdown 导出预览。真实下载已关闭，只在本弹层内查看，不会写出或下载任何文件。
        </p>
        <div className="mr-export__dates">
          <label className="mr-field">
            <span className="mr-field__label">开始日期</span>
            <input
              type="date"
              className="mr-input"
              value={exp.start}
              onChange={(event) => dispatch({ type: 'export-start', value: event.target.value })}
            />
          </label>
          <label className="mr-field">
            <span className="mr-field__label">结束日期</span>
            <input
              type="date"
              className="mr-input"
              value={exp.end}
              onChange={(event) => dispatch({ type: 'export-end', value: event.target.value })}
            />
          </label>
        </div>
        {exp.error ? (
          <p className="mr-inline-error" role="alert">
            {exp.error}
          </p>
        ) : null}
        <div className="mr-dialog__foot">
          <button type="button" className="mr-btn mr-btn--outline mr-btn--sm" onClick={() => dispatch({ type: 'close-export' })}>
            取消
          </button>
          <button type="button" className="mr-btn mr-btn--primary mr-btn--sm" onClick={() => dispatch({ type: 'export-markdown' })}>
            <Download size={14} aria-hidden="true" /> 导出 Markdown（仅预览）
          </button>
        </div>
        {exp.preview ? (
          <div className="mr-export__preview" aria-live="polite">
            <div className="mr-export__preview-head">
              <span>导出预览（示例，不下载）</span>
              <button
                type="button"
                className="mr-text-btn"
                onClick={() => dispatch({ type: 'preview-copy', label: '复制导出预览', target: `${exp.start} 至 ${exp.end}` })}
              >
                <Copy size={13} aria-hidden="true" /> 复制预览文本
              </button>
            </div>
            <pre className="mr-export__preview-text">{exp.preview}</pre>
          </div>
        ) : null}
      </div>
    </div>
  )
}
