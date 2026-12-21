import { useEffect, useRef, useState } from 'react'
import { Archive, Brain, ChevronDown } from 'lucide-react'
import { RestoredTopbarButton } from './controls.tsx'

export interface StudioKnowledgeReceiptView {
  readonly rel: string
  readonly hash: string
  readonly revision: number
  readonly libraryId: string
}

export interface StudioMemoryReceiptView {
  readonly proposalId: string
  readonly status: string
}

export interface StudioAssetMenuProps {
  readonly knowledgeDoc: StudioKnowledgeReceiptView | null
  readonly knowledgeMessage?: string
  readonly onArchiveCreate: () => void
  readonly onArchiveUpdate?: () => void
  readonly memory?: {
    readonly receipt: StudioMemoryReceiptView | null
    readonly onOpen: () => void
  }
}

/**
 * Compact topbar secondary menu consolidating "知识库归档" and optional
 * "MyBrain 记忆提案" so they no longer occupy two giant permanent cards above
 * or below studio forms.
 */
export function StudioAssetMenu({
  knowledgeDoc,
  knowledgeMessage,
  onArchiveCreate,
  onArchiveUpdate,
  memory,
}: StudioAssetMenuProps) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return undefined
    const onDown = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const hasBadge = Boolean(knowledgeDoc || memory?.receipt)

  return (
    <div ref={wrapRef} style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }} data-knowledge-actions="">
      <RestoredTopbarButton
        className="no996-restored__topbarBtn"
        aria-haspopup="menu"
        aria-expanded={open}
        data-studio-asset-menu-trigger=""
        onClick={() => setOpen((v) => !v)}
        title={memory ? '知识库归档与 MyBrain 记忆提案' : '知识库归档'}
      >
        <Archive size={13} strokeWidth={1.9} aria-hidden="true" />
        <span>{memory ? '归档与记忆' : '知识库归档'}</span>
        {hasBadge ? (
          <span
            aria-hidden="true"
            style={{ width: 6, height: 6, borderRadius: 999, background: '#16a34a', display: 'inline-block' }}
          />
        ) : null}
        <ChevronDown
          size={12}
          strokeWidth={2}
          aria-hidden="true"
          style={{ opacity: 0.7, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 140ms ease' }}
        />
      </RestoredTopbarButton>

      {open ? (
        <div
          role="menu"
          aria-label={memory ? '归档与记忆菜单' : '知识库归档菜单'}
          data-studio-asset-menu=""
          style={{
            position: 'absolute',
            right: 0,
            top: 'calc(100% + 6px)',
            zIndex: 80,
            width: 310,
            maxWidth: 'calc(100vw - 24px)',
            padding: 12,
            borderRadius: 14,
            border: '1px solid var(--dsw-alias-border-l1, #e5e7eb)',
            background: 'var(--dsw-alias-bg-overlay, #ffffff)',
            color: 'var(--dsw-alias-label-primary, #1f2329)',
            boxShadow: '0 16px 40px -12px rgba(15, 23, 42, 0.22)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600 }}>
              <Archive size={13} aria-hidden="true" />
              <span>知识库归档</span>
            </div>
            <p style={{ margin: 0, fontSize: 11.5, lineHeight: 1.5, color: 'var(--dsw-alias-label-tertiary, #81858c)' }}>
              仅在你确认后写入当前空间知识库；不调用模型，不写入 MyBrain 正式记忆。
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {knowledgeDoc && onArchiveUpdate ? (
                <>
                  <button
                    type="button"
                    role="menuitem"
                    className="no996-restored__topbarBtn no996-restored__topbarBtn--primary"
                    style={{ width: '100%', justifyContent: 'center' }}
                    data-knowledge-action="update"
                    onClick={() => { setOpen(false); onArchiveUpdate() }}
                  >
                    更新知识库原件
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="no996-restored__topbarBtn"
                    style={{ width: '100%', justifyContent: 'center' }}
                    data-knowledge-action="create-new"
                    onClick={() => { setOpen(false); onArchiveCreate() }}
                  >
                    另存为新文档
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  role="menuitem"
                  className="no996-restored__topbarBtn"
                  style={{ width: '100%', justifyContent: 'center' }}
                  data-knowledge-action="create"
                  onClick={() => { setOpen(false); onArchiveCreate() }}
                >
                  保存到知识库
                </button>
              )}
            </div>
            {knowledgeDoc ? (
              <div
                aria-label="知识库回执"
                data-knowledge-receipt="verified"
                style={{
                  padding: '6px 9px',
                  borderRadius: 9,
                  border: '1px solid var(--dsw-alias-border-l1, #e5e7eb)',
                  background: 'var(--dsw-alias-bg-layer-2, #f8fafc)',
                  fontSize: 11.5,
                  lineHeight: 1.5,
                }}
              >
                <div style={{ fontWeight: 600 }}>已验证原件 · 修订 {knowledgeDoc.revision}</div>
                <div data-knowledge-rel style={{ wordBreak: 'break-all', color: 'var(--dsw-alias-label-secondary, #52525b)' }}>
                  {knowledgeDoc.rel}
                </div>
                <div data-knowledge-hash title={knowledgeDoc.hash} style={{ color: 'var(--dsw-alias-label-tertiary, #81858c)' }}>
                  哈希 {knowledgeDoc.hash.slice(0, 12)}… · {knowledgeDoc.libraryId}
                </div>
              </div>
            ) : null}
            {knowledgeMessage ? (
              <div role="status" data-knowledge-message="ok" style={{ fontSize: 11.5, color: '#15803d' }}>
                {knowledgeMessage}
              </div>
            ) : null}
          </div>

          {memory ? (
            <>
              <div style={{ height: 1, background: 'var(--dsw-alias-border-l1, #e5e7eb)' }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }} data-memory-proposal-section="">
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600 }}>
                  <Brain size={13} aria-hidden="true" />
                  <span>MyBrain 记忆提案</span>
                </div>
                <p style={{ margin: 0, fontSize: 11.5, lineHeight: 1.5, color: 'var(--dsw-alias-label-tertiary, #81858c)' }}>
                  仅创建待本人确认的提案；不会自动审核、写入正式记忆或注入。
                </p>
                <button
                  type="button"
                  role="menuitem"
                  className="no996-restored__topbarBtn"
                  style={{ width: '100%', justifyContent: 'center' }}
                  data-memory-open=""
                  onClick={() => { setOpen(false); memory.onOpen() }}
                >
                  生成记忆提案
                </button>
                {memory.receipt ? (
                  <div
                    data-memory-proposal-receipt={memory.receipt.status}
                    style={{
                      padding: '6px 9px',
                      borderRadius: 9,
                      border: '1px solid var(--dsw-alias-border-l1, #e5e7eb)',
                      background: 'var(--dsw-alias-bg-layer-2, #f8fafc)',
                      fontSize: 11.5,
                      lineHeight: 1.5,
                    }}
                  >
                    <div style={{ fontWeight: 600 }}>
                      {memory.receipt.status === 'pending' ? '待本人确认，尚未写入正式记忆' : `状态：${memory.receipt.status}`}
                    </div>
                    <div data-memory-proposal-id style={{ wordBreak: 'break-all', color: 'var(--dsw-alias-label-tertiary, #81858c)' }}>
                      ID：{memory.receipt.proposalId}
                    </div>
                  </div>
                ) : null}
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
