/**
 * 产品中心展示层派生规则：从唯一草稿/分析状态计算标题、摘要、档案状态与
 * 阶段成果卡数据。纯函数，不依赖 React/DOM 或宿主，不保存第二份状态。
 */
import { formatSellingPoints } from '../../pages/foundation-model.ts'
import type { StudioReference } from '../../types.ts'
import {
  ARTIFACT_TITLES,
} from './options.ts'
import type { ProductArtifact } from './artifacts.ts'
import {
  clampText,
  filledPointCount,
} from './model.ts'
import type { SellingPointsStatus } from './model.ts'
import type {
  AnalysisStep,
  ProductAnalysisState,
  ProductArtifactKey,
  ProductHubForm,
  ProductListRow,
} from './types.ts'
import type { ProductStageSummary } from './summary-cards.tsx'

export type RunPhase = 'idle' | 'running' | 'pending' | 'completed' | 'cancelled' | 'error'

export interface ProfileState {
  readonly tone: 'ok' | 'draft' | 'warn' | 'empty'
  readonly label: string
  readonly confirmedStages: number
  readonly pointsFilled: number
}

export interface StageSummaryHandlers {
  readonly onExport: (key: ProductArtifactKey) => void
  readonly onArchive: (mode: 'create' | 'update', target: ProductArtifactKey) => void
}

