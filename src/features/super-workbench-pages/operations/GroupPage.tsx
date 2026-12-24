import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'
import {
  ArrowRight,
  ArrowUp,
  CloudOff,
  FileText,
  FolderKanban,
  Inbox,
  Info,
  ListTree,
  MessagesSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Paperclip,
  RotateCcw,
  X,
} from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import { Pressable, TextArea } from '../../../../shared/workbench-ui/client/ui.tsx'
import {
  GROUP_BASE_MESSAGES,
  GROUP_CHANNELS,
  GROUP_DEMO_ATTACHMENT,
  GROUP_FLOW_STEPS,
  GROUP_MENTION_TARGETS,
  type GroupMessage,
} from './data.ts'
import {
  GROUP_SIDE_COLLAPSED,
  GROUP_SIDE_DEFAULT,
  GROUP_SIDE_MAX,
  GROUP_SIDE_MIN,
  appendLocalMessage,
  clampGroupSideWidth,
  filterGroupMessages,
  groupChannel,
  groupMessageRoute,
  groupTargetLabel,
  insertMention,
  nextGroupSideWidth,
  type GroupFilter,
} from './logic.ts'
import { MissionTabs, PixelAvatar } from './shared.tsx'

/**
 * operations · 团队沟通。保留像素职业头像、成员频道、交接方向、消息、附件与可操作输入框；
 * 发送只把消息追加到本页列表并明确提示“仅本地 UI 预览”，不写库、不发真实消息、不通知成员。
 */
