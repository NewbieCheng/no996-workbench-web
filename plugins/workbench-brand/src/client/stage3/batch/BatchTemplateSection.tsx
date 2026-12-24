import { ShieldCheck } from 'lucide-react'
import { STUDIO_BATCH_TEMPLATES, type StudioBatchTemplateId } from '../../../../../../shared/studio-batch-templates.ts'
import { Input, Pressable, TextArea } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import { BTN, FIELD, MUTED, PILL, SECTION } from './styles.ts'

export interface BatchTemplateSectionProps {
  readonly templateTopic: string
  readonly templateDraftText: string
  readonly templateCriteria: string
  readonly templateApplied: StudioBatchTemplateId | null
  readonly busy: boolean
  readonly onTopicChange: (value: string) => void
  readonly onDraftTextChange: (value: string) => void
  readonly onCriteriaChange: (value: string) => void
  readonly onApply: (id: StudioBatchTemplateId) => void
}

export function BatchTemplateSection({
  templateTopic,
  templateDraftText,
  templateCriteria,
  templateApplied,
  busy,
  onTopicChange,
  onDraftTextChange,
  onCriteriaChange,
  onApply,
}: BatchTemplateSectionProps) {
  return (
    <section style={SECTION} data-batch-templates="">
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <strong style={{ fontSize: 12.5 }}>内置模板（只是多行起始计划，不是专属派工旁路）</strong>
        {templateApplied ? <span style={{ ...PILL }}>当前来自：{STUDIO_BATCH_TEMPLATES.find((item) => item.id === templateApplied)?.name}</span> : null}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 8 }}>
        <label style={FIELD}><span style={{ fontSize: 12, fontWeight: 600 }}>模板主题 / 需求</span>
          <Input data-batch-template-topic="" value={templateTopic} onChange={(event) => onTopicChange(event.currentTarget.value)} placeholder="例如：雨天通勤杯收纳" />
        </label>
        <label style={FIELD}><span style={{ fontSize: 12, fontWeight: 600 }}>待审草稿（仅「策划与独立审核」需要）</span>
          <TextArea style={{ minHeight: 38 }} rows={2} data-batch-template-draft="" value={templateDraftText} onChange={(event) => onDraftTextChange(event.currentTarget.value)} placeholder="填写需要独立核对的文字，不填则预览会显示必填缺口" />
        </label>
        <label style={FIELD}><span style={{ fontSize: 12, fontWeight: 600 }}>审核标准（可选）</span>
          <Input data-batch-template-criteria="" value={templateCriteria} onChange={(event) => onCriteriaChange(event.currentTarget.value)} placeholder="表达清楚、不夸大功效" />
        </label>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {STUDIO_BATCH_TEMPLATES.map((template) => (
          <Pressable key={template.id} style={BTN} data-batch-template={template.id} title={template.description} disabled={busy} onClick={() => onApply(template.id)}>
            <ShieldCheck size={13} /> {template.name}（{template.rowCount} 行）
          </Pressable>
        ))}
      </div>
      <div style={MUTED}>模板只展开为真实动作行；例如「策划与独立审核」展开为切入点、大纲、审核三行并预置依赖，图片生成、上传和发布不会出现在可确认批次中。</div>
    </section>
  )
}
