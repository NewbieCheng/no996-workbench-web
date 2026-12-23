import { MUTED, SECTION } from './styles.ts'

export interface BatchLeadSectionProps {
  readonly leadSessionId?: string
  readonly leadChoice: 'current' | 'new'
  readonly activeLeadSessionId?: string
  readonly busy: boolean
  readonly onChoiceChange: (choice: 'current' | 'new') => void
}

export function BatchLeadSection({
  leadSessionId,
  leadChoice,
  activeLeadSessionId,
  busy,
  onChoiceChange,
}: BatchLeadSectionProps) {
  return (
    <section style={{ ...SECTION, gap: 8 }} data-batch-lead="">
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
        <strong style={{ fontSize: 12.5 }}>主管根选择</strong>
        {leadSessionId ? (
          <>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5 }}>
              <input type="radio" name="batch-lead-choice" data-batch-lead-current="" checked={leadChoice === 'current'} disabled={busy} onChange={() => onChoiceChange('current')} />
              使用当前主管根 <code>{leadSessionId.slice(0, 12)}…</code>
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5 }}>
              <input type="radio" name="batch-lead-choice" data-batch-lead-new="" checked={leadChoice === 'new'} disabled={busy} onChange={() => onChoiceChange('new')} />
              新建空白主管根
            </label>
          </>
        ) : (
          <span style={MUTED}>当前总控台尚未绑定主管根；确认时将新建一个空白官方主管根并开启团队。</span>
        )}
      </div>
      <div style={MUTED}>
        {activeLeadSessionId
          ? '只在已开启团队且空白的主管根上受理；若已有消息、成员或任务会阻止确认，不会复用到其他批次。'
          : '新建主管根会在确认时通过官方会话与原生团队服务创建；preview 不创建任何会话、任务或成员。'}
      </div>
    </section>
  )
}
