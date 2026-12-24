import { StudioActionBar, StudioCloseButton, StudioFormField } from '../../shared/studio-ui.tsx'
import { Button, Input, TextArea } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  PERSONA_MEMORY_ENTITY_NAME_MAX,
  PERSONA_PROPOSAL_BODY_MAX,
  PERSONA_PROPOSAL_TITLE_MAX,
} from '../options.ts'
import type { MemoryEntityCandidate, MemoryProposalSummary } from '../types.ts'

export function PersonaMemoryPanelContent({
  uid,
  loadState,
  busy,
  entities,
  proposals,
  selectedEntityId,
  newEntityName,
  creating,
  submitting,
  loadError,
  createError,
  submitError,
  proposalTitle,
  proposalBody,
  selectedEntity,
  onLoad,
  onSelectEntity,
  onNewEntityNameChange,
  onCreateEntity,
  onProposalTitleChange,
  onProposalBodyChange,
  onCancel,
  onSubmit,
}: {
  readonly uid: string
  readonly loadState: 'idle' | 'loading' | 'loaded' | 'error'
  readonly busy: boolean
  readonly entities: readonly MemoryEntityCandidate[]
  readonly proposals: readonly MemoryProposalSummary[]
  readonly selectedEntityId: string
  readonly newEntityName: string
  readonly creating: boolean
  readonly submitting: boolean
  readonly loadError: string
  readonly createError: string
  readonly submitError: string
  readonly proposalTitle: string
  readonly proposalBody: string
  readonly selectedEntity: MemoryEntityCandidate | null
  readonly onLoad: () => void
  readonly onSelectEntity: (id: string) => void
  readonly onNewEntityNameChange: (value: string) => void
  readonly onCreateEntity: () => void
  readonly onProposalTitleChange: (value: string) => void
  readonly onProposalBodyChange: (value: string) => void
  readonly onCancel: () => void
  readonly onSubmit: () => void
}) {
  return (
    <section aria-label="生成记忆提案（待本人确认）" className="persona-memory-panel">
      <div className="persona-dialog-head">
        <h3 className="persona-dialog-title">生成记忆提案（待本人确认）</h3>
        <StudioCloseButton onClick={onCancel} label="关闭记忆提案面板" />
      </div>
      <p className="persona-dialog-copy persona-dialog-copy--plain">
        本面板只创建待确认提案。读取记忆库、登记新人设实体、提交提案都需要你逐步点击确认；不会自动审核、写入正式记忆或自动注入。
      </p>
      <div className="persona-memory-panel__load">
        <Button
          variant="outline"
          size="sm"
          className="persona-btn persona-btn--outline persona-btn--sm"
          data-memory-load
          disabled={busy}
          onClick={onLoad}
        >
          {loadState === 'loading'
            ? '正在读取记忆库…'
            : loadState === 'loaded'
              ? '重新读取记忆库人设实体'
              : '读取记忆库人设实体'}
        </Button>
        {loadState === 'loaded' ? (
          <span data-memory-load-summary className="persona-dialog-meta">
            已读取快照：{entities.length} 个可用人设实体；{proposals.length} 条已有提案（其中{' '}
            {proposals.filter((item) => item.status === 'pending').length} 条待确认）。
          </span>
        ) : (
          <span data-memory-load-summary className="persona-dialog-meta">
            {loadState === 'idle' ? '点击读取后才会访问记忆服务；打开面板不会读取或写入。' : ''}
          </span>
        )}
      </div>
      {loadError ? (
        <p role="alert" data-memory-error="load" className="persona-dialog-error">
          {loadError}
        </p>
      ) : null}
      {loadState === 'loaded' ? (
        <>
          <div data-memory-selected-entity={selectedEntityId}>
            <div className="persona-dialog-block__title">
              选择已有的人设实体（必须明确选择，不会自动选中）
            </div>
            {entities.length === 0 ? (
              <p data-memory-no-entities className="persona-dialog-note">
                当前记忆库没有可用的人设实体（或快照未包含可识别的人设实体）。如确认要登记，请使用下方的显式创建按钮。
              </p>
            ) : (
              <div role="group" aria-label="可用的人设实体" className="persona-memory-entities">
                {entities.map((entity) => {
                  const selected = entity.id === selectedEntityId
                  return (
                    <Button
                      key={entity.id}
                      variant={selected ? 'primary' : 'outline'}
                      size="sm"
                      className={`persona-memory-entities__item persona-btn persona-btn--sm ${selected ? 'persona-btn--primary' : 'persona-btn--outline'}`}
                      data-memory-entity-option={entity.id}
                      aria-pressed={selected}
                      disabled={busy}
                      onClick={() => onSelectEntity(entity.id)}
                    >
                      <span>{selected ? '已选择：' : '选择：'}{entity.name}（{entity.id}）</span>
                      {entity.description ? (
                        <span className="persona-memory-entities__desc"> · {entity.description}</span>
                      ) : null}
                    </Button>
                  )
                })}
              </div>
            )}
          </div>
          <div className="persona-memory-panel__create">
            <StudioFormField label="或登记新的人设实体（仅点击创建按钮时调用，不会自动创建）">
              <Input
                id={`${uid}-memory-entity-name`}
                className="persona-plain-input"
                containerClassName="persona-plain-field"
                inputClassName="persona-input"
                type="text"
                data-memory-new-entity-name
                aria-label="新建人设实体名称"
                value={newEntityName}
                maxLength={PERSONA_MEMORY_ENTITY_NAME_MAX}
                placeholder="人设实体名称"
                onChange={(event) => onNewEntityNameChange(event.currentTarget.value)}
              />
            </StudioFormField>
            <div>
              <Button
                variant="outline"
                size="sm"
                className="persona-btn persona-btn--outline persona-btn--sm"
                data-memory-create-entity
                disabled={busy}
                onClick={onCreateEntity}
              >
                {creating
                  ? '正在登记人设实体…'
                  : `创建人设实体「${newEntityName.trim() || '未命名'}」`}
              </Button>
            </div>
            {createError ? (
              <p role="alert" data-memory-error="entity" className="persona-dialog-error">
                {createError}
              </p>
            ) : null}
          </div>
        </>
      ) : null}
      <div className="persona-memory-panel__proposal">
        <StudioFormField label={`提案标题（可编辑，最多 ${PERSONA_PROPOSAL_TITLE_MAX} 字符）`}>
          <Input
            id={`${uid}-memory-proposal-title`}
            className="persona-plain-input"
            containerClassName="persona-plain-field"
            inputClassName="persona-input"
            type="text"
            data-memory-proposal-title-input
            aria-label="记忆提案标题"
            value={proposalTitle}
            maxLength={PERSONA_PROPOSAL_TITLE_MAX}
            onChange={(event) => onProposalTitleChange(event.currentTarget.value)}
          />
        </StudioFormField>
        <StudioFormField label="提案正文（预填自当前人设草稿，可编辑；只包含你填写/已选择的内容与来源说明）">
          <TextArea
            id={`${uid}-memory-proposal-body`}
            className="persona-plain-textarea"
            containerClassName="persona-plain-field"
            textareaClassName="persona-textarea persona-textarea--dialog"
            data-memory-proposal-body-input
            aria-label="记忆提案正文"
            value={proposalBody}
            maxLength={PERSONA_PROPOSAL_BODY_MAX}
            rows={12}
            onChange={(event) => onProposalBodyChange(event.currentTarget.value)}
          />
        </StudioFormField>
        <p className="persona-dialog-note">
          来源类型：manual（手动整理自当前人设草稿）。绑定人设实体：{' '}
          {selectedEntity
            ? `${selectedEntity.name}（${selectedEntity.id}）`
            : '尚未选择（需先读取并选择或显式创建）'}。
          {' '}隐私、范围与项目字段未由本页提供时，由记忆服务按接口默认值处理；本页不虚构这些值。
        </p>
        <p className="persona-dialog-note">
          点击「提交为待确认提案」后才会写入一条待确认提案；不会调用审核，不会写入正式记忆，也不会自动采用或注入。
        </p>
        {submitError ? (
          <p role="alert" data-memory-error="submit" className="persona-dialog-error">
            {submitError}
          </p>
        ) : null}
        <StudioActionBar className="persona-dialog-actions">
          <Button
            variant="outline"
            size="sm"
            className="persona-btn persona-btn--outline persona-btn--sm"
            data-memory-cancel
            disabled={busy}
            onClick={onCancel}
          >
            取消
          </Button>
          <Button
            variant="primary"
            size="sm"
            className="persona-btn persona-btn--primary persona-btn--sm"
            data-memory-submit
            disabled={busy || !selectedEntity}
            onClick={onSubmit}
          >
            {submitting ? '正在提交待确认提案…' : '提交为待确认提案'}
          </Button>
          {!selectedEntity ? (
            <span className="persona-dialog-meta">
              需先读取记忆库并明确选择或创建人设实体。
            </span>
          ) : null}
        </StudioActionBar>
      </div>
    </section>
  )
}
