import { useEffect, useRef, useState } from 'react'
import { IconCheckOutlineRegular, IconChevronLeftOutlineRegular, IconFolderOpenRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import { Banner, Button, Checkbox, Chip, Input } from '../../../../../shared/workbench-ui/client/ui'
import { describeWorkbenchError, isAbortError } from '../../../../../shared/workbench-ui/client/api'
import { explainRootError, normalizeTemplateChildren } from './model'
import { api } from './transport'

export function SetupView({ meta, mode = 'setup', onDone, onCancel, onBack }: {
  meta: any; mode?: 'setup' | 'reconfigure'; onDone: (result: any) => Promise<void> | void; onCancel?: () => void; onBack?: () => void
}) {
  const initialRoot = meta?.configured && meta?.root ? String(meta.root) : ''
  const rootLocked = Boolean(meta?.configured && (meta?.settingsEditable === false || meta?.rootSource === 'config' || String(meta?.rootSource || '').startsWith('env')))
  const [rootInput, setRootInput] = useState(initialRoot)
  const [preview, setPreview] = useState<any | null>(null)
  const [busy, setBusy] = useState<'preview' | 'confirm' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(null)
  const [includeTemplates, setIncludeTemplates] = useState(false)

  const aliveRef = useRef(true)
  const seqRef = useRef(0)
  const ctrlRef = useRef<AbortController | null>(null)

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      seqRef.current += 1
      try { ctrlRef.current?.abort() } catch { /* ignore */ }
    }
  }, [])

  const invalidatePreview = () => {
    seqRef.current += 1
    try { ctrlRef.current?.abort() } catch { /* ignore */ }
    ctrlRef.current = null
    setPreview(null)
    setError(null)
    setSaved(null)
  }

  const runPreview = async () => {
    const trimmed = rootInput.trim() || (meta?.configured && meta?.root ? String(meta.root) : '')
    if (!trimmed) { setError('请先填写知识库目录的绝对路径。'); setPreview(null); return }
    seqRef.current += 1
    const seq = seqRef.current
    try { ctrlRef.current?.abort() } catch { /* ignore */ }
    const ctrl = new AbortController()
    ctrlRef.current = ctrl
    setBusy('preview'); setError(null); setSaved(null); setPreview(null)
    try {
      const result = await api('/bootstrap/preview', { method: 'POST', body: { dataRoot: trimmed }, signal: ctrl.signal, timeoutMs: 20000 })
      if (!aliveRef.current || seq !== seqRef.current) return
      setPreview(result)
    } catch (e) {
      if (!aliveRef.current || seq !== seqRef.current) return
      if (isAbortError(e)) return
      setError(describeWorkbenchError(e))
    } finally {
      if (aliveRef.current && seq === seqRef.current) setBusy(null)
    }
  }

  const confirm = async () => {
    if (!preview) return
    const trimmed = rootInput.trim() || (meta?.configured && meta?.root ? String(meta.root) : '')
    if (!trimmed) { setError('请先填写知识库目录的绝对路径。'); return }
    if (busy) return
    const dirs: any[] = Array.isArray(preview.dirs) ? preview.dirs : []
    const templateSubdirs: string[] = []
    for (const d of dirs) {
      const kids = normalizeTemplateChildren(d?.children)
      if (kids.length === 0) continue
      for (const child of kids) templateSubdirs.push(`${d.name}/${child}`)
    }
    let body: any
    if (includeTemplates) {
      body = templateSubdirs.length > 0 ? { dataRoot: trimmed, subdirs: templateSubdirs } : { dataRoot: trimmed, includeTemplates: true }
    } else {
      body = { dataRoot: trimmed, subdirs: [] }
    }
    seqRef.current += 1
    const seq = seqRef.current
    try { ctrlRef.current?.abort() } catch { /* ignore */ }
    const ctrl = new AbortController()
    ctrlRef.current = ctrl
    setBusy('confirm'); setError(null); setSaved(null)
    try {
      // Reconfiguring an already-initialized library switches the configured
      // data root through /config. A target that already contains a library is
      // loaded as-is; an empty target lands on the normal initialization
      // wizard after the Host rebinds. Fresh setup keeps using bootstrap.
      const result = mode === 'reconfigure'
        ? await api('/config', { method: 'POST', body: { dataRoot: trimmed }, signal: ctrl.signal, timeoutMs: 30000 })
        : await api('/bootstrap/confirm', { method: 'POST', body, signal: ctrl.signal, timeoutMs: 30000 })
      if (!aliveRef.current || seq !== seqRef.current) return
      const createdCount = Array.isArray(result?.created) ? result.created.length : 0
      const conflictCount = Array.isArray(result?.conflicts) ? result.conflicts.length : 0
      setSaved(mode === 'reconfigure'
        ? '已切换到新的知识库位置。'
        : `初始化完成：新建 ${createdCount} 个目录${conflictCount ? `，跳过 ${conflictCount} 个冲突路径` : ''}。`)
      await onDone(result)
    } catch (e) {
      if (!aliveRef.current || seq !== seqRef.current) return
      if (isAbortError(e)) return
      setError(describeWorkbenchError(e))
    } finally {
      if (aliveRef.current) setBusy(null)
    }
  }

  const dirs: any[] = preview && Array.isArray(preview.dirs) ? preview.dirs : []
  const counts = {
    missing: dirs.filter((d) => d.status === 'missing').length,
    existing: dirs.filter((d) => d.status === 'existing').length,
    conflict: dirs.filter((d) => d.status === 'conflict').length,
  }
  let templateCount = 0
  for (const d of dirs) {
    const fromPreview = normalizeTemplateChildren(d?.children)
    const fallback = fromPreview.length > 0 ? fromPreview : normalizeTemplateChildren((meta?.template ?? []).find((t: any) => t?.name === d?.name)?.children)
    templateCount += fallback.length
  }
  const rootErrorText = explainRootError(meta?.rootError)

  return (
    <div className="nkb-setup" data-nkb-setup={mode} data-nkb-setup-mode={mode}>
      <section className="nkb-panel nkb-setup__panel">
        <div className="nkb-setup__head">
          <div className="nkb-setup__headcopy">
            {onBack ? (
              <div>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<IconChevronLeftOutlineRegular size={15} />}
                  onClick={onBack}
                  disabled={busy !== null}
                  data-nkb-setup-back=""
                >返回</Button>
              </div>
            ) : null}
            <h2 className="nkb-setup__title">{mode === 'reconfigure' ? '重新配置知识库位置' : meta?.configured ? '初始化知识库' : '选择知识库位置'}</h2>
            <p className="nkb-setup__lead">
              知识库是保存在你电脑上的 Markdown 文件夹，遵循 11 大目录框架。请选择一个可写的绝对目录；插件不会扫描其他目录，也不会覆盖已有内容。确认前会先只读检查目录，只有确认后才会写入缺失目录。
            </p>
          </div>
          {onCancel ? (
            <Button variant="secondary" size="sm" onClick={onCancel} disabled={busy !== null} data-nkb-setup-cancel="">取消</Button>
          ) : null}
        </div>
        {rootErrorText ? <Banner tone="warn" role="alert" data-nkb-root-error="">{rootErrorText}</Banner> : null}
        <div className="nkb-setup__form">
          <Input
            className="nkb-setup__input"
            containerClassName="nkb-setup__inputwrap"
            value={rootInput}
            onChange={(e) => { setRootInput(e.target.value); invalidatePreview() }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (busy === null) void runPreview() } }}
            placeholder="例如 D:/我的知识库/超级AI助理"
            aria-label="知识库目录路径"
            data-nkb-root-input=""
            autoComplete="off"
            spellCheck={false}
            disabled={rootLocked || busy !== null}
          />
          <Button
            variant="secondary"
            onClick={() => void runPreview()}
            disabled={busy !== null || !(rootInput.trim() || meta?.root)}
            data-nkb-preview-btn=""
            aria-label="检查知识库目录"
            icon={<IconFolderOpenRegular size={15} />}
          >
            {busy === 'preview' ? '检查中…' : '检查目录'}
          </Button>
        </div>
        {rootLocked ? (
          <p className="nkb-setup__hint">当前目录由工作台或环境变量指定：<span className="nkb-mono">{meta.root}</span>，不能在面板中修改；仍可只读检查当前目录。</p>
        ) : null}
        {error ? <Banner tone="error" role="alert" data-nkb-setup-error="">{error}</Banner> : null}
        {saved ? <Banner tone="ok" role="status">{saved}</Banner> : null}
        {preview ? (
          <div className="nkb-preview" data-nkb-preview="">
            <p className="nkb-preview__summary" data-nkb-preview-summary="">
              <span className="nkb-mono">{preview.root}</span>{' '}
              {preview.rootExists ? '已存在，将只补充缺少的目录并保留已有文件。' : '尚不存在，确认后创建。'}
            </p>
            {preview.rootExists && preview.rootIsDir === false ? (
              <Banner tone="error" role="alert">该路径已存在同名文件而不是目录，无法作为知识库根。</Banner>
            ) : null}
            <div className="nkb-preview__counts">
              <span data-nkb-count-missing=""><Chip>将创建 {counts.missing}</Chip></span>
              <span data-nkb-count-existing=""><Chip tone="ok">已存在 · 保留 {counts.existing}</Chip></span>
              <span data-nkb-count-conflict=""><Chip tone={counts.conflict > 0 ? 'danger' : 'neutral'}>冲突 {counts.conflict}</Chip></span>
            </div>
            <div className="nkb-dir-list" role="list" aria-label="将检查的 11 个一级目录">
              {dirs.map((d: any) => {
                const status = d?.status === 'existing' || d?.status === 'conflict' ? d.status : 'missing'
                return (
                  <div key={d.name} role="listitem" className={`nkb-dir ${status === 'conflict' ? 'nkb-dir--conflict' : ''}`} data-nkb-dir={d.name} data-dir-status={status}>
                    <div className="nkb-dir__copy">
                      <div className="nkb-dir__name">{d.name}</div>
                      <div className="nkb-dir__desc">{d.desc}</div>
                    </div>
                    <Chip tone={status === 'conflict' ? 'danger' : status === 'existing' ? 'ok' : 'neutral'}>
                      {status === 'conflict' ? '同名文件冲突' : status === 'existing' ? '已存在 · 保留' : '将创建'}
                    </Chip>
                  </div>
                )
              })}
            </div>
            {counts.conflict > 0 ? (
              <Banner tone="warn" role="note" data-nkb-conflict-note="">
                有 {counts.conflict} 个路径被同名文件占用：确认后会跳过这些路径，绝不覆盖或删除已有文件；如需自动创建，请先手动移走同名文件。
              </Banner>
            ) : null}
            <span className="nkb-check" data-nkb-include-templates="">
              <Checkbox
                checked={includeTemplates}
                onChange={(next) => setIncludeTemplates(next)}
                label="同时创建指南中的二级目录模板（可选，默认跳过）"
                disabled={busy !== null}
              />
            </span>
            {includeTemplates ? (
              <p className="nkb-preview__hint" data-nkb-template-hint="">
                {templateCount > 0 ? `将额外补充 ${templateCount} 个二级目录，同样只创建缺失目录，不改动已有文件。` : '将为各一级目录补充指南中的二级目录（只创建缺失目录）。'}
              </p>
            ) : null}
            <div className="nkb-setup__confirm">
              <Button
                variant="primary"
                onClick={() => void confirm()}
                disabled={busy !== null}
                loading={busy === 'confirm'}
                data-nkb-confirm-btn=""
                icon={busy === 'confirm' ? undefined : <IconCheckOutlineRegular size={15} />}
              >
                {busy === 'confirm' ? '处理中…' : mode === 'reconfigure' ? (preview.rootExists ? '切换到此目录' : '切换并进入初始化') : preview.rootExists ? '确认并连接此目录' : '确认并初始化知识库'}
              </Button>
              <span className="nkb-setup__hint">只创建缺失目录，不改写任何已有文件。</span>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  )
}
