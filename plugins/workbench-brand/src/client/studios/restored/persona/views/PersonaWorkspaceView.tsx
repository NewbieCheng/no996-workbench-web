/**
 * 人设工作区受控视图：紧凑的非对称主工作区（左侧一句话介绍、AI 候选与引用，
 * 右侧档案核对）→ 底部次级工具（角色/模板目录、历史与归档入口）。
 * 历史打开时整页只显示历史。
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
import { PersonaReferenceTray } from './PersonaReferenceTray.tsx'
import { IconChevronDown } from '../components/icons.tsx'
import { StudioCandidateReview } from '../../shared/candidate/review.tsx'
import type { PersonaDocumentDraft, PersonaDraft } from '../types.ts'
import type { PersonaTargetHandler } from '../target-draft.ts'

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
  readonly onOpenHistory: () => void
  readonly history: Omit<StudioHistoryViewProps<PersonaDraft>, 'pageLabel' | 'pageId'>
  readonly documentDraft: PersonaDocumentDraft | null
  readonly archiveBusy: boolean
  readonly targetDisabled: boolean
  /** Another persona native-draft handoff is in flight; only target buttons wait. */
  readonly targetBusy?: boolean
  readonly onTarget?: PersonaTargetHandler
  readonly onNewDraft: () => void
  readonly onOpenArchive: () => void
  readonly onDocumentContentChange: (value: string) => void
  readonly intro: ComponentProps<typeof PersonaIntroCard>
  readonly candidateReview: Omit<ComponentProps<typeof StudioCandidateReview>, 'heading' | 'description'>
  readonly references: ComponentProps<typeof PersonaReferenceTray>
  readonly undo: {
    readonly canUndo: boolean
    readonly label: string
    readonly onUndo: () => void
  }
  readonly archiveCard: Omit<ComponentProps<typeof PersonaArchiveCard>, 'uid'>
}) {
  const {
    uid, templatePickerOpen, templateDrawerRef, currentPersonaTitle, filledIntroCount,
    onTemplateToggle, catalog, historyDetailOpen, onCloseHistory, onOpenHistory, history, documentDraft,
    archiveBusy, targetDisabled, targetBusy = false, onTarget, onNewDraft, onOpenArchive, onDocumentContentChange,
    intro, candidateReview, references, undo, archiveCard,
  } = props
  return (
    <div className="persona-page" data-redesign-page="persona" data-persona-view="home">
      {historyDetailOpen ? (
        <div className="persona-history-view" data-persona-history-view="">
          <div className="persona-history-view__head">
            <Button
              variant="secondary"
              size="sm"
              onClick={onCloseHistory}
            >
              ← 返回人设编辑
            </Button>
            <span className="persona-history-view__title">历史版本</span>
          </div>
          <StudioHistoryView
            {...history}
            pageId="persona"
            pageLabel="建立人设"
          />
        </div>
      ) : (
        <>
          <div className="persona-editor persona-workspace" data-persona-workspace="">
            {documentDraft ? (
              <>
                <PersonaDocumentDraftEditor
                  documentDraft={documentDraft}
                  archiveBusy={archiveBusy}
                  targetDisabled={targetDisabled}
                  targetBusy={targetBusy}
                  onTarget={onTarget}
                  onNewDraft={onNewDraft}
                  onOpenArchive={onOpenArchive}
                  onContentChange={onDocumentContentChange}
                />
                <PersonaReferenceTray {...references} />
              </>
            ) : (
              <div className="persona-editor-grid">
                <div className="persona-left-col">
                  <PersonaIntroCard {...intro} />
                  <StudioCandidateReview
                    heading="AI 字段候选"
                    description="AI 返回只进入这里，采用后才会改动本页草稿，并可撤销一次。只替换所选字段，其他手改字段保持不动；确认、归档与记忆提案仍需单独操作。"
                    {...candidateReview}
                  />
                  <PersonaReferenceTray {...references} />
                  <details className="persona-home__guide" open>
                    <summary>哪些信息需要我确认？</summary>
                    <p>先看职业身份和服务范围，再核对客户画像，特别是年龄、地区和合作金额。</p>
                    <p>AI 根据你的一句话推测的内容需要本人核实；所有结果只进入本页草稿与历史，不写入知识库或正式档案。</p>
                  </details>
                </div>
                <PersonaArchiveCard
                  uid={uid}
                  {...archiveCard}
                  targetDisabled={targetDisabled}
                  targetBusy={targetBusy}
                  onTarget={onTarget}
                  canUndo={undo.canUndo}
                  undoLabel={undo.label}
                  onUndo={undo.onUndo}
                />
              </div>
            )}
          </div>

          <section className="persona-tools" aria-label="角色、模板与版本工具">
            <header className="persona-tools__head">
              <div className="persona-tools__intro">
                <h3>角色、模板与版本</h3>
                <p>模板与正式角色来自当前知识库；保存版本、查看历史与归档都需要你单独操作，不会自动写入。</p>
              </div>
              {documentDraft ? null : (
                <div className="persona-tools__actions">
                  <Button
                    variant="secondary"
                    size="sm"
                    data-persona-save-version=""
                    disabled={history.saving || history.status !== 'ready'}
                    title={history.status !== 'ready'
                      ? '当前未连接可用的业务存储，无法保存为历史版本'
                      : '保存为当前空间的创作草稿历史；不写入知识库或正式档案'}
                    onClick={history.onSaveCurrent}
                  >
                    {history.saving ? '保存中…' : '保存当前版本'}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    data-persona-open-history=""
                    onClick={onOpenHistory}
                  >
                    历史版本
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    data-persona-open-archive=""
                    disabled={archiveBusy}
                    onClick={onOpenArchive}
                  >
                    归档到知识库…
                  </Button>
                </div>
              )}
            </header>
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
          </section>
        </>
      )}
    </div>
  )
}
