import { useState } from 'react'
import { Check, Undo2 } from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import { REVIEW_ITEMS, REVIEW_NOTE, REVIEW_TASK_LEDE } from './data.ts'
import { findById } from './logic.ts'
import { DetailCard, LibraryFrame, ListCard, SelectRow } from './LibraryPages.tsx'
import { DetailMeta, OfflineHint, PixelAvatar, StatusPill } from './shared.tsx'

/**
 * UI-02 · 待我审核。左侧展示当前稿件摘录与可切换的审核列表，右侧展示审核意见、
 * 建议与退回/通过动作；两者都只调用 notify，明确不写回原稿、不改变真实审核状态。
 */
export function ReviewPage({ appearance, notify }: SuperPageProps) {
  const [selectedId, setSelectedId] = useState('copy-2')
  const item = findById(REVIEW_ITEMS, selectedId)

  return (
    <LibraryFrame page="review" appearance={appearance}>
      <ListCard
        eyebrow="业务复核 · 青柚气泡水上新"
        title="内容审核"
        lede={REVIEW_TASK_LEDE}
        action={<StatusPill tone="warn">{REVIEW_ITEMS.length} 项待复核 · 示例</StatusPill>}
        footNote="业务审核只针对内容成果，区别于工具权限审批；示例稿件与审核意见均为虚构数据。"
      >
        <div className="ui02-review-passage" aria-label="当前稿件摘录（示例）">
          <div className="ui02-review-passage-head">
            <span className="ui02-tag">{item.kind} · {item.version}</span>
            <small>来源：{item.source}</small>
          </div>
          <p>“{item.excerptBefore}<mark>{item.flagged}</mark>{item.excerptAfter}”</p>
          <small className="ui02-review-passage-note">划线处为示例规则提示的待核实表述，是否修改由人工判断。</small>
        </div>

        <div className="ui02-row-list" role="group" aria-label="待我审核的示例稿件">
          {REVIEW_ITEMS.map((entry) => (
            <SelectRow
              key={entry.id}
              id={entry.id}
              selected={entry.id === item.id}
              onSelect={() => setSelectedId(entry.id)}
              leading={<PixelAvatar person={entry.avatar} size={38} />}
              title={`${entry.title} · ${entry.version}`}
              subtitle={`${entry.fromRole} · ${entry.statusLabel}`}
              status={entry.id === item.id ? '当前查看' : entry.statusLabel}
              tone={entry.id === item.id ? 'accent' : 'warn'}
            />
          ))}
        </div>
      </ListCard>

      <DetailCard heading="审核意见" label="当前审核稿件意见">
        <div className="ui02-detail-status">
          <StatusPill tone="warn">{item.statusLabel} · 业务审核</StatusPill>
        </div>
        <DetailMeta
          rows={[
            { label: '当前选择', value: <b>{item.title} · {item.version}</b> },
            { label: '送审岗位', value: item.fromRole },
            { label: '来源', value: item.source },
          ]}
        />
        <div className="ui02-detail-block">
          <h4>问题说明</h4>
          <p className="ui02-review-note">{item.note}</p>
        </div>
        <div className="ui02-detail-block">
          <h4>修改建议</h4>
          <p className="ui02-review-suggestion">{item.suggestion}</p>
        </div>
        <div className="ui02-detail-block">
          <h4>流转记录（示例）</h4>
          <ol className="ui02-history">
            {item.history.map((entry) => <li key={entry}>{entry}</li>)}
          </ol>
        </div>
        <div className="ui02-detail-actions">
          <button
            type="button"
            className="ui02-btn ui02-btn-danger"
            onClick={() => notify(`仅预览：仅记录对「${item.title}」的退回修改意见（示例），不会写回原稿、通知成员或改变真实审核状态。`)}
          >
            <Undo2 size={14} aria-hidden="true" />退回修改
          </button>
          <button
            type="button"
            className="ui02-btn ui02-btn-primary"
            onClick={() => notify(`仅预览：「${item.title}」不会真正通过或存档，也未写入任何审核记录。`)}
          >
            <Check size={15} aria-hidden="true" />通过并存档
          </button>
        </div>
        <OfflineHint>{REVIEW_NOTE}</OfflineHint>
      </DetailCard>
    </LibraryFrame>
  )
}
