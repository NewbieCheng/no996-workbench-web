/**
 * 人设页顶栏「更多」下拉受控视图：知识库资料/归档/记忆入口、保存草稿与完整历史。
 * 菜单开关、保存与归档动作由入口注入。
 */
import type { ReactNode, RefObject } from 'react'
import { MoreHorizontal } from 'lucide-react'
import { Button } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { StudioAssetMenu } from '../../shared/StudioAssetMenu.tsx'
import type { VerifiedKnowledgeDoc } from '../types.ts'

export function PersonaMoreMenu(props: {
  readonly moreMenuOpen: boolean
  readonly moreMenuRef: RefObject<HTMLDivElement>
  readonly onToggle: () => void
  readonly extras: ReactNode
  readonly knowledgeDoc: VerifiedKnowledgeDoc | null
  readonly knowledgeMessage: string
  readonly onArchiveCreate: () => void
  readonly onArchiveUpdate?: (() => void) | undefined
  readonly memoryReceipt: { readonly proposalId: string; readonly status: string } | null
  readonly onOpenMemory: () => void
  readonly savingVersion: boolean
  readonly historyStatus: string
  readonly onSaveDraft: () => void
  readonly onOpenHistory: () => void
}) {
  const {
    moreMenuOpen, moreMenuRef, onToggle, extras, knowledgeDoc, knowledgeMessage,
    onArchiveCreate, onArchiveUpdate, memoryReceipt, onOpenMemory, savingVersion,
    historyStatus, onSaveDraft, onOpenHistory,
  } = props
  return (
    <div ref={moreMenuRef} className="persona-more-wrap">
      <Button
        variant="secondary"
        size="sm"
        aria-label="更多操作"
        aria-haspopup="menu"
        aria-expanded={moreMenuOpen}
        title="更多操作（知识库资料、归档与记忆、保存草稿、历史）"
        onClick={onToggle}
      >
        <MoreHorizontal size={15} strokeWidth={1.9} aria-hidden="true" />
      </Button>
      {moreMenuOpen ? (
        <div
          role="menu"
          aria-label="人设账号卡更多操作"
          className="persona-more-menu"
        >
          <div className="persona-more-menu__label">知识库资料与归档</div>
          {extras ? (
            <div className="persona-more-menu__extras">{extras}</div>
          ) : null}
          <div className="persona-more-menu__asset">
            <StudioAssetMenu
              knowledgeDoc={knowledgeDoc}
              knowledgeMessage={knowledgeMessage}
              onArchiveCreate={onArchiveCreate}
              onArchiveUpdate={onArchiveUpdate}
              memory={{
                receipt: memoryReceipt,
                onOpen: onOpenMemory,
              }}
            />
          </div>
          <div className="persona-more-menu__itemWrap">
            <Button
              variant="secondary"
              size="sm"
              role="menuitem"
              disabled={savingVersion || historyStatus !== 'ready'}
              title={
                historyStatus !== 'ready'
                  ? '当前未连接可用的业务存储，无法保存为历史版本'
                  : '保存为当前空间的创作草稿历史；不写入知识库或正式档案'
              }
              onClick={onSaveDraft}
            >
              <span>{savingVersion ? '保存中…' : '保存草稿'}</span>
            </Button>
          </div>
          <div className="persona-more-menu__divider" />
          <div className="persona-more-menu__itemWrap">
            <Button
              variant="secondary"
              size="sm"
              role="menuitem"
              onClick={onOpenHistory}
            >
              <span>查看完整历史</span>
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
