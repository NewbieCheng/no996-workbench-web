/**
 * Controlled reader for the selected history entry: version actions, preview
 * sections and provenance details. No storage or network access happens here.
 */
import { Check, Copy, Download, FileText, MessageSquare, RotateCcw, Trash2 } from 'lucide-react'
import { Button, IconButton } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { HistoryPreviewSection } from './preview.ts'
import {
  deliveryReadLabel,
  provenanceSource,
  sourceLabel,
  type StudioHistoryEntry,
} from './model.ts'
import type { StudioDelivery } from '../../../../../../../../shared/studio-delivery.ts'
import {
  studioConversationDisplayName,
  studioWorkDisplayName,
} from '../../../../../../../../shared/studio-work-label.ts'
import { historyEntrySummary, historyEntryTitle } from './format.ts'

export interface HistoryReaderProps<T> {
  readonly pageLabel: string
  readonly entry: StudioHistoryEntry<T>
  readonly preview: readonly HistoryPreviewSection[]
  readonly selectedDeliveryLive?: StudioDelivery
  readonly onRestore: (entry: StudioHistoryEntry<T>) => void
  readonly onDelete: (id: string) => void
  readonly onContinue?: (entry: StudioHistoryEntry<T>) => void
  readonly onReference?: (entry: StudioHistoryEntry<T>) => void
  readonly onAdopt?: (entry: StudioHistoryEntry<T>) => void
  readonly onExport?: (entry: StudioHistoryEntry<T>) => void
}