export function GroupPage({ appearance, notify }: SuperPageProps) {
  const [pick, setPick] = useState('group')
  const [filter, setFilter] = useState<GroupFilter>('all')
  const [groupDraft, setGroupDraft] = useState('')
  const [attach, setAttach] = useState<string | null>(null)
  const [sent, setSent] = useState<readonly GroupMessage[]>([])
  const [sideWidth, setSideWidth] = useState(GROUP_SIDE_DEFAULT)
  const [collapsed, setCollapsed] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [showFlow, setShowFlow] = useState(false)

  const feedRef = useRef<HTMLDivElement>(null)
  const composerRef = useRef<HTMLTextAreaElement>(null)
  const pendingCaret = useRef<number | null>(null)
  const dragRef = useRef<{ pointerId: number; startX: number; startWidth: number } | null>(null)

  const channel = groupChannel(pick)
  const visible = useMemo(
    () => filterGroupMessages([...GROUP_BASE_MESSAGES, ...sent], pick, filter),
    [pick, filter, sent],
  )
  const targetLabel = groupTargetLabel(pick)
  const effectiveSide = collapsed ? GROUP_SIDE_COLLAPSED : sideWidth

  useEffect(() => {
    const feed = feedRef.current
    if (feed) feed.scrollTop = feed.scrollHeight
  }, [visible.length, pick, filter])

  useEffect(() => {
    const caret = pendingCaret.current
    const node = composerRef.current
    if (caret === null || !node) return
    pendingCaret.current = null
    node.focus({ preventScroll: true })
    try {
      node.setSelectionRange(caret, caret)
    } catch {
      /* 个别环境不支持设置选区，忽略即可。 */
    }
  }, [groupDraft])

  function selectChannel(id: string) {
    setPick(id)
    setFilter('all')
  }

  function toggleSide() {
    const next = !collapsed
    setCollapsed(next)
    notify(next
      ? '仅本地 UI：已把成员栏收起为 76px 头像列；不改变外壳导航或偏好设置。'
      : '仅本地 UI：已展开成员栏；宽度只保存在本页，不写入偏好设置。')
  }

  function resetSide() {
    setSideWidth(GROUP_SIDE_DEFAULT)
    setCollapsed(false)
    notify(`已恢复成员栏默认宽度 ${GROUP_SIDE_DEFAULT}px（仅本地 UI，不保存到偏好设置）。`)
  }

  function onResizePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || collapsed) return
    dragRef.current = { pointerId: event.pointerId, startX: event.clientX, startWidth: sideWidth }
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      /* 指针捕获不可用时仍可通过键盘调整宽度。 */
    }
    setDragging(true)
  }

  function onResizePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    setSideWidth(clampGroupSideWidth(drag.startWidth + event.clientX - drag.startX))
  }

  function finishResize(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId !== event.pointerId) return
    dragRef.current = null
    setDragging(false)
  }

  function onResizeKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Enter') {
      event.preventDefault()
      resetSide()
      return
    }
    const next = nextGroupSideWidth(sideWidth, event.key)
    if (next === null) return
    event.preventDefault()
    if (collapsed) setCollapsed(false)
    setSideWidth(next)
    notify(`仅本地 UI：成员栏宽度 ${next}px（方向键可调，Home/End 到边界，双击或 Enter 复位；不写入偏好设置）。`)
  }

  function insertTarget(mention: string) {
    const node = composerRef.current
    const focused = node !== null && document.activeElement === node
    const start = focused ? node.selectionStart : groupDraft.length
    const end = focused ? node.selectionEnd : groupDraft.length
    const result = insertMention(groupDraft, mention, start, end)
    if (result.value === groupDraft) return
    pendingCaret.current = result.caret
    setGroupDraft(result.value)
  }

  function toggleAttach() {
    if (attach) {
      setAttach(null)
      notify('已移除草稿中的示例附件（未读取或删除任何真实文件）。')
      return
    }
    setAttach(GROUP_DEMO_ATTACHMENT)
    notify(`仅预览：已添加示例附件「${GROUP_DEMO_ATTACHMENT}」到草稿，未读取真实文件，也不会真的上传。`)
  }

  function send() {
    const { sent: nextSent, result } = appendLocalMessage(sent, { pick, text: groupDraft, attach })
    if (!result.ok) {
      notify(`仅本地 UI 预览：${result.reason ?? '先写一条消息，或点回形针添加示例附件。'}`)
      composerRef.current?.focus()
      return
    }
    setSent(nextSent)
    setGroupDraft('')
    setAttach(null)
    setFilter('all')
    notify('仅本地 UI 预览：消息已显示在本页消息区，不会发送到真实群聊，也不代表成员已收到或已接活。')
    composerRef.current?.focus()
  }

  function onComposerKeyDown(event: ReactKeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      send()
    }
  }

  function restore() {
    setSent([])
    setGroupDraft('')
    setAttach(null)
    setFilter('all')
    notify('已恢复为离线示例消息（仅本页），不会影响任何真实群聊记录。')
  }

  function openAttachment(file: { readonly name: string; readonly meta: string }) {
    notify(`仅预览：「${file.name}」是虚构示例附件（${file.meta}），不会打开或下载真实文件，也不代表已交付。`)
  }

  return (
    <div
      className="operations operations-group"
      data-operations-page="group"
      data-operations-dark={String(appearance.dark)}
      data-operations-glow={appearance.glow ? 'on' : 'off'}
      data-operations-group-pick={pick}
      data-operations-group-filter={filter}
      data-operations-group-side={collapsed ? 'collapsed' : 'expanded'}
    >
      <MissionTabs active="group">
        <span className="operations-project-pill" title="示例项目，不读取真实项目数据">
          <FolderKanban size={14} aria-hidden="true" />
          <span><small>示例项目</small><b>青柚气泡水上新</b></span>
        </span>
        <span className="operations-offline-tag"><CloudOff size={13} aria-hidden="true" />仅本地 UI · 示例消息</span>
      </MissionTabs>

      <section className="operations-group-card" aria-label="团队沟通（离线示例，仅本地 UI）">
        <div
          className={`operations-group-layout${collapsed ? ' is-collapsed' : ''}${dragging ? ' is-dragging' : ''}`}
          style={{ '--operations-group-side': `${effectiveSide}px` } as CSSProperties}
          data-operations-group-side-width={effectiveSide}
        >
          <aside className="operations-channels" aria-label="成员与频道（示例）">
            <div className="operations-channels-head">
              <div className="operations-channels-title">
                <b>成员与频道</b>
                <small>8 位成员 · 示例团队</small>
              </div>
              <Pressable
                className="operations-icon-btn"
                onClick={toggleSide}
                aria-expanded={!collapsed}
                aria-label={collapsed ? '展开成员栏' : '收起成员栏'}
                title={collapsed ? '展开成员栏' : '收起成员栏'}
              >
                {collapsed ? <PanelLeftOpen size={16} aria-hidden="true" /> : <PanelLeftClose size={16} aria-hidden="true" />}
              </Pressable>
            </div>

            <div className="operations-channel-list" role="navigation" aria-label="选择沟通频道">
              {GROUP_CHANNELS.map((item) => {
                const active = item.id === pick
                return (
                  <Pressable
                    key={item.id}
                    className={`operations-channel${active ? ' is-active' : ''}${collapsed ? ' is-compact' : ''}`}
                    aria-pressed={active}
                    aria-label={`${item.label}：${item.sub}`}
                    title={`${item.label} · ${item.sub}`}
                    onClick={() => selectChannel(item.id)}
                    data-operations-channel={item.id}
                  >
                    {item.avatar === 'group'
                      ? <span className="operations-group-ava"><MessagesSquare size={17} aria-hidden="true" /></span>
                      : <PixelAvatar person={item.avatar} size={34} />}
                    {!collapsed ? (
                      <span className="operations-channel-copy">
                        <b>{item.label}</b>
                        <small>{item.sub}</small>
                      </span>
                    ) : null}
                    {!collapsed && item.id === 'group' ? <span className="operations-channel-count" aria-label="8 位示例成员">8</span> : null}
                  </Pressable>
                )
              })}
            </div>

            <div className="operations-channels-foot">
              <Info size={13} aria-hidden="true" />
              <span>{collapsed ? '已收起为头像列；仍可点选成员频道。' : '成员、消息与附件均为离线示例；发送只追加到本页。'}</span>
              {!collapsed ? <small>拖动右缘可调宽 / 双击复位</small> : null}
            </div>

            <div
              className="operations-channels-resizer"
              role="separator"
              aria-orientation="vertical"
              aria-label="拖动或用方向键调整成员栏宽度（仅本地 UI）"
              aria-valuemin={GROUP_SIDE_MIN}
              aria-valuemax={GROUP_SIDE_MAX}
              aria-valuenow={effectiveSide}
              tabIndex={0}
              title="拖动调宽，方向键微调，双击或 Enter 复位"
              onPointerDown={onResizePointerDown}
              onPointerMove={onResizePointerMove}
              onPointerUp={finishResize}
              onPointerCancel={finishResize}
              onDoubleClick={resetSide}
              onKeyDown={onResizeKeyDown}
            >
              <span className="operations-resizer-grip" aria-hidden="true" />
            </div>
          </aside>

          <section className="operations-chat" aria-label="群聊消息与本地输入">
            <div className="operations-chat-head">
              <div className="operations-chat-title">
                {channel.avatar === 'group'
                  ? <span className="operations-group-ava is-large"><MessagesSquare size={19} aria-hidden="true" /></span>
                  : <PixelAvatar person={channel.avatar} size={38} />}
                <div>
                  <div className="operations-chat-name">
                    <b>{channel.label}</b>
                    <span className="operations-tag">示例记录</span>
                  </div>
                  <small>
                    {pick === 'group'
                      ? '青柚气泡水上新 · 8 位示例成员'
                      : `青柚气泡水上新 · 与 ${channel.sub.split(' · ')[0] ?? '成员'} 的交接记录（示例）`}
                  </small>
                </div>
              </div>
              <div className="operations-chat-tools" role="group" aria-label="消息筛选与交接流程">
                <Pressable className={`operations-chipbtn${filter === 'all' ? ' is-active' : ''}`} aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>全部消息</Pressable>
                <Pressable className={`operations-chipbtn${filter === 'mentions' ? ' is-active' : ''}`} aria-pressed={filter === 'mentions'} onClick={() => setFilter('mentions')}>@我</Pressable>
                <Pressable className={`operations-chipbtn${showFlow ? ' is-active' : ''}`} aria-pressed={showFlow} onClick={() => setShowFlow((value) => !value)}>
                  <ListTree size={13} aria-hidden="true" />交接流程
                </Pressable>
                <Pressable className="operations-icon-btn" onClick={restore} aria-label="恢复离线示例消息" title="恢复离线示例消息">
                  <RotateCcw size={15} aria-hidden="true" />
                </Pressable>
              </div>
            </div>

            {showFlow ? (
              <div className="operations-flow-strip" role="note" aria-label="演示流程（离线示例，不代表已执行）">
                <b>演示流程 · 示例，不代表已执行</b>
                <ol>
                  {GROUP_FLOW_STEPS.map((step, index) => (
                    <li key={step}><i>{index + 1}</i><span>{step}</span></li>
                  ))}
                </ol>
              </div>
            ) : null}

            <div className="operations-feed" ref={feedRef} role="log" aria-live="polite" aria-label="示例交接消息" data-operations-message-count={visible.length}>
              {visible.length === 0 ? (
                <div className="operations-feed-empty">
                  <Inbox size={22} aria-hidden="true" />
                  <b>当前筛选下没有交接消息</b>
                  <p>切换到「全部消息」或选择其他成员频道查看离线示例；这里不会请求真实消息记录。</p>
                </div>
              ) : visible.map((message) => {
                const route = groupMessageRoute(message)
                return (
                  <article key={message.id} className={`operations-msg${message.from === 'me' ? ' is-mine' : ''}`} data-operations-message-id={message.id}>
                    <PixelAvatar person={message.from === 'group' ? 'lead' : message.from} size={36} />
                    <div className="operations-msg-body">
                      <div className="operations-msg-head">
                        <span className="operations-route" aria-label={`${route.fromRole}交给${route.toRole}（示例交接方向）`}>
                          <b>{route.fromRole}</b>
                          {route.fromName ? <small>{route.fromName}</small> : null}
                          <ArrowRight size={12} aria-hidden="true" />
                          <b className="operations-route-to">{route.toRole}</b>
                          {route.toName ? <small>{route.toName}</small> : null}
                        </span>
                        <time>{message.time}</time>
                      </div>
                      <p className="operations-bubble">{message.text}</p>
                      {message.file ? (
                        <Pressable
                          className="operations-file"
                          onClick={() => openAttachment(message.file!)}
                          aria-label={`查看示例附件「${message.file.name}」（不会打开真实文件）`}
                        >
                          <FileText size={15} aria-hidden="true" />
                          <span><b>{message.file.name}</b><small>{message.file.meta}</small></span>
                          <Paperclip size={13} aria-hidden="true" />
                        </Pressable>
                      ) : null}
                    </div>
                  </article>
                )
              })}
            </div>

            <div className="operations-dock">
              <div className="operations-composer">
                <div className="operations-composer-head">
                  <span className="operations-sendto">发送到 <b>{targetLabel}</b></span>
                  <div className="operations-mentions" aria-label="插入 @ 岗位">
                    {GROUP_MENTION_TARGETS.map((target) => (
                      <Pressable
                        key={target.label}
                        className="operations-mention"
                        onClick={() => insertTarget(target.mention)}
                        aria-label={`插入 ${target.label} 提及`}
                      >
                        {target.label}
                      </Pressable>
                    ))}
                  </div>
                </div>
                <div className="operations-composer-row">
                  <Pressable
                    className={`operations-attach-btn${attach ? ' is-on' : ''}`}
                    onClick={toggleAttach}
                    aria-label={attach ? '移除示例附件' : '添加示例附件（不会读取真实文件）'}
                    aria-pressed={Boolean(attach)}
                    title="添加或移除示例附件（不读取真实文件）"
                  >
                    <Paperclip size={17} aria-hidden="true" />
                  </Pressable>
                  <TextArea
                    ref={composerRef}
                    containerClassName="operations-composer-field"
                    className="operations-composer-shell"
                    rows={1}
                    value={groupDraft}
                    onChange={(event) => setGroupDraft(event.target.value)}
                    onKeyDown={onComposerKeyDown}
                    placeholder="说点什么，@ 成员交办任务…（仅本地 UI 预览）"
                    aria-label="群聊输入框（仅本地 UI，不发送真实消息）"
                    data-operations-group-draft={groupDraft.length}
                  />
                  <Pressable
                    className="operations-send-btn"
                    onClick={send}
                    aria-label="发送到本地预览消息区（不会发送真实消息）"
                  >
                    <ArrowUp size={15} aria-hidden="true" /><span>发送</span>
                  </Pressable>
                </div>
                {attach ? (
                  <div className="operations-draft-attach">
                    <span className="operations-attach-chip">
                      <Paperclip size={13} aria-hidden="true" />
                      <span>{attach}</span>
                      <small>示例附件 · 未上传</small>
                    </span>
                    <Pressable className="operations-mini-icon" onClick={() => setAttach(null)} aria-label="移除草稿附件">
                      <X size={13} aria-hidden="true" />
                    </Pressable>
                  </div>
                ) : null}
              </div>
              <p className="operations-group-note">
                <Info size={13} aria-hidden="true" />
                <span>仅本地 UI 预览：输入、@ 提及、附件与发送只作用于本页；不写库、不发送真实消息、不通知成员，也不代表已接活。</span>
              </p>
            </div>
          </section>
        </div>
      </section>
    </div>
  )
}
