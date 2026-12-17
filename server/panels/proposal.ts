import {
  PANEL_LIMITS,
  PAGE_REGISTRY,
  PanelProposalSchema,
  createPagePanelProposal,
  pageInputPanelFields,
  truncateCodePoints,
} from '../../shared/panel-contract.ts'
import type {
  PageId,
  PanelBlock,
  PanelField,
  PanelProposal,
  PanelRole,
  PanelStep,
} from '../../shared/panel-contract.ts'

/**
 * Local, deterministic rule engine: turns a plain-language request into an
 * editable panel draft. It never calls a model and never claims to be AI output.
 */

const PAGE_KEYWORD_RULES: ReadonlyArray<readonly [RegExp, PageId]> = [
  [/朋友圈/, 'moments'],
  [/小红书/, 'xiaohongshu'],
  [/公众号/, 'wechat-article'],
  [/直播/, 'live-script'],
  [/视频脚本|口播|分镜/, 'video-script'],
  [/海报复刻|复刻/, 'poster-remake'],
  [/海报/, 'template-posters'],
  [/详情页/, 'detail-page'],
  [/产品定位|定位报告/, 'product-position'],
  [/标题/, 'titles'],
  [/配音/, 'voice'],
  [/数字人/, 'digital-human'],
  [/知识库/, 'knowledge'],
  [/产品中心/, 'product-hub'],
  [/人设/, 'persona'],
  [/我的记忆|记忆面板/, 'memory'],
  [/采集与素材|采集/, 'extension'],
  [/总控台/, 'control'],
]

const THREAD_RULES: ReadonlyArray<readonly [RegExp, string, string]> = [
  // pattern, base name, deliverable noun for step names
  [/写稿|撰稿|稿件|稿子/, '写稿', '稿件'],
  [/周报/, '周报', '周报'],
  [/朋友圈/, '朋友圈', '朋友圈文案'],
  [/小红书/, '小红书', '小红书笔记'],
  [/文案/, '文案', '文案'],
  [/文章/, '文章', '文章'],
  [/脚本|分镜|口播/, '脚本', '脚本'],
  [/标题/, '标题', '标题'],
  [/海报/, '海报', '海报'],
  [/新品|上新/, '新品', '上新内容'],
  [/复盘|总结/, '复盘', '复盘'],
]

const CN_DIGITS = '零一二三四五六七八九'

function parseCountToken(token: string): number | null {
  if (/^\d+$/.test(token)) {
    const value = Number(token)
    return Number.isInteger(value) && value >= 1 && value <= 99 ? value : null
  }
  if (!/^[一二两三四五六七八九十]+$/.test(token)) return null
  const digit = (ch: string): number => (ch === '两' ? 2 : CN_DIGITS.indexOf(ch))
  if (token === '十') return 10
  if (token.length === 1) {
    const value = digit(token)
    return value >= 1 && value <= 9 ? value : null
  }
  if (token.length === 2) {
    if (token[0] === '十') {
      const value = digit(token[1]!)
      return value >= 1 && value <= 9 ? 10 + value : null
    }
    if (token[1] === '十') {
      const value = digit(token[0]!)
      return value >= 1 && value <= 9 ? value * 10 : null
    }
    return null
  }
  if (token.length === 3 && token[1] === '十') {
    const tens = digit(token[0]!)
    const ones = digit(token[2]!)
    return tens >= 1 && tens <= 9 && ones >= 1 && ones <= 9 ? tens * 10 + ones : null
  }
  return null
}

function inferPageId(text: string): PageId | null {
  for (const [pattern, pageId] of PAGE_KEYWORD_RULES) {
    if (pattern.test(text)) return pageId
  }
  return null
}

export interface ProposalTextInput {
  text: string
  pageId?: PageId | null
}

