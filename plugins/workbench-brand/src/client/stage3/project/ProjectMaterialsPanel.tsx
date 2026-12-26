import { useCallback, useEffect, useState } from 'react'
import { Banner, Button, Checkbox, EmptyState, Select } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  FILE_CATEGORIES,
  addGrant,
  confirmGrantSelections,
  listGrantFiles,
  removeGrant,
  resolveGrants,
  type GrantFileView,
  type GrantProgress,
  type ProjectGrantsState,
} from './grantsApi.ts'

const categoryOptions = FILE_CATEGORIES.map((item) => ({ value: item.value, label: item.label }))

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

export function ProjectMaterialsPanel({
  projectId, pickDirectory,
}: {
  readonly projectId: string
  readonly pickDirectory?: () => Promise<string | null>
}) {
  const [grantsState, setGrantsState] = useState<ProjectGrantsState | null>(null)
  const [files, setFiles] = useState<readonly GrantFileView[]>([])
  const [progress, setProgress] = useState<GrantProgress | null>(null)
  const [selected, setSelected] = useState<Record<string, boolean>>({})
  const [categories, setCategories] = useState<Record<string, string>>({})
  const [kind, setKind] = useState<'additional' | 'readonly'>('additional')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setBusy(true)
    setError('')
    try {
      const resolved = await resolveGrants(projectId)
      setGrantsState(resolved)
      if (!resolved.ok) {
        setFiles([])
        setProgress(null)
        setError(resolved.message ?? '读取项目资料授权失败')
        return
      }
      const listed = await listGrantFiles(projectId)
      if (!listed.ok) {
        setError(listed.message ?? '读取收集箱资料失败')
        return
      }
      setFiles(listed.files ?? [])
      setProgress(listed.progress ?? null)
      setSelected({})
      setCategories(Object.fromEntries((listed.files ?? [])
        .filter((file) => file.status === 'pending' && file.category)
        .map((file) => [file.sourceId, file.category as string])))
    } catch (cause) {
      setError(messageOf(cause, '读取项目资料失败'))
    } finally {
      setBusy(false)
    }
  }, [projectId])

  useEffect(() => {
    setGrantsState(null)
    setFiles([])
    setProgress(null)
    setNotice('')
    void load()
  }, [load])

  const chooseGrantDirectory = async () => {
    if (!pickDirectory) {
      setError('当前原生 Host 未提供目录选择器，未添加授权')
      return
    }
    setError('')
    setNotice('')
    try {
      const picked = await pickDirectory()
      if (!picked) return
      setBusy(true)
      const result = await addGrant(projectId, kind, picked)
      if (!result.ok) {
        setError(result.message ?? '添加资料授权失败')
        return
      }
      setNotice('资料目录已授权；原件只读枚举，不会移动或重写。')
      await load()
    } catch (cause) {
      setError(messageOf(cause, '添加资料授权失败'))
    } finally {
      setBusy(false)
    }
  }

  const revoke = async (grantId: string) => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await removeGrant(projectId, grantId)
      if (!result.ok) setError(result.message ?? '移除授权失败')
      else setNotice('授权已移除；对应命中与待确认项已失效。')
      await load()
    } catch (cause) {
      setError(messageOf(cause, '移除授权失败'))
    } finally {
      setBusy(false)
    }
  }

  const confirmSelected = async () => {
    const selections = files
      .filter((file) => file.status === 'pending' && selected[file.sourceId])
      .map((file) => ({ sourceId: file.sourceId, category: categories[file.sourceId] ?? file.category ?? 'other' }))
    if (selections.length === 0) {
      setError('请先勾选要确认入库的资料')
      return
    }
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await confirmGrantSelections(projectId, selections)
      if (result.indexed > 0) setNotice(`已确认 ${result.indexed} 份资料；${result.rejected} 份未通过复核。`)
      if (!result.ok) setError(result.message ?? (result.rejected > 0 ? '部分资料未通过授权或版本复核' : '确认失败'))
      await load()
    } catch (cause) {
      setError(messageOf(cause, '确认资料分类失败'))
    } finally {
      setBusy(false)
    }
  }

  const isolated = grantsState?.isolation?.isolated === true
  return (
    <section className="no996-project-materials" data-project-materials="">
      <div className="no996-project-materials__head">
        <div>
          <strong>项目资料 · 收集箱轻分类</strong>
          <p>只读文件名、首句、末句，原件不改；确认前不会进入可用索引。</p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void load()} loading={busy}>重新扫描</Button>
      </div>
      {error ? <Banner tone="error" role="alert">{error}</Banner> : null}
      {notice ? <Banner tone="info">{notice}</Banner> : null}
      {grantsState && !isolated ? (
        <Banner tone="warn">
          当前环境无法确认高权限隔离（{grantsState.isolation?.reason ?? 'isolation-unverified'}），可查看建议但不会确认入库。
        </Banner>
      ) : null}
      <div className="no996-project-materials__toolbar">
        <Select
          value={kind}
          options={[{ value: 'additional', label: '附加目录（可读）' }, { value: 'readonly', label: '仅查阅资料' }]}
          onChange={(value) => setKind(value as 'additional' | 'readonly')}
          ariaLabel="资料授权类型"
          size="sm"
        />
        <Button variant="secondary" size="sm" onClick={() => void chooseGrantDirectory()} disabled={busy || !pickDirectory}>添加资料目录</Button>
        <Button variant="primary" size="sm" onClick={() => void confirmSelected()} disabled={busy || !isolated}>确认选中项</Button>
      </div>
      {progress ? (
        <p className="no996-project-materials__progress" data-grant-progress="">
          已处理 {progress.processed}/{progress.total} · 待确认 {progress.pending} · 已索引 {progress.indexed} · 跳过 {progress.skipped} · 失败 {progress.failed}
        </p>
      ) : null}
      {grantsState?.grants?.length ? (
        <div className="no996-project-materials__grants">
          {grantsState.grants.filter((grant) => grant.kind !== 'main').map((grant) => (
            <Button key={grant.grantId} variant="secondary" size="sm" onClick={() => void revoke(grant.grantId)} disabled={busy}>
              移除{grant.kind === 'readonly' ? '查阅' : '附加'}授权
            </Button>
          ))}
        </div>
      ) : null}
      {files.length === 0 ? (
        <EmptyState title="还没有可整理的资料" hint="添加已授权的资料目录后，这里只显示文件名、首末句和分类建议。" />
      ) : (
        <div className="no996-project-materials__list" role="list" aria-label="收集箱资料">
          {files.map((file) => {
            const pending = file.status === 'pending'
            return (
              <div key={file.sourceId} className="no996-project-materials__row" role="listitem" data-grant-file-status={file.status}>
                <Checkbox
                  checked={selected[file.sourceId] === true}
                  onChange={(checked) => setSelected((current) => ({ ...current, [file.sourceId]: checked }))}
                  disabled={!pending || busy}
                  label={file.filename}
                  hint={file.status === 'indexed'
                    ? `已确认 · ${file.categoryLabel ?? file.category ?? ''}`
                    : file.status === 'pending'
                      ? `建议：${file.categoryLabel ?? '未分类'}${file.skipReason ? ` · ${file.skipReason}` : ''}`
                      : `跳过：${file.skipReason ?? file.status}`}
                />
                {pending ? (
                  <Select
                    value={categories[file.sourceId] ?? file.category ?? 'other'}
                    options={categoryOptions}
                    onChange={(value) => setCategories((current) => ({ ...current, [file.sourceId]: value }))}
                    ariaLabel={`${file.filename} 的分类`}
                    size="sm"
                  />
                ) : null}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
