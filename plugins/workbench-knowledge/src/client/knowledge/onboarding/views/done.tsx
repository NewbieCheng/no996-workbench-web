import { Banner, Button, Chip } from '../../../../../../../shared/workbench-ui/client/ui'
import type { Tone } from '../../../../../../../shared/workbench-ui/client/ui'
import type { CopyFeedback } from '../../onboarding-model'
import { baseName, rootOf } from '../../onboarding-model'
import { IconCheckCircle, IconChat, LocationBar } from '../shared'

export function DoneView({
  info,
  fallbackRoot,
  readOnlyFallback,
  warning,
  actionError,
  acting,
  copyState,
  onCopy,
  onEnter,
  onChat,
  onOpenConversation,
}: {
  info: any
  fallbackRoot: string
  readOnlyFallback: boolean
  warning: string | null
  actionError: string | null
  acting: 'enter' | 'chat' | null
  copyState: CopyFeedback
  onCopy: (key: string, text: string) => void
  onEnter: () => void
  onChat: () => void
  onOpenConversation?: () => void
}) {
  const data = info && typeof info === 'object' ? info : {}
  const root = rootOf(data) || fallbackRoot || ''
  const rawName = typeof data.name === 'string' && data.name.trim() ? data.name.trim() : ''
  const name = rawName || baseName(root) || '当前知识库'
  const docsCount = typeof data.docsCount === 'number' && Number.isFinite(data.docsCount) ? data.docsCount : null
  const readOnly = data.readOnly === true || data.mode === 'readonly' || data.lockConflict === true || readOnlyFallback
  const indexing = data.indexing === true
  const statusText = indexing ? '正在索引' : readOnly ? '只读可用' : '索引已就绪'
  const statusTone: Tone = indexing ? 'accent' : readOnly ? 'warn' : 'ok'
  return (
    <div className="nkb-ob-done" data-nkb-onboarding-done="">
      <div className="nkb-ob-done__glyph" aria-hidden="true"><IconCheckCircle size={32} /></div>
      <h1 className="nkb-ob-done__title">知识库已就绪</h1>
      <p className="nkb-ob-done__lead">「{name}」{readOnly ? '已建立只读索引，可以检索并在对话中调用。' : '已完成初始化，可以检索并在对话中调用。'}</p>
      <dl className="nkb-ob-facts nkb-ob-facts--done">
        <div className="nkb-ob-fact">
          <dt>知识库名称</dt>
          <dd>{name}</dd>
        </div>
        <div className="nkb-ob-fact">
          <dt>已索引文档</dt>
          <dd className="nkb-ob-num">{docsCount !== null ? `${docsCount} 篇` : '—'}</dd>
        </div>
        <div className="nkb-ob-fact">
          <dt>索引状态</dt>
          <dd><Chip tone={statusTone}>{statusText}</Chip></dd>
        </div>
        <div className="nkb-ob-fact nkb-ob-fact--location">
          <dt>知识库位置</dt>
          <dd>
            <LocationBar root={root} copyKey="done-root" copyState={copyState} onCopy={onCopy} />
          </dd>
        </div>
      </dl>
      {readOnly ? (
        <Banner tone="warn" role="status" className="nkb-ob-done__note" data-nkb-ob-readonly-note="">
          当前为只读模式：可以检索并在对话中调用知识库内容，但不会修改、移动或删除原目录中的文件，也不会向原目录写入任何内容。
        </Banner>
      ) : null}
      {warning ? <Banner tone="warn" role="status">{warning}</Banner> : null}
      {actionError ? <Banner tone="error" role="alert">{actionError}</Banner> : null}
      <div className="nkb-ob-done__actions">
        <Button
          variant="primary"
          size="lg"
          onClick={onEnter}
          loading={acting === 'enter'}
          disabled={acting !== null}
          data-nkb-enter-library=""
        >进入知识库</Button>
        {onOpenConversation ? (
          <Button
            variant="outline"
            size="lg"
            icon={<IconChat size={16} />}
            onClick={onChat}
            loading={acting === 'chat'}
            disabled={acting !== null}
            data-nkb-enable-conversation=""
          >在对话中启用</Button>
        ) : null}
      </div>
    </div>
  )
}
