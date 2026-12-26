/**
 * Left guidance pane for the default two-pane visual studios.
 *
 * Presentational only: the official conversation itself is opened in the
 * Host's split pane at the exact tracked session. This pane never draws
 * messages, a composer or a sender.
 */
import { ExternalLink, Square } from 'lucide-react'
import { Button, Checkbox, Pressable } from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { VisualTwoPaneCopy } from './config.ts'
import type { OfficialImageSessionController } from './useOfficialImageSession.ts'
import type { DemoGallery } from '../../../../../../../shared/demo-lingzhi.ts'
import { VisualDemoContext } from './VisualDemoContext.tsx'

export interface VisualChatPaneProps {
  readonly copy: VisualTwoPaneCopy
  readonly session: OfficialImageSessionController
  readonly entryAvailable: boolean
  readonly hasBoundSession: boolean
  readonly chatStateText: string
  readonly workflowStep: number
  readonly demo?: DemoGallery
  readonly demoWorkId?: string
  readonly onSelectDemoWork?: (workId: string) => void
  readonly onCollapse: () => void
  readonly onOpenLegacy: () => void
}

export function VisualChatPane({
  copy,
  session,
  entryAvailable,
  hasBoundSession,
  chatStateText,
  workflowStep,
  demo,
  demoWorkId,
  onSelectDemoWork,
  onCollapse,
  onOpenLegacy,
}: VisualChatPaneProps) {
  return (
    <aside className="vc-chat" aria-label="官方 AI 对话入口" data-vc-pane="chat">
      <div className="vc-kicker vc-chatKicker">
        <span className="vc-kickerNo">{copy.index}</span>
        <span className="vc-kickerText">官方 AI 对话</span>
        <span className="vc-pill">官方分屏</span>
        <Pressable
          type="button"
          className="vc-collapseToggle"
          data-vc-action="collapse-chat"
          onClick={onCollapse}
          title="收起对话引导，只看作品"
          aria-label="收起对话引导"
        >
          收起 <span aria-hidden="true">›</span>
        </Pressable>
      </div>
      <h2 className="vc-chatTitle">{hasBoundSession ? copy.boundTitle : copy.startTitle}</h2>
      {hasBoundSession ? (
        <p className="vc-chatLead is-compact">{copy.boundHint}</p>
      ) : (
        <p className="vc-chatLead">{copy.chatLead}</p>
      )}
      {demo && demo.works.length > 0 ? (
        <VisualDemoContext demo={demo} workId={demoWorkId ?? ''} onSelectWork={(workId) => onSelectDemoWork?.(workId)} />
      ) : null}
      {session.gateRequired ? (
        <div className="vc-rights">
          <Checkbox
            checked={session.confirmRights}
            data-vc-action="confirm-rights"
            onChange={(checked) => session.setConfirmRights(checked)}
            label={<span>我确认拥有或已获授权使用本次复刻的参考图（需在官方对话中上传为附件）。</span>}
          />
        </div>
      ) : null}
      <div className="vc-chatCard" data-vc-chat-card="">
        <p className="vc-cardLabel">{hasBoundSession ? '当前官方会话' : '开始创作'}</p>
        <div className="vc-chatState">
          <span
            className={`vc-dot is-${session.running ? 'running' : session.sessionId ? 'ready' : 'idle'}`}
            aria-hidden="true"
          />
          <span data-vc-session-state={session.running ? 'running' : session.sessionId ? 'bound' : 'idle'}>{chatStateText}</span>
        </div>
        {session.sessionId ? (
          <p className="vc-sessionId">已绑定官方会话 <code title={session.sessionId}>{session.sessionId.slice(0, 8)}…</code></p>
        ) : null}
        <div className="vc-chatActions">
          {!session.sessionId ? (
            <Button
              type="button"
              variant="primary"
              data-vc-action="start"
              onClick={session.startOrOpen}
              disabled={session.creating || !entryAvailable || (session.gateRequired && !session.confirmRights)}
              title={!entryAvailable ? '当前宿主未提供官方对话入口' : session.gateRequired && !session.confirmRights ? '请先勾选授权确认' : undefined}
            >
              {session.creating
                ? '正在创建官方会话…'
                : !entryAvailable
                  ? '当前宿主无官方对话入口'
                  : '开始官方对话'}
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              data-vc-action="open-dock"
              onClick={session.openDock}
              icon={<ExternalLink size={14} aria-hidden="true" />}
            >
              打开官方对话
            </Button>
          )}
          {session.sessionId && session.running ? (
            <Button
              type="button"
              variant="secondary"
              data-vc-action="cancel"
              onClick={session.cancelRun}
              icon={<Square size={12} aria-hidden="true" />}
            >
              取消本轮
            </Button>
          ) : null}
        </div>
        <p className="vc-fine" data-vc-chat-boundary="">
          对话输入、附件上传与工具调用都在官方对话分屏中进行；本页不自绘消息气泡、不另设输入框或发送器，只读取该会话真实返回并核验后的图片。
        </p>
      </div>
      {!entryAvailable ? (
        <p className="vc-message is-warning" role="status" data-vc-entry-missing="">
          当前宿主未提供打开官方对话分屏的入口：可先保留本页查看能力，但不会创建会话、直连模型或伪造图片。
        </p>
      ) : null}
      {!hasBoundSession ? (
        <div className="vc-example">
          <span className="vc-exampleLabel">可以这样说</span>
          <ul className="vc-tips">
            {copy.chatTips.map((tip) => <li key={tip}>{tip}</li>)}
          </ul>
        </div>
      ) : null}
      <ol className="vc-steps" aria-label="使用步骤">
        {copy.steps.map((step, index) => {
          const stepNo = index + 1
          const stateName = stepNo < workflowStep ? 'done' : stepNo === workflowStep ? 'current' : 'todo'
          return (
            <li
              key={step}
              className={`vc-step is-${stateName}`}
              data-vc-step={stepNo}
              data-vc-step-state={stateName}
              aria-current={stateName === 'current' ? 'step' : undefined}
            >
              <span className="vc-stepNo" aria-hidden="true">{`0${stepNo}`}</span>
              <span className="vc-stepText">{step}</span>
              {stateName === 'current' ? <span className="vc-stepHere">当前</span> : null}
            </li>
          )
        })}
      </ol>
      <div className="vc-chatFoot">
        <span>模型、订阅与生图能力由当前空间的官方会话与插件提供。</span>
        <div className="vc-legacyBlock">
          <span className="vc-legacyKicker">旧版入口</span>
          <Pressable type="button" className="vc-linkBtn" data-visual-open-legacy="" onClick={onOpenLegacy}>
            <span>{copy.legacyLabel}</span>
            <span className="vc-linkArrow" aria-hidden="true">↗</span>
          </Pressable>
          <span className="vc-legacyHint">{copy.legacyHint}</span>
        </div>
      </div>
    </aside>
  )
}
