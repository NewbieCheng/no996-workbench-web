import { useEffect, useRef, useState } from 'react'
import { IconRefreshOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import { Banner, Button, EmptyState, IconButton, SkeletonRows } from '../../../../../shared/workbench-ui/client/ui'
import { describeWorkbenchError, isAbortError } from '../../../../../shared/workbench-ui/client/api'
import { sidebarRuntime } from './sidebar-runtime'
import { api } from './transport'
import { READER_CONTENT_KEY, READER_KIND } from './constants'
import { MarkdownReader } from './reader'

export function ReaderTab(props: any) {
  const useTabInfo = typeof props?.useTabInfo === 'function' ? props.useTabInfo : () => null
  const info = useTabInfo()
  const params = info?.tab?.navigation?.params
  const paramsRel = params && typeof params.rel === 'string' ? params.rel : ''
  const navigationRevision = typeof info?.tab?.navigation?.revision === 'number' ? info.tab.navigation.revision : 0
  const [rel, setRel] = useState(paramsRel)
  const [doc, setDoc] = useState<any | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState(0)
  const seqRef = useRef(0)

  useEffect(() => {
    if (paramsRel) setRel(paramsRel)
  }, [paramsRel, navigationRevision])

  useEffect(() => {
    if (!rel) {
      setDoc(null)
      setLoading(false)
      setError(null)
      return
    }
    let cancelled = false
    const seq = ++seqRef.current
    const ctrl = new AbortController()
    setLoading(true)
    setError(null)
    api('/document/read', { method: 'POST', body: { rel }, signal: ctrl.signal, timeoutMs: 15000 })
      .then((res) => {
        if (cancelled || seq !== seqRef.current) return
        setDoc(res)
        setLoading(false)
      })
      .catch((e) => {
        if (cancelled || seq !== seqRef.current) return
        if (isAbortError(e)) return
        setError(describeWorkbenchError(e))
        setLoading(false)
      })
    return () => {
      cancelled = true
      try { ctrl.abort() } catch { /* ignore */ }
    }
  }, [rel, reloadTick])

  const currentRel = typeof doc?.rel === 'string' ? doc.rel : rel
  // A relative Markdown link opens through the same native right-sidebar key,
  // so the tab params (and its title chip) follow the document being read.
  const openRelated = (next: string) => {
    const service = sidebarRuntime.service
    try {
      if (service && typeof service.openContent === 'function' && service.mounted?.getSnapshot?.()) {
        service.openContent(READER_KIND, { rel: next }, { key: READER_CONTENT_KEY })
        return
      }
    } catch { /* fall back to local navigation below */ }
    setRel(next)
  }
  return (
    <div className="nkb-reader-root wb-ui" data-nkb-sidebar-reader={rel}>
      <header className="nkb-reader-root__head">
        <span className="nkb-reader-root__path" title={currentRel || rel}>{currentRel || '知识库'}</span>
        <IconButton
          label="重新载入"
          icon={<IconRefreshOutlineRegular size={15} />}
          size="sm"
          onClick={() => setReloadTick((t) => t + 1)}
          disabled={loading || !rel}
          data-nkb-reader-refresh=""
        />
      </header>
      <div className="nkb-reader-root__body">
        {!rel ? (
          <EmptyState compact title="未指定文档" hint="从知识库面板选择文档后使用分屏阅读。" />
        ) : loading ? (
          <SkeletonRows rows={5} label="正在载入文档…" />
        ) : error ? (
          <Banner
            tone="error"
            role="alert"
            data-nkb-reader-error=""
            action={<Button variant="secondary" size="sm" onClick={() => setReloadTick((t) => t + 1)}>重试</Button>}
          >{error}</Banner>
        ) : doc?.binary ? (
          <EmptyState compact title="二进制或非文本文件" hint="该文件无法在侧栏预览，请用本地应用打开原文件。" />
        ) : doc?.tooLarge ? (
          <EmptyState compact title="文档超过 1 MiB" hint="为避免卡顿暂不在侧栏展示，可直接用本地编辑器打开。" />
        ) : doc ? (
          <MarkdownReader
            rel={typeof doc.rel === 'string' ? doc.rel : rel}
            content={typeof doc.content === 'string' ? doc.content : ''}
            onOpenFile={openRelated}
            emptyHint="该文档暂无内容。"
          />
        ) : null}
      </div>
    </div>
  )
}

export function ReaderTabTitle(props: any) {
  const useTabInfo = typeof props?.useTabInfo === 'function' ? props.useTabInfo : () => null
  const info = useTabInfo()
  const params = info?.tab?.navigation?.params
  const rel = params && typeof params.rel === 'string' ? params.rel : ''
  const name = rel ? rel.split('/').pop() : '知识库'
  return <span className="nkb-reader-title" data-nkb-reader-title={rel}>{name || '知识库'}</span>
}
