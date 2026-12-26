/**
 * Structured JSON import dialog state: preview is derived from the current
 * single local draft, confirmation writes exactly one selected row after
 * re-checking the preview baseline, and cancel performs zero writes.
 */
import { useCallback, useMemo, useState } from 'react'
import { notify } from '../../shared/restored.tsx'
import type { StudioPageProps } from '../../../types.ts'
import type { StudioHistoryEntry, StudioHistoryController } from '../../shared/history.tsx'
import {
  historySummaryOf,
  historyTitleOf,
  normalizeProductForm,
} from '../model.ts'
import {
  STRUCTURED_IMPORT_LABELS,
  STRUCTURED_IMPORT_TEXT_LIMIT,
  applyStructuredImportRow,
  buildStructuredImportPreview,
  parseStructuredImportJson,
  type StructuredImportPreview,
} from '../structured-import.ts'
import type { ProductHubForm } from '../types.ts'

export function useProductStructuredImport(args: {
  readonly context: StudioPageProps['context']
  readonly actions: StudioPageProps['actions']
  readonly formRef: { current: ProductHubForm }
  readonly updateForm: (updater: (prev: ProductHubForm) => ProductHubForm) => void
  readonly persistSnapshot: (
    json: string,
    data: ProductHubForm,
    source?: StudioHistoryEntry<ProductHubForm>['source'],
  ) => Promise<boolean>
  readonly historyRef: { readonly current: Pick<StudioHistoryController<ProductHubForm>, 'save'> }
  readonly snapshotJson: string
  readonly currentKey: string
  readonly currentKeyRef: { current: string }
  readonly blockedReason?: string
  readonly onBeforeApply?: () => void
  readonly setNotice: (message: string) => void
}) {
  const {
    context, actions, formRef, updateForm, persistSnapshot, historyRef, snapshotJson, currentKey,
    currentKeyRef, blockedReason, onBeforeApply, setNotice,
  } = args
  const [open, setOpen] = useState(false)
  const [text, setTextState] = useState('')
  const [selectedRowNumber, setSelectedRowNumber] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const parsed = useMemo(() => parseStructuredImportJson(text), [text])
  const hostProductLabels = useMemo(
    () => (context?.products ?? []).map((product) => product.label),
    [context?.products],
  )
  const preview = useMemo<StructuredImportPreview | null>(() => {
    if (!open || !parsed.ok) return null
    return buildStructuredImportPreview({
      rows: parsed.rows,
      form: formRef.current,
      hostProductLabels,
      baselineKey: currentKey,
      baselineJson: snapshotJson,
    })
  }, [open, parsed, formRef, hostProductLabels, currentKey, snapshotJson])

  const openDialog = useCallback((): void => {
    setTextState('')
    setSelectedRowNumber(null)
    setError('')
    setBusy(false)
    setOpen(true)
  }, [])

  const closeDialog = useCallback((): void => {
    if (busy) return
    setOpen(false)
    setTextState('')
    setSelectedRowNumber(null)
    setError('')
  }, [busy])

  const setText = useCallback((value: string): void => {
    setTextState(value.slice(0, STRUCTURED_IMPORT_TEXT_LIMIT))
    setSelectedRowNumber(null)
    setError('')
  }, [])

  const selectRow = useCallback((rowNumber: number): void => {
    setSelectedRowNumber((prev) => (prev === rowNumber ? null : rowNumber))
    setError('')
  }, [])

  const applySelected = useCallback(async (): Promise<void> => {
    if (busy) return
    if (blockedReason) {
      setError(blockedReason)
      setNotice(blockedReason)
      notify(actions, blockedReason, 'warning')
      return
    }
    if (!preview || !preview.ok) {
      setError('请先粘贴可解析的 JSON 数组并查看逐行预览。')
      return
    }
    if (selectedRowNumber === null) {
      setError('请先选择一行状态为「新增」或「更新」的预览行。')
      return
    }
    const row = preview.rows.find((item) => item.rowNumber === selectedRowNumber)
    if (!row || !row.selectable) {
      setError('所选行当前不可写入（无效、跳过或冲突）；请重新核对预览后选择。')
      return
    }
    const currentJson = JSON.stringify(normalizeProductForm(formRef.current))
    if (preview.baselineKey !== currentKeyRef.current || preview.baselineJson !== currentJson) {
      setError('预览后产品草稿已变化，未写入；请重新核对当前预览后再确认。')
      return
    }
    const result = applyStructuredImportRow({
      form: normalizeProductForm(formRef.current),
      fields: row.fields,
      sourceText: row.sourceText,
      now: Date.now(),
    })
    if (!result.ok) {
      setError(result.reason || '该行没有可写入的变化，草稿未改变。')
      return
    }
    setBusy(true)
    setError('')
    onBeforeApply?.()
    updateForm(() => result.form)
    setOpen(false)
    setTextState('')
    setSelectedRowNumber(null)
    const labels = Array.from(new Set(result.appliedFields.map((field) => STRUCTURED_IMPORT_LABELS[field]))).join('、')
    let note = `已确认导入第 ${row.rowNumber} 行到当前本地单稿（${labels}）；未创建产品记录，未写入知识库。`
    try {
      const persisted = await persistSnapshot(JSON.stringify(result.form), result.form, { kind: 'manual' })
      let versionSaved = true
      if (context?.studioStorage) {
        versionSaved = Boolean(await historyRef.current.save(
          historyTitleOf(result.form),
          result.form,
          `${historySummaryOf(result.form)} · 结构化导入第 ${row.rowNumber} 行`,
          { kind: 'manual' },
        ))
      }
      if (!persisted) note += ' 本地草稿保存失败，当前内容已保留在页面，请稍后重试保存。'
      if (!versionSaved) note += ' 历史版本保存失败，当前草稿已保留。'
      setNotice(note)
      notify(actions, note, persisted && versionSaved ? 'ok' : 'error')
    } catch {
      note += ' 保存结果未能确认，当前草稿已保留在页面，请稍后核对。'
      setNotice(note)
      notify(actions, note, 'error')
    } finally {
      setBusy(false)
    }
  }, [
    actions, blockedReason, busy, context?.studioStorage, currentKeyRef, formRef, historyRef,
    onBeforeApply, persistSnapshot, preview, selectedRowNumber, setNotice, updateForm,
  ])

  return {
    open,
    text,
    preview,
    parsedError: parsed.ok ? '' : (parsed.error ?? ''),
    selectedRowNumber,
    busy,
    error,
    openDialog,
    closeDialog,
    setText,
    selectRow,
    applySelected,
  }
}
