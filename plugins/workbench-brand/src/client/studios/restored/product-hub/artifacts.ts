/**
 * 一个产品下三份独立档案的纯模型：产品知识母文档、产品用户洞察确认卡、
 * 核心卖点确认卡。每份档案独立生成 Markdown、显示确认/过期状态并读取
 * 自己的归档回执；不把三份内容混成一份重复索引的纯文本。
 *
 * 不依赖 React/DOM：文件下载的 DOM 调用放在受保护的 downloadMarkdownFile。
 */
import type { StudioReference } from '../../types.ts'
import type {
  AnalysisDoc,
  InsightReport,
  ProductArtifactKey,
  ProductHubForm,
  VerifiedKnowledgeDoc,
} from './types.ts'
import {
  ARTIFACT_TITLES,
  INSIGHT_COMMUNICATION_LABELS,
  INSIGHT_CORE_LABELS,
  INSIGHT_MISSING_TEXT,
  POSITION_CHAPTERS,
} from './options.ts'
import {
  archiveDefaultBaseName,
  filledPointCount,
  formatAnalysisTime,
  normalizeAnalysisState,
  normalizeArtifactDocs,
  normalizeProductForm,
} from './model.ts'

export interface ProductArtifact {
  readonly key: ProductArtifactKey
  readonly order: 0 | 1 | 2
  readonly title: string
  readonly archiveBaseName: string
  readonly fileName: string
  readonly produced: boolean
  readonly confirmed: boolean
  readonly statusLabel: string
  readonly stateTone: 'ok' | 'draft' | 'warn' | 'empty'
  readonly markdown: string
  readonly excerpt: string
  readonly source: string
  readonly archiveDoc: VerifiedKnowledgeDoc | null
  readonly archived: boolean
  readonly archiveLabel: string
}

