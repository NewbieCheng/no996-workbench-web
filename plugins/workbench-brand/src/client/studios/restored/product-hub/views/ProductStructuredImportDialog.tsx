/**
 * Structured JSON import dialog: preview per-row status/diff from the current
 * single local draft and explicitly confirm exactly one new/update row.
 */
import {
  Button,
  Checkbox,
  Dialog,
  TextArea,
} from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  STRUCTURED_IMPORT_TEXT_LIMIT,
  type StructuredImportPreview,
  type StructuredImportStatus,
} from '../structured-import.ts'

function chipClassOf(status: StructuredImportStatus): string {
  if (status === 'new') return 'is-ok'
  if (status === 'update') return 'is-draft'
  if (status === 'conflict' || status === 'invalid') return 'is-warn'
  return 'is-empty'
}

export function ProductStructuredImportDialog(props: {
  readonly text: string
  readonly preview: StructuredImportPreview | null
  readonly parsedError: string
  readonly selectedRowNumber: number | null
  readonly busy: boolean
  readonly error: string
  readonly onTextChange: (value: string) => void
  readonly onSelectRow: (rowNumber: number) => void
  readonly onApply: () => void
  readonly onCancel: () => void
}) {
  const {
    text, preview, parsedError, selectedRowNumber, busy, error, onTextChange, onSelectRow,
    onApply, onCancel,
  } = props
  const selectedRow = preview?.rows.find((row) => row.rowNumber === selectedRowNumber) ?? null
  const canApply = Boolean(preview && selectedRow?.selectable && !busy)
  return (
    <Dialog
      open={true}
      title="结构化导入：粘贴 JSON 数组并逐行预览"
      onClose={onCancel}
      closeLabel="关闭结构化导入预览"
    >
      <p className="ph-hint">
        支持字段：<code>name</code>（产品名称，必填）、<code>specs</code>、<code>price</code>、
        <code>certificates</code>、<code>sellingPoint</code>。未知列只提示并忽略，不会自动映射到规格；
        CSV、表格文件及 PDF/DOCX/XLSX/图片暂不支持。导入文本只作为资料显示，不会执行其中的指令。
      </p>
      <p className="ph-hint">
        本地只保留 1 份可恢复草稿：每次只确认 1 行，写入当前单稿，不创建产品记录、不写入知识库。
        预览不写入；取消零写入。
      </p>
      <TextArea
        rows={5}
        value={text}
        maxLength={STRUCTURED_IMPORT_TEXT_LIMIT}
        spellCheck={false}
        aria-label="结构化导入 JSON 数组"
        data-structured-import-text=""
        placeholder='[{"name":"晨雾保温杯","specs":"450ml 陶瓷内胆","price":"129 元","certificates":"检测报告编号","sellingPoint":"陶瓷内胆不串味"}]'
        onChange={(event) => onTextChange(event.currentTarget.value)}
      />
      {parsedError ? (
        <p className="ph-dialogError" role="alert" data-structured-import-error="">
          {parsedError}
        </p>
      ) : null}
      {preview ? (
        <section className="ph-importPreview" aria-label="结构化导入逐行预览" data-structured-import-preview="">
          <p className="ph-hint" data-structured-import-counts="">
            共 {preview.rows.length} 行：新增 {preview.counts.new} · 更新 {preview.counts.update} · 跳过 {preview.counts.skip} · 无效 {preview.counts.invalid} · 冲突 {preview.counts.conflict}
          </p>
          <p className="ph-hint">
            当前本地单稿：{preview.currentName || '（未命名 / 空白）'}
            {preview.currentHasContent ? '（已有内容）' : '（空白）'}。{preview.scopeNote}
          </p>
          <div className="ph-importRows">
            {preview.rows.map((row) => (
              <div
                className="ph-extractItem ph-importRow"
                key={row.rowNumber}
                data-structured-import-row={row.rowNumber}
                data-structured-import-status={row.status}
                data-structured-import-selectable={row.selectable ? 'true' : 'false'}
              >
                <div className="ph-itemHead">
                  <Checkbox
                    checked={selectedRowNumber === row.rowNumber}
                    disabled={!row.selectable || busy}
                    onChange={() => onSelectRow(row.rowNumber)}
                    aria-label={`选择第 ${row.rowNumber} 行预览`}
                    label={<span>第 {row.rowNumber} 行 · {row.name || '（无名称）'}</span>}
                  />
                  <span className={`ph-chip ${chipClassOf(row.status)}`} data-structured-import-chip={row.rowNumber}>
                    {row.statusLabel}
                  </span>
                </div>
                <p className="ph-hint" data-structured-import-reason={row.rowNumber}>{row.reason}</p>
                {row.unknownKeys.length > 0 ? (
                  <p className="ph-hint">已忽略未知列：{row.unknownKeys.join('、')}（不会写入草稿）</p>
                ) : null}
                {row.status !== 'invalid' && row.issues.length > 0 ? (
                  <ul className="ph-importChanges">
                    {row.issues.map((issue, index) => (
                      <li key={index}>{issue}</li>
                    ))}
                  </ul>
                ) : null}
                {row.changes.length > 0 ? (
                  <ul className="ph-importChanges" data-structured-import-changes={row.rowNumber}>
                    {row.changes.map((change) => (
                      <li key={change.field}>
                        <strong>{change.label}</strong>：
                        {change.kind === 'append'
                          ? <>追加「{change.after}」（依据待补充，不捏造原文依据）</>
                          : <>{change.before || '（空）'} → {change.after}</>}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {row.duplicateHint ? <p className="ph-hint">{row.duplicateHint}</p> : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}
      {error ? (
        <p className="ph-dialogError" role="alert" data-structured-import-apply-error="">
          {error}
        </p>
      ) : null}
      <div className="ph-stageActions ph-dialogActions">
        <Button
          variant="primary"
          disabled={!canApply}
          onClick={onApply}
          data-structured-import-apply=""
        >
          {busy ? '正在写入并保存…' : '确认写入所选（1 行）'}
        </Button>
        <Button
          variant="secondary"
          disabled={busy}
          onClick={onCancel}
          data-structured-import-cancel=""
        >
          取消（不写入）
        </Button>
        <span className="ph-hint">只有状态为「新增」或「更新」的行可勾选确认；空值不会擦除现有字段。</span>
      </div>
    </Dialog>
  )
}
