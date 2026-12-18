import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  ArrowRight,
  AtSign,
  Box,
  ChevronRight,
  Crosshair,
  FolderKanban,
  Maximize2,
  MessagesSquare,
  Minimize2,
  Minus,
  Network,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Send,
  Users,
} from 'lucide-react'
import { Button } from '@no996/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@no996/ui/dialog'
import { HoverTip } from '@no996/ui/tooltip'
import { teamNavigation } from '@/app/navigation'
import { Avatar, Attachment, TeamChat, TeamList, type LocalMessage } from './TeamViews'
import { CommandBoard } from './board/CommandBoard'
import {
  commerceDraft,
  salesDraft,
  filenames,
  getMember,
  handoffs,
  initialCopy,
  members,
  memberStatus,
  project,
  sellingPoints,
  type Person,
  type FileKind,
} from './demo'
import Poster from './library/Poster'
import islandLicense from './island/LICENSE?raw'
import { planCompose } from '@/local/shell-model'
import './team-home.css'

const Island = lazy(() => import('./island/Island'))
const LibraryPanel = lazy(() => import('./library/LibraryPanel'))
const tabs = [
  { id: 'island', title: '3D 空间', icon: Box },
  { id: 'board', title: '平面指挥', icon: Network },
  { id: 'chat', title: '团队沟通', icon: MessagesSquare },
] as const
type Tab = (typeof tabs)[number]['id']
type Page = (typeof teamNavigation)[number]['id']
type Modal = 'about' | 'plan' | 'mention' | 'member' | FileKind
const islandMembers = [...members]
const lastStep = handoffs.length - 1

function IconButton({
  label,
  children,
  onClick,
}: {
  label: string
  children: ReactNode
  onClick: () => void
}) {
  return (
    <HoverTip label={label} enabled>
      <button type="button" className="th-icon" aria-label={label} onClick={onClick}>
        {children}
      </button>
    </HoverTip>
  )
}

function getSaved(key: string, fallback: string[]) {
  try {
    const result = JSON.parse(localStorage.getItem(`team-demo:${key}`) || 'null')
    if (
      Array.isArray(result) &&
      result.every((x) => typeof x === 'string') &&
      (key !== 'copy' || result.length === 3)
    )
      return result as string[]
  } catch {
    /* Storage may be unavailable in private windows. */
  }
  return fallback
}

/**
 * `onOpenAssistant` / `assistantOpen` 只由本地工作台壳层传入（D06）：
 * - 普通工作安排变成可选草稿交给唯一的 D05 面板，由用户确认发送；
 * - 群聊、@成员、演示提案仍是页面级演示，不发真实请求；
 * - 旧 dev / team-demo 入口不传这两个 prop，行为保持原样。
 */