function excerptOf(raw: string): string {
  const line = raw
    .split(/\r?\n/)
    .map((item) => item.replace(/^[\s#>*_`~-]+/, '').trim())
    .find(Boolean)
  if (!line) return ''
  return line.length > 92 ? `${line.slice(0, 92)}…` : line
}

function docState(doc: AnalysisDoc | null | undefined): {
  produced: boolean
  confirmed: boolean
  statusLabel: string
  stateTone: ProductArtifact['stateTone']
} {
  if (!doc || !doc.content.trim()) {
    return { produced: false, confirmed: false, statusLabel: INSTANCE_MISSING, stateTone: 'empty' }
  }
  if (doc.stale) return { produced: true, confirmed: false, statusLabel: '上游已更新', stateTone: 'warn' }
  if (doc.confirmed) return { produced: true, confirmed: true, statusLabel: '已确认', stateTone: 'ok' }
  return { produced: true, confirmed: false, statusLabel: '待确认', stateTone: 'draft' }
}

const INSTANCE_MISSING = '未产出'

function docSource(doc: AnalysisDoc): string {
  return [
    doc.origin === 'manual' ? '本人编辑' : 'AI 生成（经官方会话）',
    formatAnalysisTime(doc.meta.generatedAt),
    doc.meta.sessionId ? `官方会话 ${doc.meta.sessionId}` : '',
    doc.meta.receiptId ? `回执 ${doc.meta.receiptId}` : '',
  ].filter(Boolean).join(' · ')
}

function footer(lines: readonly string[]): string {
  return ['---', '', '**产品中心档案元数据**', '', ...lines.map((line) => `- ${line}`)].join('\n')
}

/** 结构化洞察字段的 Markdown 视图（只输出已校验存在的字段；缺的写“本次未产出”）。 */
export function insightReportMarkdown(report: InsightReport | null | undefined): string {
  const lines: string[] = ['## 结构化洞察字段（经校验）', '', '### 核心洞察摘要', '']
  const core = report?.core ?? {}
  for (const key of Object.keys(INSIGHT_CORE_LABELS) as Array<keyof typeof INSIGHT_CORE_LABELS>) {
    lines.push(`- ${INSIGHT_CORE_LABELS[key]}：${core[key]?.trim() || INSIGHT_MISSING_TEXT}`)
  }
  lines.push('', '### 优先人群及需求 / 痛点', '')
  const audiences = report?.priorityAudiences ?? []
  if (audiences.length === 0) {
    lines.push(`- ${INSIGHT_MISSING_TEXT}`)
  } else {
    audiences.forEach((item, index) => {
      lines.push(`${index + 1}. **${item.name}** — 需求：${item.needs}；痛点：${item.pains}`)
    })
  }
  lines.push('', '### 消费场景、价值与沟通卖点、阻力与沟通主线', '')
  const communication = report?.communication ?? {}
  for (const key of Object.keys(INSIGHT_COMMUNICATION_LABELS) as Array<keyof typeof INSIGHT_COMMUNICATION_LABELS>) {
    lines.push(`- ${INSIGHT_COMMUNICATION_LABELS[key]}：${communication[key]?.trim() || INSIGHT_MISSING_TEXT}`)
  }
  return lines.join('\n')
}

function buildKnowledgeMarkdown(
  form: ProductHubForm,
  doc: AnalysisDoc,
  state: ReturnType<typeof docState>,
  archived: VerifiedKnowledgeDoc | null,
): string {
  const parts: string[] = [doc.content.trim()]
  if (form.intake?.text.trim()) {
    parts.push(`## 附：原始输入（来源，未经模型改写）\n\n${form.intake.text.trim()}`)
  }
  parts.push(
    footer([
      `产物：${ARTIFACT_TITLES[0]}`,
      `确认状态：${state.statusLabel}${doc.confirmedAt ? `（${formatAnalysisTime(doc.confirmedAt)}）` : ''}`,
      `来源：${docSource(doc)}`,
      ...(archived ? [`最近归档回读：${archived.rel}（修订 ${archived.revision}）`] : []),
    ]),
  )
  return `${parts.join('\n\n---\n\n').trimEnd()}\n`
}

function buildInsightsMarkdown(
  doc: AnalysisDoc,
  state: ReturnType<typeof docState>,
  archived: VerifiedKnowledgeDoc | null,
): string {
  const parts: string[] = [
    doc.content.trim(),
    insightReportMarkdown(doc.report),
    footer([
      `产物：${ARTIFACT_TITLES[1]}`,
      `确认状态：${state.statusLabel}${doc.confirmedAt ? `（${formatAnalysisTime(doc.confirmedAt)}）` : ''}`,
      `来源：${docSource(doc)}`,
      doc.report
        ? '结构化字段：官方会话返回并通过契约校验，缺省维度未产出'
        : '结构化字段：本次未产出经校验的结构化字段（仅保留上方文档全文）',
      ...(archived ? [`最近归档回读：${archived.rel}（修订 ${archived.revision}）`] : []),
    ]),
  ]
  return `${parts.join('\n\n---\n\n').trimEnd()}\n`
}

function buildPointsMarkdown(
  form: ProductHubForm,
  productRef: StudioReference | null,
): { markdown: string; statusLabel: string; source: string; chaptersFilled: number } {
  const analysis = normalizeAnalysisState(form.analysis)
  const position = analysis.position
  const chapters = POSITION_CHAPTERS.map((spec) => {
    const id = `chapter-${spec.index}`
    const chapter = position?.chapters.find((item) => item.id === id)
    return { index: spec.index, title: spec.title, content: chapter?.content.trim() ?? '', origin: chapter?.origin ?? 'ai' }
  })
  const chaptersFilled = chapters.filter((chapter) => chapter.content.length > 0).length
  const points = form.sellingPoints.filter((point) => point.text.trim() || point.evidence.trim())
  const produced = points.length > 0 || chaptersFilled > 0
  const statusLabel = !produced
    ? INSTANCE_MISSING
    : analysis.positionConfirmed
      ? '已确认'
      : analysis.positionStale
        ? '上游已更新'
        : '待确认'
  const sourceParts = [
    `已采用核心卖点 ${points.length} 条`,
    chaptersFilled > 0 ? `定位六章 ${chaptersFilled}/6 章有内容` : '定位六章未产出',
    position?.meta.sessionId ? `定位官方会话 ${position.meta.sessionId}` : '',
    position?.meta.receiptId ? `定位回执 ${position.meta.receiptId}` : '',
  ].filter(Boolean)
  const lines: string[] = [
    `# 《${form.name.trim() || '未命名产品'}核心卖点确认卡》`,
    '',
    `- 确认状态：${statusLabel}${analysis.positionConfirmedAt ? `（${formatAnalysisTime(analysis.positionConfirmedAt)}）` : ''}`,
    `- 产品名称：${form.name.trim() || '（待补充）'}`,
  ]
  if (productRef) {
    lines.push(`- 来源产品引用：${productRef.label}（ID ${productRef.id}${productRef.version ? ` · 版本 ${productRef.version}` : ''}）`)
  }
  lines.push('', '## 一、已采用核心卖点与依据', '')
  if (points.length === 0) {
    lines.push('- （尚无已采用卖点）')
  } else {
    points.forEach((point, index) => {
      lines.push(`${index + 1}. **${point.text.trim() || '（卖点描述待补充）'}**`)
      lines.push(`   - 依据：${point.evidence.trim() || '（待补充）'}`)
    })
  }
  lines.push('', '## 二、定位六章', '')
  chapters.forEach((chapter) => {
    lines.push(`### 第 ${chapter.index} 章 ${chapter.title}`, '')
    lines.push(chapter.content || `（本章${INSTANCE_MISSING}）`)
    lines.push('')
  })
  lines.push('## 三、确认状态与来源', '')
  lines.push(`- 确认状态：${statusLabel}`)
  if (analysis.positionStale) lines.push('- 上游已更新：请重新生成定位结论并重新确认。')
  sourceParts.forEach((part) => lines.push(`- ${part}`))
  if (form.intake?.text.trim()) lines.push('- 原始输入保留在本产品草稿的 intake.text 中')
  return { markdown: `${lines.join('\n').trimEnd()}\n`, statusLabel, source: sourceParts.join(' · '), chaptersFilled }
}

function buildOneArtifact(
  key: ProductArtifactKey,
  form: ProductHubForm,
  productRef: StudioReference | null,
): ProductArtifact {
  const analysis = normalizeAnalysisState(form.analysis)
  const archiveDocs = normalizeArtifactDocs(form.artifactDocs) ?? {}
  const archiveDoc = archiveDocs[key] ?? null
  const order = key === 'knowledge' ? 0 : key === 'insights' ? 1 : 2
  const title = ARTIFACT_TITLES[order]!
  const safeName = archiveDefaultBaseName(form.name, '未命名产品')
  const archiveBaseName = `${safeName}-${title}`
  const archive = {
    archiveDoc,
    archived: Boolean(archiveDoc),
    archiveLabel: archiveDoc ? `已入库 · 修订 ${archiveDoc.revision}` : '未入库',
  }
  if (key === 'knowledge') {
    const doc = analysis.knowledge
    const state = docState(doc)
    const markdown = doc && state.produced ? buildKnowledgeMarkdown(form, doc, state, archiveDoc) : ''
    return {
      key, order, title, archiveBaseName, fileName: `${archiveBaseName}.md`, ...state,
      markdown,
      excerpt: doc && state.produced ? excerptOf(doc.content) : '尚未生成产品知识母文档。',
      source: doc && state.produced ? docSource(doc) : '',
      ...archive,
    }
  }
  if (key === 'insights') {
    const doc = analysis.insights
    const state = docState(doc)
    const markdown = doc && state.produced ? buildInsightsMarkdown(doc, state, archiveDoc) : ''
    return {
      key, order, title, archiveBaseName, fileName: `${archiveBaseName}.md`, ...state,
      markdown,
      excerpt: doc && state.produced ? excerptOf(doc.content) : '尚未生成产品用户洞察确认卡。',
      source: doc && state.produced ? docSource(doc) : '',
      ...archive,
    }
  }
  const points = buildPointsMarkdown(form, productRef)
  const analysisState = normalizeAnalysisState(form.analysis)
  const produced = points.statusLabel !== INSTANCE_MISSING
  const tone: ProductArtifact['stateTone'] = !produced
    ? 'empty'
    : analysisState.positionConfirmed
      ? 'ok'
      : analysisState.positionStale
        ? 'warn'
        : 'draft'
  const pointsCount = filledPointCount(form)
  return {
    key, order, title, archiveBaseName, fileName: `${archiveBaseName}.md`,
    produced,
    confirmed: produced && analysisState.positionConfirmed,
    statusLabel: points.statusLabel,
    stateTone: tone,
    markdown: produced ? points.markdown : '',
    excerpt: produced
      ? `已采用 ${pointsCount} 条卖点 · 定位六章 ${points.chaptersFilled}/6 章有内容 · ${points.statusLabel}`
      : '先确认阶段 1、2，再采用核心卖点并生成六章定位结论。',
    source: points.source,
    ...archive,
  }
}

/** 始终按固定顺序返回三份独立档案；未产出的档案 markdown 为空且不可导出/归档。 */
export function buildProductArtifacts(
  rawForm: ProductHubForm,
  productRef: StudioReference | null,
): Record<ProductArtifactKey, ProductArtifact> {
  const form = normalizeProductForm(rawForm)
  return {
    knowledge: buildOneArtifact('knowledge', form, productRef),
    insights: buildOneArtifact('insights', form, productRef),
    points: buildOneArtifact('points', form, productRef),
  }
}

/** 浏览器下载 Markdown；SSR/不支持时返回 false，由调用方如实提示。 */
export function downloadMarkdownFile(fileName: string, content: string): boolean {
  if (
    typeof document === 'undefined'
    || typeof Blob === 'undefined'
    || typeof URL === 'undefined'
    || typeof URL.createObjectURL !== 'function'
  ) return false
  try {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = fileName
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    if (typeof window !== 'undefined') window.setTimeout(() => URL.revokeObjectURL(url), 1500)
    else URL.revokeObjectURL(url)
    return true
  } catch {
    return false
  }
}
