import { useEffect, useId, useRef, useState } from 'react'
import type { ChangeEvent as ReactChangeEvent, KeyboardEvent as ReactKeyboardEvent } from 'react'
import {
  ArrowUpRight,
  AtSign,
  BookOpen,
  Brain,
  ChevronDown,
  CloudOff,
  Cpu,
  Eraser,
  FolderKanban,
  Info,
  Lightbulb,
  LockKeyhole,
  MessageCircle,
  PenLine,
  Send,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import {
  CHAT_EXAMPLE_PROMPTS,
  CHAT_MODEL_COPY,
  CHAT_REFERENCES,
  CHAT_ROLES,
  CHAT_SPACE_STATE_TEXT,
  applyExamplePrompt,
  insertMention,
  previewChatSend,
  type ChatPanel,
  type ChatStatusKind,
} from './logic.ts'
import './ui03.css'

interface ChatStatus {
  readonly kind: ChatStatusKind
  readonly text: string
}

/**
 * UI-03 · 新对话（空会话起草工作区）。
 *
 * 页面只消费外壳注入的 props：输入直接读写共享草稿 draft / setDraft，右侧助手与这里
 * 看到同一份内容。页面不创建会话、不请求网络、不写存储，所有动作都只是草稿编辑或
 * 行为预览；标题由外壳提供，这里不重复渲染主 h1。
 */
export function ChatPage({ scope, appearance, draft, setDraft, notify }: SuperPageProps) {
  const [panel, setPanel] = useState<ChatPanel | null>(null)
  const [status, setStatus] = useState<ChatStatus | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const caretRef = useRef<number | null>(null)
  const selectionRef = useRef<{ start: number; end: number } | null>(null)
  const focusedRef = useRef(false)
  const modelButtonRef = useRef<HTMLButtonElement>(null)
  const memoryButtonRef = useRef<HTMLButtonElement>(null)
  const knowledgeButtonRef = useRef<HTMLButtonElement>(null)
  const baseId = useId()
  const draftId = `${baseId}-draft`
  const panelId = `${baseId}-panel`
  const statusId = `${baseId}-status`
  const hintId = `${baseId}-hint`

  const hasDraft = draft.length > 0
  const spaceReady = scope.spaceState === 'ready'

  useEffect(() => {
    const caret = caretRef.current
    const node = textareaRef.current
    if (caret === null || !node) return
    caretRef.current = null
    node.focus({ preventScroll: true })
    try {
      node.setSelectionRange(caret, caret)
    } catch {
      /* 个别环境不支持设置选区，忽略即可。 */
    }
  }, [draft])

  function report(kind: ChatStatusKind, text: string) {
    setStatus({ kind, text })
    notify(text)
  }

  function handleDraftChange(event: ReactChangeEvent<HTMLTextAreaElement>) {
    setDraft(event.target.value)
    if (status) setStatus(null)
  }

  function rememberSelection(node: HTMLTextAreaElement) {
    selectionRef.current = { start: node.selectionStart, end: node.selectionEnd }
  }

  function insertRole(label: string) {
    const node = textareaRef.current
    // 文本框仍有焦点时用实时选区；已失焦时沿用上次记住的光标；从未聚焦则追加到末尾。
    const remembered = node && focusedRef.current
      ? { start: node.selectionStart, end: node.selectionEnd }
      : selectionRef.current
    const start = remembered ? remembered.start : draft.length
    const end = remembered ? remembered.end : draft.length
    const result = insertMention(draft, label, start, end)
    if (result.value === draft) return
    caretRef.current = result.caret
    selectionRef.current = { start: result.caret, end: result.caret }
    setDraft(result.value)
    report('draft-edit', `已把 @${label} 插入共享草稿（未发送、未创建会话）；右侧助手与这里共用同一份草稿。`)
  }

  function insertExample(prompt: string) {
    const result = applyExamplePrompt(draft, prompt)
    if (!result.changed) {
      selectionRef.current = { start: result.caret, end: result.caret }
      const node = textareaRef.current
      if (node) {
        node.focus({ preventScroll: true })
        try {
          node.setSelectionRange(result.caret, result.caret)
        } catch {
          /* 忽略选区失败。 */
        }
      }
      report('draft-edit', '这条示例提示已经在草稿里了（未发送）。')
      return
    }
    caretRef.current = result.caret
    selectionRef.current = { start: result.caret, end: result.caret }
    setDraft(result.value)
    report('draft-edit', '已把示例提示写入共享草稿（未发送）；可以继续修改这段文字。')
  }

  function clearDraft() {
    if (!hasDraft) return
    caretRef.current = 0
    selectionRef.current = { start: 0, end: 0 }
    setDraft('')
    report('draft-edit', '已清空共享草稿（仅本页内存，不影响任何真实数据）。')
  }

  function attemptSend() {
    const result = previewChatSend(draft, scope.spaceState)
    report(result.kind, result.message)
  }

  function togglePanel(next: ChatPanel) {
    setPanel((current) => (current === next ? null : next))
  }

  function closePanel(restoreFocus: boolean) {
    if (!panel) return
    const closing = panel
    setPanel(null)
    if (!restoreFocus) return
    const target = closing === 'model'
      ? modelButtonRef.current
      : closing === 'memory'
        ? memoryButtonRef.current
        : knowledgeButtonRef.current
    target?.focus()
  }

  function handleRootKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'Escape' || !panel) return
    event.stopPropagation()
    closePanel(true)
  }

  function handleTextareaKeyDown(event: ReactKeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
    if (!(event.ctrlKey || event.metaKey)) return
    event.preventDefault()
    attemptSend()
  }

  const reference = panel === 'memory' || panel === 'knowledge' ? CHAT_REFERENCES[panel] : null

  return (
    <div
      className="swb-chat"
      data-ui03-chat="true"
      data-ui03-space-state={scope.spaceState}
      data-ui03-glow={appearance.glow ? 'on' : 'off'}
      data-ui03-dark={appearance.dark ? 'true' : 'false'}
      onKeyDown={handleRootKeyDown}
    >
      <div className="swb-chat-inner">
        <header className="swb-chat-hero">
          <span className="swb-chat-emblem" aria-hidden="true">
            <Sparkles size={25} strokeWidth={1.7} />
          </span>
          <h2 className="swb-chat-title">今天想交办什么？</h2>
          <p className="swb-chat-lede">从一条需求开始，或点名一个岗位一起做。先写进草稿，确认后再交给执行服务。</p>
          <div className="swb-chat-context">
            <span>
              <FolderKanban size={13} aria-hidden="true" />
              {scope.workspaceLabel ?? '尚未选择工作区'}
            </span>
            <span className="swb-chat-context-sep" aria-hidden="true">·</span>
            <span>
              <MessageCircle size={13} aria-hidden="true" />
              {scope.sessionRef ? '已绑定会话' : '空会话起草 · 尚未创建会话'}
            </span>
            <span className="swb-chat-context-sep" aria-hidden="true">·</span>
            <span>
              <Sparkles size={13} aria-hidden="true" />
              {scope.spaceLabel}
            </span>
          </div>
        </header>

        {!spaceReady && (
          <div className="swb-chat-space-alert" role="note" data-ui03-space-alert="true">
            <CloudOff size={15} aria-hidden="true" />
            <span>当前空间{CHAT_SPACE_STATE_TEXT[scope.spaceState]}（示例）：仅能编辑共享草稿，不能发送或创建会话。</span>
          </div>
        )}

        <section className="swb-chat-composer" aria-label="新对话草稿">
          <div className="swb-chat-composer-top">
            <label className="swb-chat-composer-label" htmlFor={draftId}>
              <PenLine size={14} aria-hidden="true" /> 共享草稿
              <span className="swb-chat-draft-state" data-empty={hasDraft ? 'false' : 'true'}>
                {hasDraft ? '未发送' : '空'}
              </span>
            </label>
            <div className="swb-chat-composer-meta">
              <span data-ui03-draft-count={draft.length}>{draft.length} 字符</span>
              {hasDraft && (
                <button
                  type="button"
                  className="swb-chat-text-button"
                  data-ui03-clear="true"
                  onClick={clearDraft}
                  title="清空当前共享草稿（仅本页内存）"
                >
                  <Eraser size={13} aria-hidden="true" /> 清空
                </button>
              )}
            </div>
          </div>

          <textarea
            id={draftId}
            ref={textareaRef}
            className="swb-chat-textarea"
            value={draft}
            onChange={handleDraftChange}
            onKeyDown={handleTextareaKeyDown}
            onSelect={(event) => rememberSelection(event.currentTarget)}
            onFocus={(event) => {
              focusedRef.current = true
              rememberSelection(event.currentTarget)
            }}
            onBlur={() => {
              focusedRef.current = false
            }}
            placeholder="交给总指挥，或 @ 指定岗位…"
            rows={4}
            aria-label="新对话草稿，与右侧助手共享"
            aria-describedby={`${hintId} ${statusId}`}
            spellCheck={false}
          />

          <div className="swb-chat-toolbar" role="group" aria-label="草稿工具">
            <div className="swb-chat-toolbar-main">
              <button
                ref={modelButtonRef}
                type="button"
                className="swb-chat-tool"
                data-ui03-tool="model"
                aria-expanded={panel === 'model'}
                aria-controls={panel === 'model' ? panelId : undefined}
                onClick={() => togglePanel('model')}
                title="模型选择（预览占位）"
              >
                <Cpu size={15} aria-hidden="true" />
                <span>{CHAT_MODEL_COPY.buttonLabel}</span>
                <ChevronDown size={14} aria-hidden="true" className="swb-chat-tool-chevron" />
              </button>
              <button
                ref={memoryButtonRef}
                type="button"
                className="swb-chat-tool"
                data-ui03-tool="memory"
                aria-expanded={panel === 'memory'}
                aria-controls={panel === 'memory' ? panelId : undefined}
                onClick={() => togglePanel('memory')}
                title="打开记忆引用说明（当前未引用）"
              >
                <Brain size={15} aria-hidden="true" />
                <span>记忆</span>
              </button>
              <button
                ref={knowledgeButtonRef}
                type="button"
                className="swb-chat-tool"
                data-ui03-tool="knowledge"
                aria-expanded={panel === 'knowledge'}
                aria-controls={panel === 'knowledge' ? panelId : undefined}
                onClick={() => togglePanel('knowledge')}
                title="打开知识库引用说明（当前未附带文档）"
              >
                <BookOpen size={15} aria-hidden="true" />
                <span>知识库</span>
              </button>
            </div>
            <div className="swb-chat-toolbar-end">
              <span className="swb-chat-offline" title="当前预览尚未连接执行服务">
                <CloudOff size={13} aria-hidden="true" /> 未连接 SDK
              </span>
              <button
                type="button"
                className="swb-chat-send"
                data-ui03-send="true"
                onClick={attemptSend}
                aria-label="发送（行为预览，尚未连接 SDK）"
                title="行为预览：尚未接 SDK，不会真的发送；草稿会保留"
              >
                <Send size={15} aria-hidden="true" />
                <span>发送</span>
                <span className="swb-chat-send-tag">预览</span>
              </button>
            </div>
          </div>

          {panel === 'model' && (
            <div className="swb-chat-panel" id={panelId} role="region" aria-label={CHAT_MODEL_COPY.eyebrow} data-ui03-panel="model">
              <div className="swb-chat-panel-head">
                <span className="swb-chat-panel-icon" aria-hidden="true">
                  <Cpu size={16} />
                </span>
                <div className="swb-chat-panel-heading">
                  <span className="swb-chat-panel-eyebrow">{CHAT_MODEL_COPY.eyebrow}</span>
                  <h3 className="swb-chat-panel-title">{CHAT_MODEL_COPY.title}</h3>
                </div>
                <button
                  type="button"
                  className="swb-chat-panel-close"
                  onClick={() => closePanel(true)}
                  aria-label="关闭模型说明"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              </div>
              <span className="swb-chat-panel-status">{CHAT_MODEL_COPY.status}</span>
              <ul className="swb-chat-panel-points">
                {CHAT_MODEL_COPY.points.map((point) => <li key={point}>{point}</li>)}
              </ul>
            </div>
          )}

          {reference && (
            <div
              className="swb-chat-panel"
              id={panelId}
              role="region"
              aria-label={reference.eyebrow}
              data-ui03-panel={reference.kind}
            >
              <div className="swb-chat-panel-head">
                <span className="swb-chat-panel-icon" aria-hidden="true">
                  {reference.kind === 'memory' ? <Brain size={16} /> : <BookOpen size={16} />}
                </span>
                <div className="swb-chat-panel-heading">
                  <span className="swb-chat-panel-eyebrow">{reference.eyebrow}</span>
                  <h3 className="swb-chat-panel-title">{reference.title}</h3>
                </div>
                <button
                  type="button"
                  className="swb-chat-panel-close"
                  onClick={() => closePanel(true)}
                  aria-label={`关闭${reference.label}说明`}
                >
                  <X size={15} aria-hidden="true" />
                </button>
              </div>
              <span className="swb-chat-panel-status">{reference.status}</span>
              <ul className="swb-chat-panel-points">
                {reference.points.map((point) => <li key={point}>{point}</li>)}
              </ul>
            </div>
          )}

          <p
            id={statusId}
            className="swb-chat-status"
            data-ui03-status={status?.kind ?? 'idle'}
            role="status"
            aria-live="polite"
          >
            <Info size={14} aria-hidden="true" />
            <span>
              {status?.text
                ?? '尚未连接 SDK：发送只会保留草稿并提示，不会创建会话。Ctrl / ⌘ + Enter 可体验发送预览。'}
            </span>
          </p>
        </section>

        <section className="swb-chat-roles" aria-label="点名岗位">
          <div className="swb-chat-inline-label">
            <Users size={14} aria-hidden="true" />
            <span>点名岗位</span>
            <span className="swb-chat-inline-note">点一下把 @岗位 插入草稿，不会派出任务</span>
          </div>
          <div className="swb-chat-role-list">
            {CHAT_ROLES.map((role) => (
              <button
                key={role.id}
                type="button"
                className="swb-chat-role"
                data-ui03-role={role.id}
                onClick={() => insertRole(role.label)}
                title={`插入 @${role.label} 到草稿：${role.hint}（仅写入草稿，不会派出任务）`}
                aria-label={`插入 @${role.label} 到共享草稿`}
              >
                <AtSign size={13} aria-hidden="true" />
                <span>{role.label}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="swb-chat-examples" aria-label="示例提示">
          <div className="swb-chat-inline-label">
            <Lightbulb size={14} aria-hidden="true" />
            <span>示例提示</span>
            <span className="swb-chat-inline-note">只是示例文本，点一下写进草稿，不是真实回答</span>
          </div>
          <div className="swb-chat-example-list">
            {CHAT_EXAMPLE_PROMPTS.map((prompt) => (
              <button
                key={prompt.id}
                type="button"
                className="swb-chat-example"
                data-ui03-example={prompt.id}
                onClick={() => insertExample(prompt.text)}
                aria-label={`示例提示：${prompt.label}。${prompt.text}（点击写入草稿）`}
                title="写入共享草稿（不会发送）"
              >
                <span className="swb-chat-example-tag">示例 · {prompt.label}</span>
                <span className="swb-chat-example-text">{prompt.text}</span>
                <ArrowUpRight size={14} aria-hidden="true" className="swb-chat-example-arrow" />
              </button>
            ))}
          </div>
        </section>

        <p id={hintId} className="swb-chat-footnote">
          <LockKeyhole size={13} aria-hidden="true" />
          <span>
            草稿与右侧助手实时共享，切页、放大或收起助手都不会丢失；仅保存在本页内存，刷新即清空。
            不会读取文件、发送消息或写入真实数据。
          </span>
        </p>
      </div>
    </div>
  )
}