export default function TeamHome({
  page,
  onOpenAssistant,
  assistantOpen = false,
}: {
  page: Page
  onOpenAssistant?: (draft?: string) => void
  assistantOpen?: boolean
}) {
  const go = useNavigate()
  const { t } = useTranslation('workbench')
  const [tab, setTab] = useState<Tab>('island')
  const [focus, setFocus] = useState(false)
  const [modal, setModal] = useState<Modal | null>(null)
  const [memberId, setMemberId] = useState<Person>('lead')
  const [copy, setCopy] = useState(() => getSaved('copy', initialCopy))
  const [draft, setDraft] = useState(copy)
  const [notice, setNotice] = useState('')
  const [step, setStep] = useState(lastStep)
  const [playing, setPlaying] = useState(false)
  const [frozen, setFrozen] = useState(false)
  const [seq, setSeq] = useState(0)
  const [input, setInput] = useState('')
  const [target, setTarget] = useState<LocalMessage['target']>('group')
  const [messages, setMessages] = useState<LocalMessage[]>([])
  const controls = useRef<{ zoom: (d: number) => void; reset: () => void } | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const handedOffRef = useRef(false)
  const member = getMember(memberId)
  const current = handoffs[step]
  const revised = copy.some((line, i) => line !== initialCopy[i])
  const chatting = tab === 'chat'
  /** 本地模式且不在演示群聊里：底部输入框成为 D05 面板的草稿入口。 */
  const draftMode = !chatting && !!onOpenAssistant

  useEffect(() => {
    setModal(null)
    setFocus(false)
  }, [page])
  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !modal) {
        setFocus(false)
      }
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [modal])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 2700)
    return () => clearTimeout(timer)
  }, [notice])
  useEffect(() => {
    if (!playing || modal || page !== 'control') return
    const timer = setTimeout(() => {
      setStep(step + 1)
      setSeq((n) => n + 1)
      if (step + 1 === lastStep) setPlaying(false)
    }, 3200)
    return () => clearTimeout(timer)
  }, [step, playing, modal, page])

  function save(value: string[]) {
    try {
      localStorage.setItem('team-demo:copy', JSON.stringify(value))
      setNotice('已保存到本机，修改稿待复核')
    } catch {
      setNotice('浏览器存储不可用，本次修改仅当前页面可见')
    }
  }
  function navigate(next: Page) {
    if (next !== page) go(teamNavigation.find((item) => item.id === next)!.path)
    setFocus(false)
    setModal(null)
  }
  function inspect(id: Person) {
    setMemberId(id)
    setModal('member')
  }
  function message(id: LocalMessage['target']) {
    navigate('control')
    setTab('chat')
    setTarget(id)
    requestAnimationFrame(() => inputRef.current?.focus())
  }
  function openFile(kind: FileKind) {
    setDraft(copy)
    setModal(kind)
  }
  function replay() {
    setStep(0)
    setSeq((n) => n + 1)
    setFrozen(false)
    setPlaying(true)
  }
  function togglePlayback() {
    if (step === lastStep) {
      replay()
      return
    }
    if (playing) {
      setPlaying(false)
      setFrozen(true)
    } else {
      setPlaying(true)
      setFrozen(false)
    }
  }
  function post() {
    const outcome = planCompose({
      text: input,
      chatting,
      assistantEnabled: !!onOpenAssistant,
      assistantOpen: assistantOpen && !!onOpenAssistant,
    })
    if (outcome.kind === 'ignore' || outcome.kind === 'assistant-open') return
    if (outcome.kind === 'handoff') {
      handedOffRef.current = true
      setInput('')
      // 只作为草稿交给面板；D05 打开并聚焦输入框，不自动发送。
      onOpenAssistant?.(outcome.draft)
      return
    }
    if (outcome.kind === 'demo-plan') return setModal('plan')
    const text = outcome.text
    const recipient = members.find((m) => text.startsWith('@' + m.role) || text.startsWith('@' + m.name))
    setMessages((previous) => [...previous, { text, target: recipient?.id ?? target }])
    if (recipient) setTarget(recipient.id)
    setInput('')
  }

  // 面板关闭（X / Escape / 面板内关闭）后回到原草稿输入焦点；打开时焦点交给面板。
  useEffect(() => {
    if (assistantOpen || !handedOffRef.current) return
    handedOffRef.current = false
    const frame = requestAnimationFrame(() => inputRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [assistantOpen])
  const shared = { step, revised, inspect, openFile }
  const popupTitles: Record<Modal, string> = {
    ...filenames,
    plan: '确认演示方案',
    about: '总控台 · 演示说明',
    mention: '联系团队成员',
    member: member.role,
  }
  return (
    <div className={focus ? 'th-shell is-focus' : 'th-shell'}>
      <div className="th-main">
        {page === 'control' ? (
          <>
            <div className="th-toolbar">
              <nav aria-label="团队视图">
                {tabs.map(({ id, title, icon: Icon }) => (
                  <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>
                    <Icon size={17} />
                    {title}
                  </button>
                ))}
              </nav>
              <button className="th-demo" onClick={() => setModal('about')}>
                演示
              </button>
              <button className="th-project" onClick={() => navigate('projects')}>
                <FolderKanban size={16} />
                {project}
                <ChevronRight size={14} />
              </button>
              <IconButton label={focus ? '退出展示' : '全屏展示'} onClick={() => setFocus(!focus)}>
                {focus ? <Minimize2 /> : <Maximize2 />}
              </IconButton>
            </div>
            <div className={'th-stage view-' + tab}>
              {tab === 'island' && (
                <Suspense fallback={<div className="th-loading">正在布置海岛工位…</div>}>
                  <Island
                    members={islandMembers}
                    selectedId={modal === 'member' ? memberId : undefined}
                    onSelect={(id) => inspect(getMember(id).id)}
                    controls={controls}
                    transfer={seq ? { from: current.from, to: current.to, seq } : undefined}
                  />
                </Suspense>
              )}
              {tab === 'board' && (
                <CommandBoard {...shared} seq={seq} paused={frozen || !!modal} />
              )}
              {chatting && <TeamChat {...shared} messages={messages} target={target} setTarget={setTarget} />}
              {tab === 'island' && (
                <>
                  <button
                    className="th-crew th-float"
                    onClick={() => navigate('team')}
                    aria-label="查看团队成员"
                  >
                    <span>
                      {members.map((m) => (
                        <Avatar key={m.id} member={m} size={28} />
                      ))}
                    </span>
                    {members.length} 人协作
                    <ChevronRight size={14} />
                  </button>
                  <div className="th-cameras th-float">
                    <IconButton label="放大海岛" onClick={() => controls.current?.zoom(1)}>
                      <Plus />
                    </IconButton>
                    <IconButton label="缩小海岛" onClick={() => controls.current?.zoom(-1)}>
                      <Minus />
                    </IconButton>
                    <IconButton label="重置视角" onClick={() => controls.current?.reset()}>
                      <Crosshair />
                    </IconButton>
                  </div>
                </>
              )}
              {!chatting && (
                <div className="th-event th-float">
                  <IconButton
                    label={playing ? '暂停演示' : step === lastStep ? '重播交接' : '继续演示'}
                    onClick={togglePlayback}
                  >
                    {playing ? <Pause /> : step === lastStep ? <RotateCcw /> : <Play />}
                  </IconButton>
                  <button
                    className="th-event-detail"
                    onClick={() => (current.file ? openFile(current.file) : inspect(current.to))}
                  >
                    <strong>
                      <b>{getMember(current.from).role}</b>
                      <b className="th-compact-name">{getMember(current.from).name}</b>
                      <ArrowRight size={13} />
                      <b>{getMember(current.to).role}</b>
                      <b className="th-compact-name">{getMember(current.to).name}</b>
                      <span>
                        {step + 1} / {handoffs.length}
                      </span>
                    </strong>
                    <small>
                      {current.file === 'review' && revised ? '修改稿已保存，等待复核' : current.text}
                    </small>
                  </button>
                  {step < lastStep ? (
                    <IconButton
                      label="下一步"
                      onClick={() => {
                        setPlaying(false)
                        setFrozen(false)
                        setStep(step + 1)
                        setSeq((n) => n + 1)
                      }}
                    >
                      <ChevronRight />
                    </IconButton>
                  ) : (
                    <IconButton label="查看团队沟通" onClick={() => message('group')}>
                      <ChevronRight />
                    </IconButton>
                  )}
                </div>
              )}
            </div>
            <form
              className="th-compose"
              onSubmit={(event) => {
                event.preventDefault()
                post()
              }}
            >
              <IconButton label="点名成员" onClick={() => setModal('mention')}>
                <AtSign />
              </IconButton>
              <input
                ref={inputRef}
                aria-label="工作安排"
                value={input}
                maxLength={1200}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  draftMode
                    ? assistantOpen
                      ? t('localComposeOpenHint')
                      : t('localComposePlaceholder')
                    : chatting
                      ? onOpenAssistant
                        ? target === 'group'
                          ? t('localChatPlaceholderGroup')
                          : t('localChatPlaceholderMember', { role: getMember(target).role })
                        : target === 'group'
                          ? '给项目群留言，或 @ 团队成员'
                          : `给${getMember(target).role}留言…`
                      : '今天有什么工作需要安排？'
                }
              />
              {draftMode && assistantOpen ? (
                <span className="lw-th-open-hint" role="status" aria-live="polite">
                  {t('localComposeOpenHint')}
                </span>
              ) : (
                <button className="th-send" type="submit" disabled={!input.trim()}>
                  <Send size={16} />
                  {draftMode ? t('localComposeAction') : '发送'}
                </button>
              )}
            </form>
          </>
        ) : page === 'team' ? (
          <TeamList {...shared} message={message} />
        ) : (
          <Suspense fallback={<div className="th-loading">正在打开…</div>}>
            <LibraryPanel page={page} onOpenProject={() => navigate('control')} copy={copy} />
          </Suspense>
        )}
      </div>
      <Dialog
        open={!!modal}
        onOpenChange={(open) => {
          if (!open) setModal(null)
        }}
      >
        <DialogContent className="th-modal sm:max-w-md" showCloseButton>
          <DialogTitle>{modal && popupTitles[modal]}</DialogTitle>
          {modal === 'about' && (
            <>
              <p>本机演示使用示例资料。消息仅供本页预览，不调用模型，不向外发送。</p>
              <details>
                <summary>海岛场景 · 开源许可</summary>
                <small style={{ whiteSpace: 'pre-wrap' }}>{islandLicense}</small>
              </details>
            </>
          )}
          {modal === 'commerce' && <p>{commerceDraft}</p>}
          {modal === 'sales' && <p>{salesDraft}</p>}
          {modal === 'plan' && (
            <>
              <blockquote>{input}</blockquote>
              <p>本地演示不会执行实际指令。确认后按「{project}」样例演示以下分工：</p>
              <ol>
                <li>乔木理解需求，林夏从产品母文档、用户洞察和消费场景中提炼卖点。</li>
                <li>阿言、青禾、陆川、苏禾分别负责内容创作、视觉设计、电商转化和私域销售。</li>
                <li>方舟做内容合规审核，交给你修改、保存，再决定是否记入经验。</li>
              </ol>
              <div className="th-actions">
                <Button variant="ghost" onClick={() => setModal(null)}>
                  返回修改
                </Button>
                <Button
                  onClick={() => {
                    setMessages((prev) => [...prev, { target: 'group', text: input }])
                    setInput('')
                    setModal(null)
                    replay()
                  }}
                >
                  确认演示
                </Button>
              </div>
            </>
          )}
          {modal === 'mention' && (
            <>
              {onOpenAssistant && (
                <p className="lw-th-demo-note" role="note">
                  {t('localDemoMentionHint')}
                </p>
              )}
              <button className="th-choice" onClick={() => message('group')}>
                <Users size={19} />
                项目群聊
                <ChevronRight size={16} />
              </button>
              {members.map((m) => (
                <button key={m.id} className="th-choice" onClick={() => message(m.id)}>
                  <Avatar member={m} size={28} />
                  {m.role} · {m.name}
                  <ChevronRight size={16} />
                </button>
              ))}
            </>
          )}
          {modal === 'member' && (
            <>
              <div className="th-person">
                <Avatar member={member} size={54} />
                <div>
                  <strong>
                    {member.name} · {member.role}
                  </strong>
                  <p>
                    {memberStatus(memberId, step, revised)} · {member.task}
                  </p>
                </div>
              </div>
              <p>技能：{member.skill}</p>
              <strong>工作交接</strong>
              {handoffs
                .slice(0, step + 1)
                .filter((h) => h.from === memberId || h.to === memberId)
                .map((h) => (
                  <div key={h.text} className="th-log">
                    <small>
                      {getMember(h.from).role} → {getMember(h.to).role}
                    </small>
                    <p>{h.text}</p>
                    {h.file && <Attachment kind={h.file} open={openFile} />}
                  </div>
                ))}
              <Button onClick={() => message(memberId)}>
                <MessagesSquare />
                联系{member.role}
              </Button>
            </>
          )}
          {modal === 'selling' && (
            <>
              <p>{project}</p>
              <strong>{sellingPoints}</strong>
              <p>用朋友圈、短视频口播和公众号展示不同内容场景，不写未经证实的效果承诺。</p>
              <Button onClick={() => openFile('copy')}>查看朋友圈稿件</Button>
            </>
          )}
          {modal === 'review' && (
            <>
              <p>内容合规审核 · 方舟　初稿第 2 条</p>
              <blockquote>{initialCopy[1]}</blockquote>
              <p>{handoffs[lastStep].text}</p>
              {revised && <strong>文案已有修改，本意见仅针对初稿。</strong>}
              <Button onClick={() => openFile('copy')}>打开文案修改</Button>
            </>
          )}
          {modal === 'copy' && (
            <>
              {draft.map((text, i) => (
                <label key={i}>
                  第 {i + 1} 条
                  <textarea
                    value={text}
                    rows={3}
                    onChange={(e) => setDraft(draft.map((v, j) => (i === j ? e.target.value : v)))}
                  />
                </label>
              ))}
              {draft[1].includes('消除所有疲劳') && <p>审核提示：第二条存在夸大宣传风险。</p>}
              <div className="th-actions">
                <Button variant="ghost" onClick={() => setDraft(initialCopy)}>
                  载入初稿
                </Button>
                <Button
                  disabled={draft.some((v) => !v.trim())}
                  onClick={() => {
                    setCopy(draft)
                    save(draft)
                    setModal(null)
                  }}
                >
                  保存到本机
                </Button>
              </div>
            </>
          )}
          {modal === 'poster' && <Poster />}
        </DialogContent>
      </Dialog>
      {notice && (
        <div className="th-notice" role="status">
          {notice}
        </div>
      )}
    </div>
  )
}
