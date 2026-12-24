import { useCallback, useMemo } from 'react'
import { MarkdownDelegateProvider, MarkdownText } from '@deepseek-ai/dsh-client-ui-primitives'
import { EmptyState } from '../../../../../shared/workbench-ui/client/ui'
import { resolveLocalDocumentRel, resolveLocalImageUrl, resolveMentionRel } from './markdown-links'

const MARKDOWN_LABELS = {
  code: { copyLabel: '复制', copiedLabel: '已复制' },
  footnotes: '脚注',
}

const LIGHTBOX_LABELS = {
  dialog: '图片预览',
  close: '关闭',
  open: '查看大图',
  loading: '正在载入图片…',
  failed: '图片载入失败',
}

const NOOP_FILE_DRAG: any = {
  prepare: async () => ({ start: () => false, release: () => {} }),
  reportFailure: () => {},
}

function libraryRawUrl(rel: string): string {
  if (typeof window === 'undefined' || !window.location) return ''
  return new URL('/api/workbench-knowledge/raw?rel=' + encodeURIComponent(rel), window.location.origin).href
}

export function MarkdownReader({ rel, content, knownFiles, onOpenFile, emptyHint, className = '' }: {
  rel: string
  content: string
  knownFiles?: ReadonlySet<string> | null
  onOpenFile: (rel: string) => void
  emptyHint?: string
  className?: string
}) {
  const openFile = useCallback((path: string) => {
    const target = resolveLocalDocumentRel(rel, path)
    if (target) onOpenFile(target)
  }, [rel, onOpenFile])
  const openExternalLink = useCallback((href: string) => {
    if (typeof window === 'undefined') return
    try { window.open(href, '_blank', 'noopener,noreferrer') } catch { /* ignore */ }
  }, [])
  const pathImages = useMemo(() => ({
    resolve: (value: string) => resolveLocalImageUrl(rel, value, libraryRawUrl),
  }), [rel])
  const fileImages = useMemo(() => ({
    fileDrag: NOOP_FILE_DRAG,
    resolve: (path: string) => resolveLocalImageUrl(rel, path, libraryRawUrl),
    labels: LIGHTBOX_LABELS,
  }), [rel])
  const fileMentions = useMemo(() => ({
    resolve: (value: string) => {
      const target = resolveMentionRel(rel, value, knownFiles)
      if (!target) return undefined
      return { open: () => onOpenFile(target), label: value, title: target }
    },
  }), [rel, knownFiles, onOpenFile])

  if (!content.trim()) {
    return (
      <div className={`nkb-reader ${className}`.trim()} data-nkb-reader={rel}>
        <EmptyState compact title="空白文档" hint={emptyHint ?? '该文档暂无内容。'} />
      </div>
    )
  }
  return (
    <div className={`nkb-reader ${className}`.trim()} data-nkb-reader={rel}>
      <div className="nkb-reader__body">
        <MarkdownDelegateProvider openFile={openFile} fileImages={fileImages as any} openExternalLink={openExternalLink}>
          <MarkdownText
            text={content}
            labels={MARKDOWN_LABELS}
            pathImages={pathImages}
            fileMentions={fileMentions}
            omitHtml={false}
            variant="body"
          />
        </MarkdownDelegateProvider>
      </div>
    </div>
  )
}
