/** Static work definitions. No session IDs, state or simulated tasks. */
export type TeamArchitecture = 'quick' | 'parallel' | 'delivery' | 'multimedia'
export type TeamStep = { id: string; name: string; preset: string; after: string[]; duty: string }

const text = { id: 'text', name: '文案专员', preset: 'no996-text', duty: '撰写正文，交接标题、卖点和配图要求' }
const image = { id: 'image', name: '视觉专员', preset: 'no996-image', duty: '按授权素材制作配图，核验图片回执与附件' }
const video = { id: 'video', name: '视频剪辑师', preset: 'openfilm-video-editing', duty: '基于分镜与素材执行剪辑、字幕与动效，导出成片（调用视频创作台）' }

export const TEAM_ARCHITECTURES: Record<TeamArchitecture, { name: string; description: string; steps: TeamStep[] }> = {
  quick: {
    name: '快速创作', description: '单项任务，由一位专员完成',
    steps: [{ id: 'creator', name: '创作专员', preset: 'no996-text', after: [], duty: '按指令完成单项创作，直接交付结果' }],
  },
  parallel: {
    name: '图文协作', description: '文案与视觉并行，互相核对图文',
    steps: [{ ...text, after: [] }, { ...image, after: [] }],
  },
  delivery: {
    name: '完整交付', description: '先策划，再制作图文，最后独立审核',
    steps: [
      { id: 'planner', name: '策划专员', preset: 'no996-text', after: [], duty: '梳理受众、卖点和验收标准，交接制作方案' },
      { ...text, after: ['planner'] }, { ...image, after: ['planner'] },
      { id: 'review', name: '独立审核', preset: 'no996-review', after: ['text', 'image'], duty: '核对图文、附件及需求，列明通过项与返工项' },
    ],
  },
  multimedia: {
    name: '全案影音交付', description: '策划后并行图文与不加班剪辑，最后独立审核',
    steps: [
      { id: 'planner', name: '策划专员', preset: 'no996-text', after: [], duty: '梳理传播目标、脚本方向与验收标准，交接给图文与视频节点' },
      { ...text, after: ['planner'] },
      { ...image, after: ['planner'] },
      { ...video, after: ['planner'] },
      { id: 'review', name: '独立审核', preset: 'no996-review', after: ['text', 'image', 'video'], duty: '核对图文、成片、字幕与附件，列明通过项与返工项' },
    ],
  },
}
