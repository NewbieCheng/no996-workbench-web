import type { StudioBatchRowInput } from './studio-batch.ts'

/**
 * The old quick/parallel/delivery names are kept as entry points, but each one
 * now expands to ordinary validated Skill-action rows in one batch plan. No
 * template has its own task creator, member launcher or prompt dispatcher.
 */
export type StudioBatchTemplateId = 'quick' | 'parallel' | 'delivery'

export interface StudioBatchTemplateBrief {
  readonly topic?: string
  readonly draftText?: string
  readonly criteria?: string
}

export interface StudioBatchTemplate {
  readonly id: StudioBatchTemplateId
  readonly name: string
  readonly description: string
  readonly rowCount: number
  readonly needs: readonly ('topic' | 'draftText')[]
}

export const STUDIO_BATCH_TEMPLATES: readonly StudioBatchTemplate[] = Object.freeze([
  Object.freeze({
    id: 'quick', name: '快速文案', rowCount: 1, needs: ['topic'] as const,
    description: '一行生成文案；同一批量确认后由一个文本成员完成。',
  }),
  Object.freeze({
    id: 'parallel', name: '并行双稿', rowCount: 2, needs: ['topic'] as const,
    description: '文案与产品细节文字方案互不依赖，共用一张官方任务板并行执行；不生成图片。',
  }),
  Object.freeze({
    id: 'delivery', name: '策划与独立审核', rowCount: 4, needs: ['topic', 'draftText'] as const,
    description: '切入点 → 文案与视觉文字方案 → 独立审核待审草稿；只产出文字，上传/发布不在此模板。',
  }),
])

function briefText(value: string | undefined, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

export function buildStudioBatchTemplate(
  id: StudioBatchTemplateId,
  brief: StudioBatchTemplateBrief = {},
): StudioBatchRowInput[] {
  const topic = briefText(brief.topic, 6000)
  const draftText = briefText(brief.draftText, 20000)
  const criteria = briefText(brief.criteria, 6000)
  if (id === 'quick') {
    return [{ rowId: 'creator', actionId: 'copy:generate', input: { topic } }]
  }
  if (id === 'parallel') {
    return [
      { rowId: 'text', actionId: 'copy:generate', input: { topic } },
      {
        rowId: 'image', actionId: 'product-images:plan',
        input: { subject: topic, compositionLabel: '产品细节文字方案', ...(topic ? { keepFeatures: topic } : {}) },
      },
    ]
  }
  if (id === 'delivery') {
    return [
      { rowId: 'planner', actionId: 'xiaohongshu:angles', input: { topic } },
      {
        rowId: 'text', actionId: 'copy:generate', dependsOn: ['planner'],
        input: { topic },
      },
      {
        rowId: 'image', actionId: 'product-images:plan', dependsOn: ['planner'],
        input: { subject: topic, compositionLabel: '产品细节文字方案', ...(topic ? { keepFeatures: topic } : {}) },
      },
      {
        rowId: 'review', actionId: 'copy:review', dependsOn: ['text', 'image'],
        input: { targetText: draftText, ...(criteria ? { criteria } : {}) },
      },
    ]
  }
  throw Error('UNKNOWN_BATCH_TEMPLATE：未知批量模板')
}