export function buildPanelProposalFromText(input: ProposalTextInput): PanelProposal {
  const text = input.text.trim()
  const explicitPage = input.pageId ?? null
  const pageId: PageId | null = explicitPage ?? inferPageId(text)
  const page = pageId ? PAGE_REGISTRY[pageId] : null

  // --- Cadence / quantity / intent detection -------------------------------
  let cadence: '每日' | '每周' | '每月' | null = null
  if (/每天|每日/.test(text)) cadence = '每日'
  else if (/每周|每星期|每礼拜/.test(text)) cadence = '每周'
  else if (/每月/.test(text)) cadence = '每月'

  const quantityMatch = text.match(/(\d{1,2}|[一二两三四五六七八九十]{1,3})\s*(条|份|篇|稿|版|张)/)
  let quantity: number | null = null
  let quantityUnit = '份'
  if (quantityMatch) {
    const parsedCount = parseCountToken(quantityMatch[1]!)
    if (parsedCount !== null) {
      quantity = parsedCount
      quantityUnit = quantityMatch[2]!
    }
  }

  const hasReview = /审核|复核|校对|审查|把关|验收|终审/.test(text)
  const hasWrite = /写|文案|撰稿|起草|创作|编|拟|输出|整理|改写|润色/.test(text)
  const noPublish = /不要(?:自动)?发布|别发布|先别发|不发布|暂不发布|不要发出去|别发出去|不发出去/.test(text)
  const teamish = /小组|团队|协作|分工|岗位|审核|复核|校对/.test(text)
  const wantsNotes = noPublish || /注意|备注|禁语|避免/.test(text)

  // --- Name -----------------------------------------------------------------
  let threadBase: string | null = null
  let deliverableNoun = '交付'
  for (const [pattern, base, noun] of THREAD_RULES) {
    if (pattern.test(text)) {
      threadBase = base
      deliverableNoun = noun
      break
    }
  }
  let name: string
  if (threadBase) name = `${cadence ?? ''}${threadBase}面板`
  else if (page) name = `${page.label}工作面板`
  else if (cadence) name = `${cadence}工作面板`
  else name = '我的工作面板'
  name = truncateCodePoints(name, PANEL_LIMITS.name)

  // --- Fields ---------------------------------------------------------------
  const fields: PanelField[] = []
  const seenFieldKeys = new Set<string>()
  const addField = (field: PanelField) => {
    if (seenFieldKeys.has(field.key)) return
    if (fields.length >= PANEL_LIMITS.fields) return
    seenFieldKeys.add(field.key)
    fields.push(field)
  }
  if (page) {
    for (const field of pageInputPanelFields(page.id)) addField(field)
  }
  if (cadence) {
    addField({
      key: 'cadence',
      label: '执行周期',
      kind: 'select',
      required: false,
      placeholder: cadence,
      options: ['每日', '每周', '每月'],
    })
  }
  if (quantity !== null) {
    addField({
      key: 'quantity',
      label: `交付数量（${quantityUnit}）`,
      kind: 'number',
      required: false,
      placeholder: String(quantity),
    })
  }
  if (!page || page.inputFields.length === 0) {
    addField({ key: 'topic', label: '主题与目标', kind: 'text', required: true, placeholder: '填写本次要做的主题或目标' })
    addField({ key: 'materials', label: '依据材料', kind: 'textarea', required: false, placeholder: '粘贴已确认的事实、卖点或资料' })
  }
  if (fields.length === 0) {
    addField({ key: 'topic', label: '主题与目标', kind: 'text', required: true, placeholder: '填写本次要做的主题或目标' })
  }

  // --- Slots ----------------------------------------------------------------
  const pageMainSlot = page?.outputSlotKeys[0] ?? null
  const pageReviewSlot = page?.outputSlotKeys[1] ?? null
  const writeSlot = pageMainSlot ?? 'draft'
  const reviewSlot = pageReviewSlot ?? 'reviewNotes'
  const defaultSlot = pageMainSlot ?? 'deliverable'

  // --- Roles and steps ------------------------------------------------------
  const roles: PanelRole[] = []
  const steps: PanelStep[] = []
  const slotForWrite = writeSlot
  const slotForReview = reviewSlot
  const boundary = noPublish ? '，只交草稿、不对外发布' : ''

  if (hasWrite && hasReview) {
    roles.push({
      id: 'writer',
      name: '写作岗',
      brief: '按本次输入完成交付，只写入指定输出槽；不对外发布，不改动正式资料或授权。',
    })
    roles.push({
      id: 'reviewer',
      name: '审核岗',
      brief: '对照本次输入与依据审核交付，写清通过或退回意见；不直接对外发布。',
    })
    const writeQuantity = quantity !== null ? `本次交付 ${quantity} ${quantityUnit}` : '按本次输入完成交付'
    steps.push({
      key: 'write',
      name: `撰写${deliverableNoun}`,
      roleId: 'writer',
      dependsOn: [],
      instruction: `${writeQuantity}${boundary}；只写入输出槽 ${slotForWrite}。`,
      outputSlot: slotForWrite,
      reviewGate: false,
    })
    steps.push({
      key: 'review',
      name: '审核',
      roleId: 'reviewer',
      dependsOn: ['write'],
      instruction: `对照本次输入与依据审核输出槽 ${slotForWrite} 的交付，写明通过或退回意见；只写入输出槽 ${slotForReview}，不直接对外发布。`,
      outputSlot: slotForReview,
      reviewGate: true,
    })
  } else if (hasWrite) {
    roles.push({
      id: 'writer',
      name: '写作岗',
      brief: '按本次输入完成交付，只写入指定输出槽；不对外发布，不改动正式资料或授权。',
    })
    const writeQuantity = quantity !== null ? `本次交付 ${quantity} ${quantityUnit}` : '按本次输入完成交付'
    steps.push({
      key: 'write',
      name: `撰写${deliverableNoun}`,
      roleId: 'writer',
      dependsOn: [],
      instruction: `${writeQuantity}${boundary}；只写入输出槽 ${slotForWrite}，完成后交本人确认。`,
      outputSlot: slotForWrite,
      reviewGate: true,
    })
  } else if (hasReview) {
    roles.push({
      id: 'reviewer',
      name: '审核岗',
      brief: '对照本次输入与依据审核交付，写清通过或退回意见；不直接对外发布。',
    })
    steps.push({
      key: 'review',
      name: '审核',
      roleId: 'reviewer',
      dependsOn: [],
      instruction: `对照本次输入与依据完成审核，写明通过或退回意见；只写入输出槽 ${slotForReview}，不直接对外发布。`,
      outputSlot: slotForReview,
      reviewGate: true,
    })
  } else {
    roles.push({
      id: 'owner',
      name: '执行岗',
      brief: '按本次输入完成执行并写入指定输出槽，结果交本人确认；不自动对外发布。',
    })
    steps.push({
      key: 'deliver',
      name: '执行交付',
      roleId: 'owner',
      dependsOn: [],
      instruction: `按本次输入完成执行，结果只写入输出槽 ${defaultSlot}，交本人确认后再使用${boundary}。`,
      outputSlot: defaultSlot,
      reviewGate: true,
    })
  }

  // --- Blocks ---------------------------------------------------------------
  const blocks: PanelBlock[] = [
    { id: 'inputs', type: 'inputs', title: '本次输入' },
    { id: 'steps', type: 'steps', title: '谁做什么' },
    { id: 'outputs', type: 'outputs', title: '交付与结果' },
    { id: 'review', type: 'review', title: hasReview ? '审核与确认' : '本人确认' },
  ]
  if (wantsNotes) blocks.push({ id: 'notes', type: 'notes', title: noPublish ? '交付边界：先不发布' : '注意事项' })

  // --- Description & honest gaps -------------------------------------------
  const descriptionParts: string[] = []
  if (cadence) descriptionParts.push(cadence)
  if (quantity !== null) descriptionParts.push(`${quantity} ${quantityUnit}`)
  if (hasWrite && hasReview) descriptionParts.push('先写后审')
  else if (hasWrite) descriptionParts.push('写作交付')
  else if (hasReview) descriptionParts.push('审核交付')
  else descriptionParts.push('单岗位单输出')
  if (noPublish) descriptionParts.push('不自动发布')
  const description = truncateCodePoints(
    `本地文字规则生成的草案（未调用模型）：${descriptionParts.join('、')}。可继续编辑后再保存，保存本身不会派发任务。`,
    PANEL_LIMITS.description,
  )

  const missing: string[] = []
  if (!hasReview) missing.push('未识别到审核要求：已默认交本人确认（reviewGate）。')
  if (!hasWrite && !hasReview) missing.push('未识别到具体岗位或步骤：已默认 1 个执行岗和 1 个输出槽。')
  if (roles.length > 0 && fields.length === 0) missing.push('未识别到输入字段：请补充本次要填写的内容。')

  const kind = roles.length > 1 || hasReview || teamish ? 'collab' : 'quick'
  const sourceKind = pageId ? (explicitPage ? 'page' : 'assistant') : 'assistant'

  const proposal = {
    proposalId: `local-${globalThis.crypto.randomUUID()}`,
    generatedBy: 'local-rule' as const,
    notice: '本地规则生成的可编辑草案（未调用模型，不是 AI 生成结果）；保存前请人工检查字段、岗位、步骤和交付槽。',
    name,
    description,
    kind: kind as 'quick' | 'collab',
    scope: 'personal' as const,
    projectId: null,
    pageId,
    sourceKind: sourceKind as 'page' | 'assistant',
    fields,
    blocks,
    roles,
    steps,
    defaultView: 'design' as const,
    missing,
  }
  return PanelProposalSchema.parse(proposal)
}

export { createPagePanelProposal }
