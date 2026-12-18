import {
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleAlert,
  FileCheck2,
  FileText,
  Image as ImageIcon,
  Layers3,
  MessagesSquare,
  type LucideIcon,
} from 'lucide-react'
import { filenames, type FileKind, type Member, type Person } from '../demo'
import { Avatar } from '../TeamViews'
import Poster from '../library/Poster'
import './panels.css'

export type BoardPanelDensity = 'regular' | 'compact'

export interface PersonPanelProps {
  member: Member
  status: string
  active: boolean
  transferring: boolean
  availableFiles: FileKind[]
  movingFile?: FileKind
  onInspect: () => void
  onOpenFile: (kind: FileKind) => void
  density?: BoardPanelDensity
}

export interface ReviewPanelProps {
  member: Member
  status: string
  active: boolean
  files: FileKind[]
  allFiles: readonly FileKind[]
  movingFile?: FileKind
  feedbackReady: boolean
  feedbackMoving: boolean
  revised: boolean
  onInspect: () => void
  onOpenFile: (kind: FileKind) => void
  onOpenReview: () => void
  onOpenCopy: () => void
  density?: BoardPanelDensity
}

const RESULT_LABEL: Partial<Record<FileKind, string>> = {
  selling: filenames.selling,
  copy: '朋友圈文案 · 3 条',
  poster: '新品上市海报',
  commerce: '商品详情页 · 3 屏',
  sales: '私域产品问答',
}

const EXPECTED: Partial<Record<Person, { file: FileKind; text: string }>> = {
  product: { file: 'selling', text: '卖点整理中…' },
  writer: { file: 'copy', text: '待撰写：朋友圈文案' },
  designer: { file: 'poster', text: '待设计：新品上市海报' },
  commerce: { file: 'commerce', text: '待编排：商品详情页' },
  sales: { file: 'sales', text: '待整理：私域产品问答' },
}

const EXECUTION: Record<string, { task: string; icon: LucideIcon }> = {
  writer: { task: '围绕三个内容场景写朋友圈', icon: FileText },
  designer: { task: '把本地部署和内容创作流程做成主视觉', icon: ImageIcon },
  commerce: { task: '用三屏讲清交付内容、价格和场景', icon: Layers3 },
  sales: { task: '回答顾客关于价格、交付和使用的问题', icon: MessagesSquare },
}

const RECEIPT_ICON: Partial<Record<FileKind, LucideIcon>> = {
  copy: FileText,
  poster: ImageIcon,
  commerce: Layers3,
  sales: MessagesSquare,
  selling: FileText,
  review: FileCheck2,
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className="tb-person__status">
      <i aria-hidden="true" />
      {status}
    </span>
  )
}

function PosterThumb() {
  return (
    <span className="tb-thumb" aria-hidden="true">
      <Poster />
    </span>
  )
}

function LeadBody({ onInspect }: { onInspect: () => void }) {
  return (
    <>
      <p className="tb-person__tagline">理解目标，安排团队分工</p>
      <div className="tb-person__job">
        为 AI超级助理 做内容创作
        <br />
        准备四份推广素材
      </div>
      <button type="button" className="tb-person__brief" onClick={onInspect}>
        <FileCheck2 size={15} />
        <span>查看任务简报</span>
        <ChevronRight size={13} className="tb-person__brief-arrow" />
      </button>
    </>
  )
}

function ProductBody({
  availableFiles,
  movingFile,
  onOpenFile,
}: Pick<PersonPanelProps, 'availableFiles' | 'movingFile' | 'onOpenFile'>) {
  const available = availableFiles.includes('selling')
  return (
    <>
      <p className="tb-person__tagline">从消费场景中提炼卖点</p>
      <div className="tb-person__facts">
        <div className="tb-fact">
          <span>产品</span>
          <p>本地部署，一台电脑一套</p>
        </div>
        <div className="tb-fact">
          <span>场景</span>
          <p>朋友圈、短视频、公众号</p>
        </div>
        <div className="tb-fact">
          <span>卖点</span>
          <p>用自己的资料先出初稿</p>
        </div>
      </div>
      {available ? (
        <button
          type="button"
          className="tb-result tb-result--with-arrow"
          data-in-flight={movingFile === 'selling' ? 'true' : undefined}
          onClick={() => onOpenFile('selling')}
        >
          <FileText size={15} />
          <span className="tb-result__label">产品卖点清单</span>
          <ArrowUpRight size={14} className="tb-result__arrow" />
        </button>
      ) : (
        <div className="tb-result tb-result--pending">
          <FileText size={15} />
          <span className="tb-result__label">卖点整理中…</span>
        </div>
      )}
    </>
  )
}

function ExecutionBody({
  id,
  availableFiles,
  transferring,
  movingFile,
  onOpenFile,
}: Pick<PersonPanelProps, 'availableFiles' | 'transferring' | 'movingFile' | 'onOpenFile'> & {
  id: Exclude<Person, 'lead' | 'product' | 'reviewer'>
}) {
  const expected = EXPECTED[id]!
  const Icon = EXECUTION[id].icon
  const file = availableFiles[0]
  if (!file) {
    return (
      <>
        <p className="tb-person__task">{EXECUTION[id].task}</p>
        <div className="tb-result tb-result--pending">
          <Icon size={15} />
          <span className="tb-result__label">{expected.text}</span>
        </div>
      </>
    )
  }
  return (
    <>
      <p className="tb-person__task">{EXECUTION[id].task}</p>
      <button
        type="button"
        className="tb-result tb-result--with-arrow"
        data-in-flight={transferring && movingFile === file ? 'true' : undefined}
        onClick={() => onOpenFile(file)}
      >
        <Icon size={15} />
        <span className="tb-result__label">{RESULT_LABEL[file] ?? filenames[file]}</span>
        {id === 'designer' && <PosterThumb />}
        <ArrowUpRight size={14} className="tb-result__arrow" />
      </button>
    </>
  )
}

