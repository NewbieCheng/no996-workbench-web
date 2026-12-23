/**
 * 轮次末尾的本轮检索来源：仅显示真实命中的条目，无命中不渲染。
 * 读取失败时保持安静，不打断原生对话布局。
 */
import { useEffect, useId, useRef, useState } from 'react'
import {
  IconChevronDownOutlineRegular,
  IconChevronRightOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import {
  Chip,
  Pressable,
} from '../../../../../shared/workbench-ui/client/ui'
import { isAbortError } from '../../../../../shared/workbench-ui/client/api'
import { api } from './panel-api'
import {
  normalizeSourceItems,
  type SourceItem,
} from './panel-model'
import { KnowledgeBookGlyph } from './panel-parts'

export function KnowledgeSourcesTail({
  sessionId,
  turn,
}: {
  sessionId?: string
  turn?: { turn?: number }
}): JSX.Element | null {
  const sid = typeof sessionId === 'string' ? sessionId : ''
  const rawTurn = turn?.turn
  const turnNo = typeof rawTurn === 'number' && Number.isFinite(rawTurn) ? Math.trunc(rawTurn) : null
  const queryKey = sid && turnNo !== null ? `${sid}:${turnNo}` : ''
  const listId = useId()

  const [items, setItems] = useState<SourceItem[]>([])
  const [defaultLibraryName, setDefaultLibraryName] = useState('')
  const [loadedKey, setLoadedKey] = useState('')
  const [expanded, setExpanded] = useState(false)

  const aliveRef = useRef(true)
  const seqRef = useRef(0)

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      seqRef.current += 1
    }
  }, [])

  useEffect(() => {
    const seq = ++seqRef.current
    setItems([])
    setDefaultLibraryName('')
    setLoadedKey('')
    setExpanded(false)
    if (!queryKey || !sid || turnNo === null) return undefined
    const ctrl = new AbortController()
    api('/session/sources', {
      method: 'POST',
      body: { sessionId: sid, turn: turnNo },
      timeoutMs: 12000,
      signal: ctrl.signal,
    })
      .then((raw: any) => {
        if (!aliveRef.current || seq !== seqRef.current) return
        setItems(normalizeSourceItems(raw?.items))
        setDefaultLibraryName(typeof raw?.libraryName === 'string' ? raw.libraryName.trim() : '')
        setLoadedKey(queryKey)
      })
      .catch((err) => {
        if (!aliveRef.current || seq !== seqRef.current || isAbortError(err)) return
        // 来源是辅助信息：读取失败时保持安静，不打断原生对话布局。
        setItems([])
        setLoadedKey(queryKey)
      })
    return () => {
      try { ctrl.abort() } catch { /* ignore */ }
    }
  }, [queryKey, sid, turnNo])

  if (!queryKey || loadedKey !== queryKey || items.length === 0) return null
  const count = items.length

  return (
    <section
      className="nkb-src-root wb-ui"
      data-nkb-sources=""
      data-nkb-sources-count={count}
      data-nkb-sources-key={queryKey}
      aria-label="本轮检索到的知识来源"
    >
      <Pressable
        className={`nkb-src-toggle ${expanded ? 'is-open' : ''}`.trim()}
        aria-expanded={expanded}
        aria-controls={listId}
        onClick={() => setExpanded((value) => !value)}
        data-nkb-sources-toggle=""
      >
        <span className="nkb-src-toggle-icon" aria-hidden="true"><KnowledgeBookGlyph size={15} /></span>
        <span className="nkb-src-toggle-label">本轮检索到的知识来源 · {count}</span>
        <span className="nkb-src-toggle-chevron" aria-hidden="true">
          {expanded ? <IconChevronDownOutlineRegular size={14} /> : <IconChevronRightOutlineRegular size={14} />}
        </span>
      </Pressable>

      {expanded ? (
        <div className="nkb-src-panel" id={listId} data-nkb-sources-panel="">
          <ol className="nkb-src-list">
            {items.map((item, index) => {
              const libName = item.libraryName || defaultLibraryName
              const key = `${item.id ?? item.rel ?? 'hit'}-${index}`
              return (
                <li
                  key={key}
                  className="nkb-src-item"
                  data-nkb-source-item={item.id ?? item.rel ?? String(index)}
                  data-nkb-source-library={libName}
                >
                  <div className="nkb-src-item-head">
                    <span className="nkb-src-item-index" aria-hidden="true">{index + 1}</span>
                    <span className="nkb-src-item-title" title={item.rel ?? item.title}>{item.title}</span>
                    {libName ? (
                      <Chip className="nkb-src-item-lib" title={`所在知识库：${libName}`}>{libName}</Chip>
                    ) : null}
                  </div>
                  {item.excerpt ? <p className="nkb-src-item-excerpt">{item.excerpt}</p> : null}
                </li>
              )
            })}
          </ol>
          <p className="nkb-src-note">检索命中表示已检索到相关资料，不代表每条都被引用。</p>
        </div>
      ) : null}
    </section>
  )
}