export function HistoryReader<T>({
  pageLabel,
  entry: selectedEntry,
  preview,
  selectedDeliveryLive,
  onRestore,
  onDelete,
  onContinue,
  onReference,
  onAdopt,
  onExport,
}: HistoryReaderProps<T>) {
  const deliveryMeta = selectedEntry.source?.delivery
  const execution = selectedEntry.source?.execution
  const displayTitle = historyEntryTitle(selectedEntry)
  const displaySummary = historyEntrySummary(selectedEntry)
  const readableWork = studioWorkDisplayName({ pageLabel, title: displayTitle })
  const conversationLabel = selectedEntry.source?.sessionId
    ? studioConversationDisplayName({
        pageLabel,
        title: displayTitle,
        execution: Boolean(selectedEntry.source.execution),
        taskRoot: Boolean(selectedEntry.source.delivery),
      }).label
    : null

  return (
    <article
      className="no996-history__reader"
      data-studio-history-detail={selectedEntry.id}
      data-studio-delivery-content={deliveryMeta?.id}
      data-history-conversation={conversationLabel ?? undefined}
      data-history-work-label={readableWork}
      aria-label={`${displayTitle} 详情`}
    >
      <header className="no996-history__readerHead">
        <div className="no996-history__topline">
          <div className="no996-history__eyebrow">
            <time
              dateTime={new Date(selectedEntry.savedAt).toISOString()}
              title={new Date(selectedEntry.savedAt).toLocaleString()}
            >
              {new Date(selectedEntry.savedAt).toLocaleString([], {
                month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
              })}
            </time>
            <span aria-hidden="true">·</span>
            <span>{pageLabel}</span>
            <span aria-hidden="true">·</span>
            <span>
              {deliveryReadLabel(selectedEntry, selectedDeliveryLive)}
            </span>
          </div>
          <div className="no996-history__actions wb-density-compact" aria-label="当前版本操作">
          {onContinue && selectedEntry.source?.sessionId ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onContinue(selectedEntry)}
              title="回到执行这次任务的原始会话继续沟通"
              data-history-action="continue"
            >
              <MessageSquare size={14} strokeWidth={1.8} aria-hidden="true" />
              <span>继续对话</span>
            </Button>
          ) : null}
          {onReference ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onReference(selectedEntry)}
              title="引用这条成果中的内容"
              data-history-action="reference"
            >
              <Copy size={14} strokeWidth={1.8} aria-hidden="true" />
              <span>引用结果</span>
            </Button>
          ) : null}
          {onExport ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onExport(selectedEntry)}
              title="把这条历史版本按当前可读内容下载为 Markdown；不修改当前草稿"
              data-history-action="export"
            >
              <Download size={14} strokeWidth={1.8} aria-hidden="true" />
              <span>导出记录</span>
            </Button>
          ) : null}
          {onAdopt ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => onAdopt(selectedEntry)}
              title="采用这条历史版本为新版，旧版本仍保留"
              data-history-action="adopt"
            >
              <Check size={14} strokeWidth={2} aria-hidden="true" />
              <span>采用为新版</span>
            </Button>
          ) : null}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onRestore(selectedEntry)}
            title="恢复为当前页面的创作副本，不修改原历史版本"
            data-history-action="restore"
          >
            <RotateCcw size={13} strokeWidth={1.8} aria-hidden="true" />
            <span>恢复到创作</span>
          </Button>
          <IconButton tone="danger"
            data-history-action="delete"
            label="删除历史记录"
            icon={<Trash2 size={14} strokeWidth={1.8} aria-hidden="true" />}
            size="sm"
            title="删除这条历史记录"
            onClick={() => onDelete(selectedEntry.id)}
          />
          </div>
        </div>
        <div className="no996-history__heading">
          <h2 className="no996-history__title">{displayTitle}</h2>
          {displaySummary ? <p className="no996-history__summary">{displaySummary}</p> : null}
        </div>
      </header>

      <div className="no996-history__rule" aria-hidden="true" />

      <div className="no996-history__readerBody">
        {preview.length > 0 ? preview.map((section) => (
          <section
            key={section.id}
            className="no996-history__section"
            data-history-section={section.id}
            data-tone={section.tone ?? 'default'}
          >
            <h3 className="no996-history__sectionLabel">{section.label}</h3>
            {section.kind === 'text' ? (
              <p className="no996-history__text">{section.text}</p>
            ) : null}
            {section.kind === 'fields' && section.fields?.length ? (
              <dl className="no996-history__fields">
                {section.fields.map((field, index) => (
                  <div className="no996-history__field" key={`${field.label}-${index}`}>
                    <dt>{field.label}</dt>
                    <dd>{field.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {section.kind === 'article' && section.blocks?.length ? (
              <div className="no996-history__article">
                {section.blocks.map((block, index) => (
                  <article className="no996-history__block" key={`${block.title ?? 'block'}-${index}`}>
                    {block.title ? <h4 className="no996-history__blockTitle">{block.title}</h4> : null}
                    {block.subtitle ? <p className="no996-history__blockSubtitle">{block.subtitle}</p> : null}
                    {block.paragraphs?.map((paragraph, pIndex) => (
                      <p className="no996-history__blockText" key={`${index}-p-${pIndex}`}>{paragraph}</p>
                    ))}
                    {block.fields?.length ? (
                      <dl className="no996-history__blockFields">
                        {block.fields.map((field, fIndex) => (
                          <div className="no996-history__blockField" key={`${field.label}-${fIndex}`}>
                            <dt>{field.label}</dt>
                            <dd>{field.value}</dd>
                          </div>
                        ))}
                      </dl>
                    ) : null}
                  </article>
                ))}
              </div>
            ) : null}
            {section.kind === 'items' && section.items?.length ? (
              <ol className="no996-history__items no996-history__sections" data-tone={section.tone ?? 'default'}>
                {section.items.map((item, index) => (
                  <li className="no996-history__itemRow" key={`${item.text.slice(0, 22)}-${index}`}>
                    <span className="no996-history__itemIndex" aria-hidden="true">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className="no996-history__itemBody">
                      <span className="no996-history__itemText">{item.text}</span>
                      {item.detail ? <span className="no996-history__itemDetail">{item.detail}</span> : null}
                    </div>
                  </li>
                ))}
              </ol>
            ) : null}
          </section>
        )) : (
          <div className="no996-history__empty">
            <span className="no996-history__emptyIcon" aria-hidden="true"><FileText size={18} strokeWidth={1.7} /></span>
            <strong>这条历史版本暂无可读内容</strong>
            <span>仍可恢复到创作页继续编辑，或删除后重新保存版本。</span>
          </div>
        )}

        <details className="no996-history__details" data-studio-history-provenance="">
          <summary>生成来源与版本信息</summary>
          <dl className="no996-history__provenance">
            <div><dt>保存时间</dt><dd>{new Date(selectedEntry.savedAt).toLocaleString()}</dd></div>
            <div><dt>版本修订</dt><dd>修订 {selectedEntry.revision ?? '—'}</dd></div>
            <div><dt>来源</dt><dd>{provenanceSource(selectedEntry.source)}</dd></div>
            {selectedEntry.source?.sessionId ? (
              <div>
                <dt>原始会话</dt>
                <dd title={`本作对话标识：${selectedEntry.source.sessionId}`}>
                  {conversationLabel}
                  {selectedEntry.source.turn !== undefined ? ` · 第 ${selectedEntry.source.turn} 轮` : ''}
                </dd>
              </div>
            ) : null}
            {deliveryMeta?.memberName ? (
              <div><dt>执行成员</dt><dd>{deliveryMeta.memberName}</dd></div>
            ) : null}
            {deliveryMeta?.taskId ? (
              <div><dt>对应任务</dt><dd>{deliveryMeta.taskId}</dd></div>
            ) : null}
            {execution ? (
              <>
                <div><dt>执行预设</dt><dd>{execution.presetId ?? '默认预设'}</dd></div>
                <div><dt>动作标识</dt><dd>{execution.actionId}</dd></div>
                <div>
                  <dt>技能版本</dt>
                  <dd>{execution.skill}@{execution.version}</dd>
                </div>
                {execution.model ? (
                  <div><dt>执行模型</dt><dd>{execution.model.provider} / {execution.model.model}</dd></div>
                ) : null}
                {execution.contentHash ? (
                  <div><dt>内容校验</dt><dd>{execution.contentHash.slice(0, 12)}…</dd></div>
                ) : null}
              </>
            ) : null}
            {selectedEntry.source?.batch ? (
              <div>
                <dt>批量任务</dt>
                <dd>{selectedEntry.source.batch.rowId} · {selectedEntry.source.batch.taskId}</dd>
              </div>
            ) : null}
          </dl>
        </details>
      </div>
    </article>
  )
}
