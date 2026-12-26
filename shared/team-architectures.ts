/** Static work definitions. No session IDs, state or simulated tasks. */
import type { StudioBatchTemplateId } from './studio-batch-templates.ts'
export type TeamArchitecture = StudioBatchTemplateId
export type TeamStep = { id: string; name: string; preset: string; after: string[]; duty: string }

const text = { id: 'text', name: '文案专员', preset: 'no996-text', duty: '撰写正文，交接标题、卖点和配图要求' }
const image = { id: 'image', name: '视觉专员', preset: 'no996-text', duty: '撰写产品图文字方案，说明构图和产品细节，不生成图片' }

export const TEAM_ARCHITECTURES: Record<TeamArchitecture, { name: string; description: string; steps: TeamStep[] }> = {
  quick: {
    name: '快速创作', description: '由一位专员完成文本创作',
    steps: [{ id: 'creator', name: '文本创作', preset: 'no996-text', after: [], duty: '按指令撰写并交付文案' }],
  },
  parallel: {
    name: '图文协作', description: '并行撰写文案和产品图文字方案，不生成图片',
    steps: [{ ...text, after: [] }, { ...image, after: [] }],
  },
  delivery: {
    name: '完整交付', description: '先策划，再撰写文案和产品图文字方案，最后独立审核',
    steps: [
      { id: 'planner', name: '策划专员', preset: 'no996-text', after: [], duty: '梳理受众、卖点和验收标准，交接制作方案' },
      { ...text, after: ['planner'] }, { ...image, after: ['planner'] },
      { id: 'review', name: '独立审核', preset: 'no996-review', after: ['text', 'image'], duty: '核对文案、文字方案及需求，列明通过项与返工项' },
    ],
  },
}
