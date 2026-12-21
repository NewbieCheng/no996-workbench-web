/**
 * Official Conversation host for the dock's own `no996.chat.host` slot.
 *
 * This mirrors the published embedded-host sequence from
 * `@deepseek-ai/dsh-client-ui-subagent`'s `ConversationSlotPanel`:
 * it reads the Session-bound snapshot only to derive the official
 * `conversation.content` Factory inputs (`variant: 'embedded'`, phase, hero)
 * and passes the official `conversation.session` fixed to the Chat view.
 * It does not render messages, the composer, attachments, tool cards, or
 * approvals itself; all of that is the official Factory's own output.
 */
import type { ConversationViewsProps } from '@deepseek-ai/dsh-client-ui-conversation/client'
import type { ConversationSnapshot } from '@deepseek-ai/dsh-client-ui-conversation/client'
import type { SessionListState, SessionSnapshot } from '@deepseek-ai/dsh-api-session-controller/client'
import type { ChatConversationHostProps } from './contract.ts'

/** Keep the sidebar chat on the requested official view (`chat` or `trajectory`). */
function ChatConversationView(props: ConversationViewsProps) {
  return <>{props.renderSlot('conversation.session', { view: 'chat' })}</>
}

function TrajectoryConversationView(props: ConversationViewsProps) {
  return <>{props.renderSlot('conversation.session', { view: 'trajectory' })}</>
}

export function ChatConversationHost(props: ChatConversationHostProps) {
  const {
    sessionId, useSession, useConversation, useSessions, renderFactorySlot, openWorkspace,
    view = 'chat',
  } = props
  const session = useSession((value: SessionSnapshot) => value)
  const conversation = useConversation((value: ConversationSnapshot) => value)
  const active = conversation.activeTargets.size > 0
    || (!session.blank && !session.awaitingFirstTurn)
    || session.running
  const shellPhase = active ? 'active' : session.promptAttempted ? 'engaging' : 'blank'
  const summaryBlank = useSessions((state: SessionListState) => state.byId[sessionId]?.blank)
  const settling = shellPhase === 'blank' && session.openState === 'loading' && summaryBlank !== true
  const hero = shellPhase === 'blank' && (session.openState === 'open' || summaryBlank === true)
  const phase = settling ? 'settling' : hero ? 'hero' : 'active'
  return renderFactorySlot('conversation.content', {
    variant: 'embedded',
    phase,
    hero,
    onWorkspaceSelected: openWorkspace,
  }, {
    slots: { views: view === 'trajectory' ? TrajectoryConversationView : ChatConversationView },
  })
}
