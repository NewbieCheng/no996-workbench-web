/**
 * 人设工作区受控视图：模板抽屉、历史视图或三组页签编辑区。
 * 只做组合与展示，所有状态和写动作归入口与业务 Hook。
 */
import type { ComponentProps, RefObject } from 'react'
import {
  StudioHistoryView,
  type StudioHistoryViewProps,
} from '../../shared/history.tsx'
import { Button } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { PersonaArchiveCard } from './PersonaArchiveCard.tsx'
import { PersonaDocumentDraftEditor } from './PersonaDocumentDraftEditor.tsx'
import { PersonaIntroCard } from './PersonaIntroCard.tsx'
import { PersonaKnowledgeCatalog } from './PersonaKnowledgeCatalog.tsx'
import { IconChevronDown } from '../components/icons.tsx'
import type { PersonaDocumentDraft, PersonaDraft } from '../types.ts'

export function PersonaWorkspaceView(props: {
  readonly uid: string
  readonly templatePickerOpen: boolean
  readonly templateDrawerRef: RefObject<HTMLDetailsElement>
  readonly currentPersonaTitle: string
  readonly filledIntroCount: number
  readonly onTemplateToggle: (open: boolean) => void
  readonly catalog: ComponentProps<typeof PersonaKnowledgeCatalog>
  readonly historyDetailOpen: boolean
  readonly onCloseHistory: () => void
  readonly history: Omit<StudioHistoryViewProps<PersonaDraft>, 'pageLabel'>
  readonly documentDraft: PersonaDocumentDraft | null
  readonly archiveBusy: boolean
  readonly onNewDraft: () => void
  readonly onOpenArchive: () => void
  readonly onDocumentContentChange: (value: string) => void
  readonly intro: ComponentProps<typeof PersonaIntroCard>
  readonly archiveCard: Omit<ComponentProps<typeof PersonaArchiveCard>, 'uid'>
}) {
  const {
    uid, templatePickerOpen, templateDrawerRef, currentPersonaTitle, filledIntroCount,
    onTemplateToggle, catalog, historyDetailOpen, onCloseHistory, history, documentDraft,
    archiveBusy, onNewDraft, onOpenArchive, onDocumentContentChange, intro, archiveCard,
  } = props
  return (
    <div className="persona-page" data-redesign-page="persona" data-persona-view="home">
      <details
        id={`${uid}-templates`}
        ref={templateDrawerRef}
        className="persona-template-drawer"
        data-persona-template-drawer=""
        open={templatePickerOpen}
        onToggle={(event) => onTemplateToggle(event.currentTarget.open)}
      >
        <summary className="persona-template-drawer__summary">
          <span className="persona-template-drawer__title">人设角色与模板（来自当前知识库）</span>
          <span className="persona-template-drawer__meta">
            当前：{currentPersonaTitle}
          </span>
          <span className="persona-template-drawer__progress">
            档案已填写 {filledIntroCount}/12 项
          </span>
          <IconChevronDown size={16} className="persona-template-drawer__chevron" />
        </summary>
        <div className="persona-template-drawer__body">
          <PersonaKnowledgeCatalog {...catalog} />
        </div>
      </details>

      {historyDetailOpen ? (
        <div className="persona-history-view" data-persona-history-view="">
          <div className="persona-history-view__head">
            <Button
              variant="outline"
              size="sm"
              className="persona-btn persona-btn--outline persona-btn--sm"
              onClick={onCloseHistory}
            >
              ← 返回人设编辑
            </Button>
            <span className="persona-history-view__title">历史版本</span>
          </div>
          <StudioHistoryView
            pageLabel="建立人设"
            {...history}
          />
        </div>
      ) : (
        <div className="persona-editor persona-workspace" data-persona-workspace="">
          {documentDraft ? (
            <PersonaDocumentDraftEditor
              documentDraft={documentDraft}
              archiveBusy={archiveBusy}
              onNewDraft={onNewDraft}
              onOpenArchive={onOpenArchive}
              onContentChange={onDocumentContentChange}
            />
          ) : (
            <div className="persona-editor-grid">
              <div className="persona-left-col">
                <PersonaIntroCard {...intro} />
                <details className="persona-home__guide" open>
                  <summary>哪些信息需要我确认？</summary>
                  <p>先看职业身份和服务范围，再核对客户画像，特别是年龄、地区和合作金额。</p>
                  <p>AI 根据你的一句话推测的内容需要本人核实；所有结果只进入本页草稿与历史，不写入知识库或正式档案。</p>
                </details>
              </div>
              <PersonaArchiveCard uid={uid} {...archiveCard} />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