export function excerptOf(raw: string, fallback: string): string {
  const line = raw
    .split(/\r?\n/)
    .map((item) => item.replace(/^[\s#>*_`~-]+/, '').trim())
    .find(Boolean)
  if (!line) return fallback
  return line.length > 92 ? `${line.slice(0, 92)}…` : line
}

export function runPrefixOf(runState: RunPhase): string {
  return runState === 'running'
    ? '正在执行：'
    : runState === 'pending'
      ? '处理中：'
      : runState === 'completed'
        ? '待确认：'
        : runState === 'cancelled'
          ? '已取消：'
          : runState === 'error'
            ? '未完成：'
            : ''
}

export function buildDraftSummaryText(
  form: ProductHubForm,
  analysis: ProductAnalysisState,
  pointsStatus: SellingPointsStatus,
  verifiedRel: string,
): string {
  const base = [
    `产品名称：${form.name || '（未填）'}`,
    form.intro?.trim() ? `产品介绍：${form.intro.trim()}` : '',
    `核心卖点（${pointsStatus.label}）：\n${formatSellingPoints(form.sellingPoints)}`,
    form.specs ? `规格：${form.specs}` : '',
    form.price ? `价格口径：${form.price}` : '',
    form.certificates ? `证书 / 资质：${form.certificates}` : '',
    verifiedRel ? `已验证知识库母文档：${verifiedRel}` : '',
    form.materialRefIds.length > 0 ? `草稿引用素材 ID：${form.materialRefIds.join('、')}` : '',
  ].filter(Boolean).join('\n')
  const stageDocs = [
    analysis.knowledge?.content.trim()
      ? `【产品知识母文档${analysis.knowledge.confirmed ? '（已确认）' : '（待确认）'}】\n${analysis.knowledge.content.trim()}`
      : '',
    analysis.insights?.content.trim()
      ? `【用户画像与消费场景${analysis.insights.confirmed ? '（已确认）' : '（待确认）'}】\n${analysis.insights.content.trim()}`
      : '',
  ].filter(Boolean).join('\n\n')
  return clampText([base, stageDocs].filter(Boolean).join('\n\n'), 18000)
}

export function profileStateOf(
  analysis: ProductAnalysisState,
  pointsStatus: SellingPointsStatus,
  confirmedStages: number,
  pointsFilled: number,
): ProfileState {
  const needsReview = Boolean(
    analysis.knowledge?.stale
    || analysis.insights?.stale
    || pointsStatus.state === 'stale'
    || pointsStatus.state === 'review',
  )
  const tone: ProfileState['tone'] = pointsStatus.state === 'confirmed'
    ? 'ok'
    : needsReview
      ? 'warn'
      : (analysis.knowledge || analysis.insights || confirmedStages > 0 || pointsFilled > 0)
        ? 'draft'
        : 'empty'
  const label = pointsStatus.state === 'confirmed'
    ? '三步分析已确认'
    : needsReview
      ? (pointsStatus.state === 'stale' || analysis.knowledge?.stale || analysis.insights?.stale
          ? '上游已更新 · 待复核'
          : '卖点待复核')
      : confirmedStages > 0
        ? `已确认 ${confirmedStages}/3 阶段`
        : (analysis.knowledge || analysis.insights || pointsFilled > 0)
          ? '分析待确认'
          : '草稿待填写'
  return { tone, label, confirmedStages, pointsFilled }
}

function truncateSnippet(raw: string, limit: number): string {
  return raw.length > limit ? `${raw.slice(0, limit)}…` : raw
}

export function materialSourceTextOf(
  materialRefList: readonly StudioReference[],
  materialRefIds: readonly string[],
): string {
  return materialRefList.length > 0
    ? materialRefList.map((ref) => `${ref.label}${ref.version ? `（${ref.version}）` : ''}`).join('、')
    : materialRefIds.length > 0
      ? `草稿记录 ${materialRefIds.length} 项素材 ID；当前空间未提供对应档案`
      : '未引用素材'
}

export function supplementSummaryOf(form: ProductHubForm, verifiedRel: string): string {
  const supplementFilled = [form.price.trim(), form.specs.trim(), form.certificates.trim(), verifiedRel]
    .filter(Boolean).length
  return supplementFilled > 0 ? `已填 ${supplementFilled} 项 · 展开编辑` : '未填写（可选）'
}

/** 卡片展示序服从原型：母文档、核心卖点卡、用户洞察卡；生成门禁仍按课程序。 */
export function buildStageSummaries(input: {
  readonly form: ProductHubForm
  readonly analysis: ProductAnalysisState
  readonly pointsStatus: SellingPointsStatus
  readonly artifacts: Record<ProductArtifactKey, ProductArtifact>
  readonly handlers: StageSummaryHandlers
}): ProductStageSummary[] {
  const { form, analysis, pointsStatus, artifacts, handlers } = input
  const stageThreeOpen = Boolean(analysis.knowledge?.confirmed && analysis.insights?.confirmed)
  const pointsFilled = filledPointCount(form)
  const knowledgeExcerpt = analysis.knowledge
    ? excerptOf(analysis.knowledge.content, '母文档正文待核对')
    : '把当前产品草稿与引用资料整理为产品知识母文档。'
  const insightsExcerpt = analysis.insights
    ? excerptOf(analysis.insights.content, '用户洞察正文待核对')
    : '基于已确认的母文档，梳理 3–5 类核心用户与 6–8 个消费场景。'
  const primaryPoint = form.sellingPoints.find((point) => point.text.trim() && point.evidence.trim())
    ?? form.sellingPoints.find((point) => point.text.trim() || point.evidence.trim())
  const stage3Parts: string[] = []
  if (pointsStatus.state === 'stale') stage3Parts.push('上游已更新')
  if (pointsStatus.state === 'review') stage3Parts.push('卖点已变更 · 待复核')
  if (pointsFilled > 0) {
    const pointText = primaryPoint?.text.trim() ?? ''
    const pointEvidence = primaryPoint?.evidence.trim() ?? ''
    if (pointText && pointEvidence) {
      stage3Parts.push(
        `首选卖点：${truncateSnippet(pointText, 36)}（依据：${truncateSnippet(pointEvidence, 22)}）${pointsStatus.substantiveCount > 1 ? ` 等 ${pointsStatus.substantiveCount} 条有依据` : ''}`,
      )
    } else {
      stage3Parts.push(`已填写 ${pointsFilled} 条卖点，还缺同时有描述与依据的完整卖点`)
    }
  }
  const stage3Excerpt = stage3Parts.length > 0
    ? stage3Parts.join(' · ')
    : '先确认阶段 1、2，再提炼并确认有依据的核心卖点。'
  const stageSummaries: ProductStageSummary[] = [
    {
      step: 0,
      title: ARTIFACT_TITLES[0],
      stateLabel: analysis.knowledge
        ? (analysis.knowledge.confirmed ? '已确认' : analysis.knowledge.stale ? '上游已更新' : '待确认')
        : '待生成',
      stateTone: analysis.knowledge
        ? (analysis.knowledge.confirmed ? 'ok' : analysis.knowledge.stale ? 'warn' : 'draft')
        : 'empty',
      excerpt: knowledgeExcerpt,
      active: analysis.activeStep === 0,
      locked: false,
      produced: artifacts.knowledge.produced,
      confirmed: artifacts.knowledge.confirmed,
      exportLabel: artifacts.knowledge.exportLabel,
      archived: artifacts.knowledge.archived,
      archiveLabel: artifacts.knowledge.archiveLabel,
      ...(artifacts.knowledge.produced
        ? {
            onExport: () => handlers.onExport('knowledge'),
            onArchive: () => handlers.onArchive(artifacts.knowledge.archived ? 'update' : 'create', 'knowledge'),
          }
        : {}),
    },
    {
      step: 1,
      title: ARTIFACT_TITLES[1],
      stateLabel: analysis.insights
        ? (analysis.insights.confirmed ? '已确认' : analysis.insights.stale ? '上游已更新' : '待确认')
        : '待生成',
      stateTone: analysis.insights
        ? (analysis.insights.confirmed ? 'ok' : analysis.insights.stale ? 'warn' : 'draft')
        : 'empty',
      excerpt: insightsExcerpt,
      active: analysis.activeStep === 1,
      locked: !analysis.knowledge?.confirmed,
      gateMessage: '请先确认阶段 1《产品知识母文档》，才能进入阶段 2。',
      prevStep: 0,
      prevLabel: '先确认阶段 1',
      produced: artifacts.insights.produced,
      confirmed: artifacts.insights.confirmed,
      exportLabel: artifacts.insights.exportLabel,
      archived: artifacts.insights.archived,
      archiveLabel: artifacts.insights.archiveLabel,
      ...(artifacts.insights.produced
        ? {
            onExport: () => handlers.onExport('insights'),
            onArchive: () => handlers.onArchive(artifacts.insights.archived ? 'update' : 'create', 'insights'),
          }
        : {}),
    },
    {
      step: 2,
      title: ARTIFACT_TITLES[2],
      stateLabel: pointsStatus.label,
      stateTone: pointsStatus.tone,
      excerpt: stage3Excerpt,
      active: analysis.activeStep === 2,
      locked: !stageThreeOpen,
      gateMessage: '请先依次确认阶段 1《产品知识母文档》与阶段 2《用户画像与消费场景》，才能开始阶段 3。',
      prevStep: !analysis.knowledge?.confirmed ? 0 : 1,
      prevLabel: !analysis.knowledge?.confirmed ? '先确认阶段 1' : '先确认阶段 2',
      produced: artifacts.points.produced,
      confirmed: artifacts.points.confirmed,
      exportLabel: artifacts.points.exportLabel,
      archived: artifacts.points.archived,
      archiveLabel: artifacts.points.archiveLabel,
      ...(artifacts.points.produced
        ? {
            onExport: () => handlers.onExport('points'),
            onArchive: () => handlers.onArchive(artifacts.points.archived ? 'update' : 'create', 'points'),
          }
        : {}),
    },
  ]
  return [stageSummaries[0]!, stageSummaries[2]!, stageSummaries[1]!]
}

export function findCurrentRow(rows: readonly ProductListRow[], currentKey: string): ProductListRow | null {
  return rows.find((row) => row.key === currentKey) ?? null
}
