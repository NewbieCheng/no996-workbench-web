/** Knowledge editor / write-operation controller. All mutations go through the
 * existing authenticated API client; views stay controlled and never fetch. */
import { useCallback } from 'react'
import { errorCodeOf, isAbortError, describeWorkbenchError } from '../../../../../shared/workbench-ui/client/api'
import { knowledgeDefaultTab } from '../ui-mode-model'
import { editorStateFromDoc, isoFromMtime } from './model'
import { api, errorStatus } from './transport'
import type { Tab } from './sidebar-runtime'
import type { KnowledgeEditorActions, UseKnowledgeEditorOptions } from './knowledge-editor-types'

export function useKnowledgeEditor(options: UseKnowledgeEditorOptions): KnowledgeEditorActions {
  const {
    aliveRef,
    genRef,
    metaRef,
    editorRef,
    openDocSeqRef,
    savingRef,
    busyRef,
    queryRef,
    includeArchiveRef,
    searchSeqRef,
    newProjectRef,
    tabRef,
    revRef,
    userInteractedRef,
    expanding,
    uiMode,
    newDocDir,
    newDocName,
    newFolderParent,
    newFolderName,
    setTab,
    setMobileDetail,
    setError,
    setNotice,
    setSaveError,
    setEditorNotice,
    setEditor,
    setSelectedProjectId,
    setSettingsOpen,
    setSaving,
    setShowNewDoc,
    setNewDocName,
    setBusy,
    setShowNewFolder,
    setNewFolderName,
    setNewFolderParent,
    setNewProject,
    setShowNewProject,
    setDeliveryPick,
    setResults,
    setSearching,
    setSyncError,
    setExpanding,
    setReconfiguring,
    setShowSetup,
    setCategoryFilter,
    runSearchRef,
    reloadAll,
  } = options


  const openDoc = useCallback(async (rel: string) => {
    if (!rel) return
    const cur = editorRef.current
    if (cur && cur.rel === rel && !cur.loading) {
      setTab('library'); setMobileDetail(true); setError(null)
      return
    }
    if (cur && cur.dirty && cur.rel !== rel) {
      if (typeof window !== 'undefined' && !window.confirm('当前文档有未保存更改，切换到其他文档将丢失草稿。继续吗？')) return
    }
    const gen = genRef.current
    const seq = ++openDocSeqRef.current
    userInteractedRef.current = true
    setSelectedProjectId(null)
    setSettingsOpen(false)
    setTab('library')
    setMobileDetail(true)
    setError(null)
    setNotice(null)
    setSaveError(null)
    setEditorNotice(null)
    setEditor({ rel, content: '', saved: '', hash: '', editable: false, dirty: false, loading: true, binary: false, tooLarge: false, conflict: false, size: null, updatedAt: null })
    try {
      const doc = await api('/document/read', { method: 'POST', body: { rel } })
      if (!aliveRef.current || gen !== genRef.current || seq !== openDocSeqRef.current) return
      setEditor(editorStateFromDoc(doc, rel))
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current || seq !== openDocSeqRef.current) return
      if (isAbortError(e)) return
      setEditor(null)
      setError(describeWorkbenchError(e))
    }
  }, [])

  const reloadDoc = useCallback(async () => {
    const cur = editorRef.current
    if (!cur) return
    const gen = genRef.current
    const seq = ++openDocSeqRef.current
    setSaveError(null)
    setError(null)
    try {
      const doc = await api('/document/read', { method: 'POST', body: { rel: cur.rel } })
      if (!aliveRef.current || gen !== genRef.current || seq !== openDocSeqRef.current) return
      setEditor(editorStateFromDoc(doc, cur.rel))
      setEditorNotice('已重新载入磁盘版本。')
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current || seq !== openDocSeqRef.current) return
      if (isAbortError(e)) return
      if (errorStatus(e) === 404 || errorCodeOf(e) === 'DOCUMENT_NOT_FOUND') {
        setEditor(null)
        setError('文档已不存在（可能已被移动或删除）。')
      } else {
        setError(describeWorkbenchError(e))
      }
    }
  }, [])

  const handleOpFailure = useCallback((e: unknown) => {
    if (isAbortError(e)) return
    setError(describeWorkbenchError(e))
    if (errorStatus(e) === 423 || errorCodeOf(e) === 'LIBRARY_LOCKED') void reloadAll('lock')
  }, [reloadAll])

  const saveDoc = useCallback(async () => {
    const cur = editorRef.current
    if (!cur || !cur.dirty || savingRef.current) return
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) {
      setSaveError(`当前知识库为只读模式（${metaRef.current?.lockConflict ? '另一个实例正在写入此目录' : '按只读方式连接'}），无法保存。`)
      return
    }
    savingRef.current = true
    setSaving(true)
    setSaveError(null)
    setEditorNotice(null)
    const gen = genRef.current
    try {
      const res = await api('/document/save', { method: 'POST', body: { rel: cur.rel, content: cur.content, expectedHash: cur.hash } })
      if (!aliveRef.current || gen !== genRef.current) return
      const now = editorRef.current
      if (!now || now.rel !== cur.rel) return
      const stillSame = now.content === cur.content
      setEditor({
        ...now,
        saved: cur.content,
        hash: res?.hash ?? now.hash,
        dirty: !stillSame,
        conflict: false,
        size: typeof res?.size === 'number' ? res.size : now.size,
        updatedAt: isoFromMtime(res?.mtimeMs) ?? now.updatedAt,
      })
      setEditorNotice('已保存。目录、搜索、总控台与会话右栏将自动更新。')
      setNotice('已保存。目录、搜索与总控台已自动更新。')
      // The Host has already incremented revision synchronously; reload immediately
      // (using the returned revision as the freshness signal).
      const returnedRevision = typeof res?.revision === 'number' ? res.revision : null
      if (returnedRevision !== null) {
        revRef.current = Math.max(revRef.current, returnedRevision)
      }
      await reloadAll('write')
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current) return
      if (isAbortError(e)) return
      const code = errorCodeOf(e)
      const status = errorStatus(e)
      if (status === 409 || code === 'HASH_CONFLICT' || code === 'DOCUMENT_MISSING' || code === 'CONFLICT') {
        const now = editorRef.current
        if (now && now.rel === cur.rel) setEditor({ ...now, conflict: true })
        if (code === 'DOCUMENT_MISSING') {
          setSaveError('保存冲突（409）：文档已在外部被删除或移动。你的草稿仍保留在这里，请重新载入或另存为新文档。')
        } else {
          setSaveError('保存冲突（409）：文件已被外部修改，你的草稿仍保留在这里，未覆盖磁盘版本。请重新载入磁盘版本后手动合并。')
        }
      } else {
        setSaveError(describeWorkbenchError(e))
        if (status === 423 || code === 'LIBRARY_LOCKED') void reloadAll('lock')
      }
    } finally {
      savingRef.current = false
      if (aliveRef.current) setSaving(false)
    }
  }, [reloadAll])

  /* ------------------------------- operations ------------------------------ */

  const createDoc = useCallback(async () => {
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) { setError('当前知识库为只读模式，无法新建文档。'); return }
    const name = newDocName.trim()
    if (!name) { setError('请填写新文档文件名。'); return }
    if (busyRef.current) return
    setBusy(true); setError(null); setNotice(null)
    const gen = genRef.current
    try {
      const res = await api('/document/create', { method: 'POST', body: { dir: newDocDir, name } })
      if (!aliveRef.current || gen !== genRef.current) return
      setShowNewDoc(false)
      setNewDocName('')
      setNotice('已创建文档。')
      await reloadAll('create')
      if (res?.rel) await openDoc(res.rel)
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e)
    } finally {
      if (aliveRef.current) setBusy(false)
    }
  }, [newDocDir, newDocName, reloadAll, openDoc, handleOpFailure])

  /**
   * Controlled empty folder creation inside the bound library. The Host
   * validates the relative parent/name, refuses readonly/locked libraries and
   * never overwrites an existing path; the tree is refreshed right after.
   */
  const createFolder = useCallback(async () => {
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) { setError('当前知识库为只读模式，无法新建文件夹。'); return }
    const name = newFolderName.trim()
    if (!name) { setError('请填写新文件夹名称。'); return }
    if (busyRef.current) return
    setBusy(true); setError(null); setNotice(null)
    const gen = genRef.current
    try {
      const res = await api('/folder/create', { method: 'POST', body: { parent: newFolderParent, name } })
      if (!aliveRef.current || gen !== genRef.current) return
      setShowNewFolder(false)
      setNewFolderName('')
      setNotice(`已创建文件夹：${res?.rel || name}`)
      await reloadAll('folder-create')
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e)
    } finally {
      if (aliveRef.current) setBusy(false)
    }
  }, [newFolderParent, newFolderName, reloadAll, handleOpFailure])

  const openNewFolderDialog = useCallback(() => {
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) { setError('当前知识库为只读模式，无法新建文件夹。'); return }
    const cur = editorRef.current
    const currentDir = cur?.rel && cur.rel.includes('/') ? cur.rel.slice(0, cur.rel.lastIndexOf('/')) : ''
    setNewFolderParent(currentDir)
    setNewFolderName('')
    setError(null)
    setNotice(null)
    setShowNewFolder(true)
  }, [])

  const moveDoc = useCallback(async (rel: string, toDir: string, newName?: string): Promise<boolean> => {
    const cur = editorRef.current
    if (cur && cur.dirty) { setError('请先保存或放弃未保存更改，再移动文档。'); return false }
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) { setError('当前知识库为只读模式，无法移动文档。'); return false }
    const dir = toDir.trim()
    const name = (newName ?? '').trim()
    if (!dir) { setError('请选择目标目录。'); return false }
    const finalName = name || rel.split('/').pop() || ''
    if (!finalName) { setError('请填写新文件名。'); return false }
    const target = `${dir.replace(/\/+$/, '')}/${finalName}`
    if (target === rel) { setError('目标位置与当前位置相同。'); return false }
    setBusy(true); setError(null); setNotice(null)
    const gen = genRef.current
    try {
      const res = await api('/document/move', { method: 'POST', body: { rel, toDir: dir, newName: finalName } })
      if (!aliveRef.current || gen !== genRef.current) return false
      await reloadAll('move')
      if (res?.rel) await openDoc(res.rel)
      setNotice('已移动文档，ID 与引用保持不变。')
      return true
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e)
      return false
    } finally {
      if (aliveRef.current) setBusy(false)
    }
  }, [reloadAll, openDoc, handleOpFailure])

  const deleteDoc = useCallback(async (rel: string) => {
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) { setError('当前知识库为只读模式，无法删除文档。'); return }
    if (busyRef.current) return
    setBusy(true); setError(null); setNotice(null)
    const gen = genRef.current
    try {
      await api('/document/delete', { method: 'POST', body: { rel, confirm: true } })
      if (!aliveRef.current || gen !== genRef.current) return
      openDocSeqRef.current += 1
      setEditor(null)
      setSaveError(null)
      setEditorNotice(null)
      setMobileDetail(false)
      await reloadAll('delete')
      setNotice('文档已移入知识库回收站。')
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e)
    } finally {
      if (aliveRef.current) setBusy(false)
    }
  }, [reloadAll, handleOpFailure])

  const createProject = useCallback(async () => {
    const np = newProjectRef.current
    const name = np.name.trim()
    if (!name) { setError('请填写项目名称。'); return }
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) { setError('当前知识库为只读模式，无法创建项目。'); return }
    if (busyRef.current) return
    setBusy(true); setError(null); setNotice(null)
    const gen = genRef.current
    try {
      const res = await api('/project/create', { method: 'POST', body: { name, category: np.category.trim(), owner: np.owner.trim(), goal: np.goal.trim(), next: np.next.trim() } })
      if (!aliveRef.current || gen !== genRef.current) return
      setNewProject({ name: '', category: '', owner: '', goal: '', next: '' })
      setShowNewProject(false)
      await reloadAll('project-create')
      setTab('projects')
      setMobileDetail(false)
      setNotice(`已创建项目「${res?.project?.name ?? name}」，已生成 8 个标准子目录并更新 00 项目索引。`)
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e)
    } finally {
      if (aliveRef.current) setBusy(false)
    }
  }, [reloadAll, handleOpFailure])

  const setDelivery = useCallback(async (projectId: string, rel: string) => {
    if (!projectId || !rel) return
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) { setError('当前知识库为只读模式，无法设置最新交付。'); return }
    if (busyRef.current) return
    setBusy(true); setError(null); setNotice(null)
    const gen = genRef.current
    try {
      await api('/delivery/set', { method: 'POST', body: { projectId, rel } })
      if (!aliveRef.current || gen !== genRef.current) return
      setDeliveryPick((prev) => { const next = { ...prev }; delete next[projectId]; return next })
      await reloadAll('delivery-set')
      setNotice('已设为最新交付，总控台与项目索引同步更新。')
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e)
    } finally {
      if (aliveRef.current) setBusy(false)
    }
  }, [reloadAll, handleOpFailure])

  const runSearch = useCallback(async (includeOverride?: boolean, queryOverride?: string) => {
    const q = (queryOverride ?? queryRef.current).trim()
    const include = includeOverride ?? includeArchiveRef.current
    if (!q) { setResults(null); return }
    const gen = genRef.current
    const seq = ++searchSeqRef.current
    setSearching(true); setError(null)
    try {
      const res = await api('/search', { method: 'POST', body: { query: q, limit: 30, includeArchive: include } })
      if (!aliveRef.current || gen !== genRef.current || seq !== searchSeqRef.current) return
      setResults(Array.isArray(res?.results) ? res.results : [])
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current || seq !== searchSeqRef.current) return
      if (!isAbortError(e)) handleOpFailure(e)
    } finally {
      if (aliveRef.current && seq === searchSeqRef.current) setSearching(false)
    }
  }, [handleOpFailure])
  runSearchRef.current = async () => { await runSearch() }

  const syncNow = useCallback(async () => {
    if (busyRef.current) return
    setBusy(true); setError(null); setNotice(null); setSyncError(null)
    const gen = genRef.current
    try {
      const res = await api('/sync', { method: 'POST', body: {}, timeoutMs: 30000 })
      if (!aliveRef.current || gen !== genRef.current) return
      await reloadAll('sync')
      const rev = res?.revision ?? metaRef.current?.revision
      setNotice(`已重新检查知识库${typeof rev === 'number' ? `（当前修订 r${rev}）` : ''}。`)
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) {
        const msg = describeWorkbenchError(e)
        setError(msg)
        setSyncError(msg)
        if (errorStatus(e) === 423 || errorCodeOf(e) === 'LIBRARY_LOCKED') void reloadAll('lock')
      }
    } finally {
      if (aliveRef.current) setBusy(false)
    }
  }, [reloadAll])

  const expandSubdirs = useCallback(async () => {
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) { setError('当前知识库为只读模式，无法补充目录模板。'); return }
    if (expanding) return
    if (typeof window !== 'undefined' && !window.confirm('将为 11 个一级目录补充指南中的二级目录模板。只创建缺少的目录，不会改动已有文件。继续吗？')) return
    setExpanding(true); setError(null); setNotice(null)
    const gen = genRef.current
    try {
      const res = await api('/bootstrap/confirm', { method: 'POST', body: { includeTemplates: true }, timeoutMs: 30000 })
      if (!aliveRef.current || gen !== genRef.current) return
      await reloadAll('expand-templates')
      const created = Array.isArray(res?.created) ? res.created.length : 0
      setNotice(`已补充二级目录模板（新建 ${created} 个路径）。`)
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e)
    } finally {
      if (aliveRef.current) setExpanding(false)
    }
  }, [expanding, reloadAll, handleOpFailure])

  const handleSetupDone = useCallback(async (result: any) => {
    const created = Array.isArray(result?.created) ? result.created.length : 0
    const conflicts = Array.isArray(result?.conflicts) ? result.conflicts.length : 0
    setReconfiguring(false)
    setSettingsOpen(false)
    setShowSetup(false)
    setSelectedProjectId(null)
    setTab(knowledgeDefaultTab(uiMode))
    setCategoryFilter('all')
    await reloadAll('bootstrap')
    if (result && result.created === undefined) {
      setNotice('已切换知识库位置。')
    } else {
      setNotice(`初始化完成：新建 ${created} 个路径${conflicts ? `，跳过 ${conflicts} 个冲突路径` : ''}。`)
    }
  }, [reloadAll, uiMode])

  const switchTab = useCallback((next: Tab): boolean => {
    setSettingsOpen(false)
    if (next === tabRef.current) return true
    if (next !== 'library' && editorRef.current?.dirty) {
      if (typeof window !== 'undefined' && !window.confirm('当前文档有未保存更改。切换页签后草稿仍保留在编辑区，但不会自动保存。继续吗？')) return false
    }
    userInteractedRef.current = true
    setSelectedProjectId(null)
    if (next === 'library') setMobileDetail(false)
    setTab(next)
    setError(null)
    return true
  }, [])

  return { openDoc, reloadDoc, handleOpFailure, saveDoc, createDoc, createFolder, openNewFolderDialog, moveDoc, deleteDoc, createProject, setDelivery, runSearch, syncNow, expandSubdirs, handleSetupDone, switchTab }
}
