import { Trash2 } from 'lucide-react'
import {
  Checkbox,
  Input,
  Pressable,
  Select,
  TextArea,
} from '../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  ACTION_BY_ID,
  AI_ACTIONS,
  fieldLabel,
  isLongField,
  pageName,
  type DraftRow,
  type PreviewRowMetadata,
} from './model.ts'
import { BTN, FIELD, MUTED, PILL } from './styles.ts'

export interface BatchDraftRowCardProps {
  readonly row: DraftRow
  readonly index: number
  readonly rows: readonly DraftRow[]
  readonly metadata?: PreviewRowMetadata
  readonly busy: boolean
  readonly onUpdateRow: (rowId: string, patch: Partial<DraftRow>) => void
  readonly onChangeAction: (rowId: string, actionId: string) => void
  readonly onRemoveRow: (rowId: string) => void
  readonly onToggleDependency: (rowId: string, dep: string, checked: boolean) => void
}

export function BatchDraftRowCard({
  row,
  index,
  rows,
  metadata,
  busy,
  onUpdateRow,
  onChangeAction,
  onRemoveRow,
  onToggleDependency,
}: BatchDraftRowCardProps) {
  const action = ACTION_BY_ID.get(row.actionId)
  const required = action?.required ?? []
  const optional = action ? action.inputs.filter((key) => !required.includes(key)) : []
  const dependencies = rows.filter((other) => other.rowId !== row.rowId)
  return (
    <article data-batch-row={row.rowId} style={{ border: '1px solid var(--s3-border)', borderRadius: 12, padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <strong style={{ fontSize: 12.5 }}>第 {index + 1} 行</strong>
        <span style={{ ...PILL }} data-batch-row-id="">{row.rowId}</span>
        <div style={{ ...FIELD, flex: '1 1 260px' }}>
          <span style={{ fontSize: 11.5, ...MUTED }}>真实动作（Skill 绑定）</span>
          <Select
            value={row.actionId}
            options={AI_ACTIONS.map((item) => ({
              value: item.actionId,
              label: `${pageName(item.pageId)} · ${item.label}（${item.actionId}）`,
            }))}
            onChange={(value) => onChangeAction(row.rowId, value)}
            ariaLabel={`第 ${index + 1} 行真实动作（Skill 绑定）`}
            disabled={busy}
            variant="field"
            triggerData={{ 'data-batch-action': row.rowId }}
          />
        </div>
        <Pressable style={{ ...BTN, color: rows.length <= 1 ? 'var(--s3-ink-2)' : '#9c2f1c' }} data-batch-remove={row.rowId} disabled={rows.length <= 1 || busy} onClick={() => onRemoveRow(row.rowId)} title={rows.length <= 1 ? '至少保留一行' : '删除此行'}>
          <Trash2 size={13} /> 删除
        </Pressable>
      </div>
      <div style={{ ...MUTED, display: 'flex', flexWrap: 'wrap', gap: 7, alignItems: 'center' }}>
        <span>目标页 {action ? pageName(action.pageId) : '—'}</span>
        {action ? <span>目标页动作 {action.actionId}</span> : null}
        {metadata ? (
          <>
            <span data-batch-row-route={row.rowId} data-batch-row-valid={metadata.valid ? 'true' : 'false'}>
              Skill {metadata.skill?.name ?? '—'}@{metadata.skill?.version ?? '—'} · 预设 {metadata.resolvedPresetId ?? '未解析'}{metadata.capability ? ` · 能力 ${metadata.capability}` : ''}
            </span>
            <span style={{ ...PILL, color: metadata.valid ? '#14603f' : '#9c2f1c', borderColor: metadata.valid ? '#14603f' : '#9c2f1c' }}>{metadata.valid ? '预览通过' : '有缺口'}</span>
          </>
        ) : null}
      </div>
      {action ? (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 8 }}>
            {required.map((key) => {
              const long = isLongField(key)
              const common = {
                'data-batch-field': `${row.rowId}:${key}`,
                value: row.fields[key] ?? '',
                disabled: busy,
                placeholder: `必填：${fieldLabel(key)}`,
                onChange: (event: any) => onUpdateRow(row.rowId, { fields: { ...row.fields, [key]: event.currentTarget.value } }),
              }
              return (
                <label key={key} style={FIELD}>
                  <span style={{ fontSize: 11.5, fontWeight: 600 }}>{fieldLabel(key)} <span style={{ color: '#9c2f1c' }}>*</span></span>
                  {long
                    ? <TextArea {...common} rows={2} style={{ minHeight: 46 }} />
                    : <Input {...common} />}
                </label>
              )
            })}
          </div>
          <details data-batch-more={row.rowId}>
            <summary style={{ cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>更多设置（可选参数 {optional.length} · 补充要求 · 依赖 · 授权引用 · 目标）</summary>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
              {optional.length ? (
                <details data-batch-optional-fields={row.rowId}>
                  <summary style={{ cursor: 'pointer', fontSize: 12, ...MUTED }}>可选动作参数（{optional.length}）</summary>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 8, marginTop: 7 }}>
                    {optional.map((key) => (
                      <label key={key} style={FIELD}>
                        <span style={{ fontSize: 11.5, ...MUTED }}>{fieldLabel(key)}</span>
                        <Input data-batch-field={`${row.rowId}:${key}`} value={row.fields[key] ?? ''} disabled={busy} onChange={(event) => onUpdateRow(row.rowId, { fields: { ...row.fields, [key]: event.currentTarget.value } })} />
                      </label>
                    ))}
                  </div>
                </details>
              ) : null}
              <label style={FIELD}>
                <span style={{ fontSize: 11.5, fontWeight: 600 }}>补充要求（不替代动作参数，不包含引用正文；最多 2000 字）</span>
                <TextArea style={{ minHeight: 46 }} rows={2} data-batch-instruction={row.rowId} value={row.instruction} disabled={busy} onChange={(event) => onUpdateRow(row.rowId, { instruction: event.currentTarget.value })} placeholder="例如：重点说明杯盖拆洗步骤，不承诺未验证功效" />
              </label>
              <div style={FIELD}>
                <span style={{ fontSize: 11.5, fontWeight: 600 }}>依赖行（必须完成后才能通过官方交接解锁本行）</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {dependencies.length === 0 ? <span style={MUTED}>当前没有其他行；添加更多行后可设置依赖。</span> : dependencies.map((other) => (
                    <Checkbox
                      key={other.rowId}
                      data-batch-depends={`${row.rowId}:${other.rowId}`}
                      checked={row.dependsOn.includes(other.rowId)}
                      disabled={busy}
                      onChange={(checked) => onToggleDependency(row.rowId, other.rowId, checked)}
                      label={<span style={{ fontSize: 12 }}>{other.rowId} · {ACTION_BY_ID.get(other.actionId)?.label ?? other.actionId}</span>}
                      containerClassName="no996-batch-dep"
                    />
                  ))}
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 8 }}>
                <label style={FIELD}>
                  <span style={{ fontSize: 11.5, fontWeight: 600 }}>目标项目 ID（可选）</span>
                  <Input data-batch-target-project={row.rowId} value={row.targetProjectId} disabled={busy} onChange={(event) => onUpdateRow(row.rowId, { targetProjectId: event.currentTarget.value })} placeholder="留空则目标页使用默认项目" />
                </label>
                <label style={FIELD}>
                  <span style={{ fontSize: 11.5, fontWeight: 600 }}>目标交付引用（可选）</span>
                  <Input data-batch-target-ref={row.rowId} value={row.targetDeliverable} disabled={busy} onChange={(event) => onUpdateRow(row.rowId, { targetDeliverable: event.currentTarget.value })} />
                </label>
              </div>
              <label style={FIELD}>
                <span style={{ fontSize: 11.5, fontWeight: 600 }}>授权引用 JSON（可选；仅产品/人设或已核验知识库资料）</span>
                <TextArea style={{ fontFamily: 'ui-monospace, monospace', fontSize: 11.5, minHeight: 46 }} rows={2} data-batch-refs={row.rowId} value={row.refsText} disabled={busy} onChange={(event) => onUpdateRow(row.rowId, { refsText: event.currentTarget.value })} placeholder='例如：[{"kind":"product","id":"p1","label":"通勤杯","version":"v1"}]；资料引用还须带 sourceRel、contentHash、content 且 id 必须为 knowledge:来源路径' />
              </label>
            </div>
          </details>
        </>
      ) : null}
      {metadata && !metadata.valid && metadata.issues.length ? (
        <ul style={{ margin: 0, padding: '0 0 0 18px', color: '#9c2f1c', fontSize: 12 }}>
          {metadata.issues.map((issue, issueIndex) => <li key={issueIndex}>{issue.message}</li>)}
        </ul>
      ) : null}
    </article>
  )
}