export function PersonPanel({
  member,
  status,
  active,
  transferring,
  availableFiles,
  movingFile,
  onInspect,
  onOpenFile,
  density = 'regular',
}: PersonPanelProps) {
  const avatarSize = density === 'compact' ? (member.id === 'lead' || member.id === 'product' ? 34 : 30) : member.id === 'lead' || member.id === 'product' ? 42 : 36
  return (
    <article
      className={`tb-person tb-person--${member.id}`}
      data-id={member.id}
      data-density={density}
      data-active={active || undefined}
      data-transferring={transferring || undefined}
    >
      <button
        type="button"
        className="tb-person__head"
        onClick={onInspect}
        aria-label={`查看${member.name} · ${member.role}`}
      >
        <span className="tb-person__avatar">
          <Avatar member={member} size={avatarSize} />
        </span>
        <span className="tb-person__who">
          <strong>{member.name}</strong>
          <small>{member.role}</small>
        </span>
        <StatusBadge status={status} />
      </button>
      <div className="tb-person__body">
        {member.id === 'lead' && <LeadBody onInspect={onInspect} />}
        {member.id === 'product' && (
          <ProductBody
            availableFiles={availableFiles}
            movingFile={movingFile}
            onOpenFile={onOpenFile}
          />
        )}
        {(member.id === 'writer' || member.id === 'designer' || member.id === 'commerce' || member.id === 'sales') && (
          <ExecutionBody
            id={member.id}
            availableFiles={availableFiles}
            transferring={transferring}
            movingFile={movingFile}
            onOpenFile={onOpenFile}
          />
        )}
      </div>
    </article>
  )
}

export function ReviewPanel({
  member,
  status,
  active,
  files,
  allFiles,
  movingFile,
  feedbackReady,
  feedbackMoving,
  revised,
  onInspect,
  onOpenFile,
  onOpenReview,
  onOpenCopy,
  density = 'regular',
}: ReviewPanelProps) {
  const avatarSize = density === 'compact' ? 30 : 42
  return (
    <article
      className="tb-person tb-review"
      data-id={member.id}
      data-density={density}
      data-active={active || undefined}
      data-transferring={feedbackMoving || undefined}
    >
      <button
        type="button"
        className="tb-person__head"
        onClick={onInspect}
        aria-label={`查看${member.name} · ${member.role}`}
      >
        <span className="tb-person__avatar">
          <Avatar member={member} size={avatarSize} />
        </span>
        <span className="tb-person__who">
          <strong>{member.name}</strong>
          <small>{member.role}</small>
        </span>
        <StatusBadge status={status} />
      </button>
      <div className="tb-review__body">
        <p className="tb-review__task">核对四份成果中的产品信息与承诺</p>
        <div className="tb-review__meter">
          <span>已收成果</span>
          <strong aria-label={`已收成果 ${files.length} 份，共 ${allFiles.length} 份`}>
            {files.length} / {allFiles.length}
          </strong>
        </div>
        <div className="tb-review__bars" aria-hidden="true">
          {allFiles.map((kind, index) => (
            <i
              key={kind}
              data-index={index}
              data-state={files.includes(kind) ? 'on' : movingFile === kind ? 'moving' : 'off'}
            />
          ))}
        </div>
        <ul className="tb-review__list">
          {allFiles.map((kind) => {
            const received = files.includes(kind)
            const moving = movingFile === kind
            const label = RESULT_LABEL[kind] ?? filenames[kind]
            const Icon = RECEIPT_ICON[kind] ?? FileText
            return (
              <li key={kind} data-kind={kind} data-state={received ? 'done' : moving ? 'moving' : 'waiting'}>
                <button
                  type="button"
                  className="tb-receipt"
                  disabled={!received}
                  onClick={() => received && onOpenFile(kind)}
                  aria-label={
                    received ? `打开${label}` : moving ? `${label}正在接收` : `${label}，等待交付`
                  }
                >
                  <Icon size={15} />
                  <span className="tb-receipt__label">{label}</span>
                  {received ? (
                    <Check size={15} className="tb-receipt__check" />
                  ) : moving ? (
                    <span className="tb-receipt__moving">
                      <i aria-hidden="true" />
                      接收中
                    </span>
                  ) : (
                    <span className="tb-receipt__wait">待交</span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
        {!feedbackMoving && feedbackReady && (
          <div
            className="tb-review__feedback"
            role="group"
            aria-label="审核反馈：第二条「消除所有疲劳」缺乏依据"
          >
            <div className="tb-review__note">
              <span className="tb-review__badge">
                <CircleAlert size={13} />
                {revised ? '修改稿已保存，等待复核' : '反馈已送达 · 待修改'}
              </span>
              <p>第二条「消除所有疲劳」缺乏依据</p>
            </div>
            <div className="tb-review__actions">
              <button type="button" onClick={onOpenReview}>
                查看意见
              </button>
              <button type="button" onClick={onOpenCopy}>
                打开文案
              </button>
            </div>
          </div>
        )}
        {feedbackMoving && (
          <div className="tb-review__sending" role="status">
            <i aria-hidden="true" />
            审核反馈传输中…
          </div>
        )}
      </div>
    </article>
  )
}
