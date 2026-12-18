import { useEffect, useRef } from 'react'
import { ArrowRight, AtSign, ChevronRight, FileText, Image, MessagesSquare, UserRound } from 'lucide-react'
import {
  filenames,
  getMember,
  handoffs,
  members,
  memberStatus,
  type FileKind,
  type Member,
  type Person,
} from './demo'

// Small local pixel portraits also identify members outside the 3D world.
const hair = ['#48342b', '#41373c', '#344868', '#a85437', '#674e32', '#293b44', '#65547a']
const cuts = [
  ['  hhhhh ', ' hhhhhhh', 'hhhhhhhh', 'hh  h  h'],
  ['   hhh  ', ' hhhhhh ', 'hhhhhhhh', 'hh   hhh'],
  ['        ', ' hhhhhh ', 'hhhhhhhh', ' h    h '],
  [' hh  hh ', 'hhhhhhhh', 'hhhhhhhh', 'hh  h hh'],
  ['   hh   ', ' hhhhhh ', 'hhhhhhhh', 'h hh   h'],
  ['  hhhh  ', ' hhhhhh ', 'hhhhhhhh', 'hh h  hh'],
  ['        ', '  hhhh  ', ' hhhhhh ', ' hh  hh '],
]
export function Avatar({ member, size = 38 }: { member: Member; size?: number }) {
  const i = members.indexOf(member)
  const rows = [
    ...cuts[i],
    ' sssssss',
    member.id === 'reviewer' ? ' hhhshhh' : ' shssshs',
    ' sssssss',
    '  sssss ',
    ' ccssscc',
    ' ccccccc',
  ]
  const colors: Record<string, string> = { h: hair[i], s: '#ffd5a5', c: member.color }
  return (
    <svg
      className="th-avatar"
      style={{ color: member.color }}
      width={size}
      height={size}
      viewBox="-2 -1 12 11"
      shapeRendering="crispEdges"
      aria-hidden
    >
      {rows.map((row, y) =>
        [...row].map(
          (part, x) =>
            part !== ' ' && <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={colors[part]} />,
        ),
      )}
    </svg>
  )
}

type ViewProps = {
  step: number
  revised: boolean
  inspect: (id: Person) => void
  openFile: (kind: FileKind) => void
}
export function Attachment({ kind, open }: { kind: FileKind; open: ViewProps['openFile'] }) {
  const Icon = kind === 'poster' ? Image : FileText
  return (
    <button className="th-file" onClick={() => open(kind)}>
      <Icon size={16} />
      {filenames[kind]}
      <ChevronRight size={15} />
    </button>
  )
}

export function TeamList({
  step,
  revised,
  inspect,
  message,
}: Omit<ViewProps, 'openFile'> & { message: (id: Person) => void }) {
  return (
    <section className="th-list">
      <h1>我的团队 · 演示</h1>
      {['任务调度与策划', '业务团队', '内容审核'].map((title, group) => (
        <section key={title}>
          <h2>
            {title} <span>{[2, 4, 1][group]}</span>
          </h2>
          {members
            .filter(
              (m) => (m.id === 'reviewer' ? 2 : m.id === 'lead' || m.id === 'product' ? 0 : 1) === group,
            )
            .map((m) => (
              <div key={m.id} className="th-team-row">
                <button onClick={() => inspect(m.id)}>
                  <Avatar member={m} size={44} />
                  <span>
                    <strong>
                      {m.name} · {m.role}
                    </strong>
                    <small>{m.task}</small>
                  </span>
                  <span className="th-status">{memberStatus(m.id, step, revised)}</span>
                </button>
                <button className="th-light" onClick={() => message(m.id)}>
                  <AtSign size={15} />
                  联系
                </button>
              </div>
            ))}
        </section>
      ))}
    </section>
  )
}

export type LocalMessage = { text: string; target: Person | 'group' }
export function TeamChat({
  step,
  inspect,
  openFile,
  messages,
  target,
  setTarget,
}: Omit<ViewProps, 'revised'> & {
  messages: LocalMessage[]
  target: LocalMessage['target']
  setTarget: (id: LocalMessage['target']) => void
}) {
  const feed = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (feed.current) feed.current.scrollTop = feed.current.scrollHeight
  }, [step, target, messages.length])
  return (
    <div className="th-chat">
      <aside aria-label="选择沟通对象">
        <button aria-pressed={target === 'group'} onClick={() => setTarget('group')}>
          <MessagesSquare size={24} />
          项目群聊
        </button>
        {members.map((m) => (
          <button key={m.id} aria-pressed={target === m.id} onClick={() => setTarget(m.id)}>
            <Avatar member={m} size={32} />
            {m.role}
          </button>
        ))}
      </aside>
      <div className="th-feed" ref={feed} role="log">
        <p>
          {target === 'group'
            ? `AI超级助理 · 内容创作 · ${members.length} 人项目群`
            : `${getMember(target).name} · 相关交接与定向留言`}
        </p>
        {handoffs.slice(0, step + 1).map(({ from, to, text, file }, i) => {
          if (target !== 'group' && target !== from && target !== to) return null
          const person = getMember(from)
          return (
            <article key={i}>
              <button aria-label={`查看${person.role}`} onClick={() => inspect(from)}>
                <Avatar member={person} />
              </button>
              <div>
                <strong>
                  {person.role} · {person.name} <ArrowRight size={13} /> {getMember(to).role}
                </strong>
                <p>{text}</p>
                {file && <Attachment kind={file} open={openFile} />}
              </div>
            </article>
          )
        })}
        {messages.map(
          (m, i) =>
            target === m.target && (
              <article className="th-mine" key={i}>
                <UserRound size={22} />
                <div>
                  <strong>我 · {m.target === 'group' ? '项目群聊' : `@${getMember(m.target).role}`}</strong>
                  <p>{m.text}</p>
                </div>
              </article>
            ),
        )}
      </div>
    </div>
  )
}
