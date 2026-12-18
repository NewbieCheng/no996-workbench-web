/**
 * U7 人设与写作记忆 · 页面模型（纯函数、无 React / DOM / 网络 / 存储）。
 *
 * 这是 `src/features/persona/ui-reference/` 自己的本地示例模型，不导入旧版
 * `src/services/persona`、`src/api`、`src/agent` 或任何 IndexedDB 代码。
 * 函数返回新对象，不修改共享 fixture；测试可用 `{ now, nextId }` 固定时钟与 ID。
 */

import {
  DEMO_CANDIDATES_MARKDOWN,
  DEMO_DRAFT_PERSONA_ID,
  DEMO_PERSONA_ID,
  DEMO_QUESTIONNAIRE,
  DEMO_SELECT_PERSONA_ID,
  DEMO_UPDATED_AT,
  DEMO_WRITING_MEMORY_SEED,
  DEMO_WRITING_SAMPLES,
  DEMO_WRITING_STYLE,
  DRAFT_SELECT_QUESTIONNAIRE,
  DRAFT_SELECT_UPDATED_AT,
  DRAFT_SIMPLE_UPDATED_AT,
  LEGACY_ORIGINAL_SAMPLE,
  SIMPLE_DRAFT_QUESTIONNAIRE,
} from './fixtures.ts'

// ---------------------------------------------------------------------------
// 基础类型
// ---------------------------------------------------------------------------

export type PersonaMode = 'simple' | 'advanced'
export type PersonaWorkPhase = 'questionnaire' | 'generating' | 'select' | 'profile'
export type PersonaPageView = 'work' | 'history'
export type PersonaRecordsLayout = 'cards' | 'list'
export type PositioningId = 'A' | 'B' | 'C'
export type PackagingId = 'professional' | 'warm' | 'differentiated'
export type AccountCardModuleId = 'advantages' | 'audience' | 'positioning' | 'packaging' | 'redlines'
export type AccountGoal = 'consult' | 'service' | 'product' | 'influence' | 'other'
export type PaidClientStatus = 'yes' | 'none' | 'unsure' | ''
export type CitePermission = 'public' | 'anonymous' | 'private' | ''
export type ShareWillingness = 'public' | 'private' | 'unsure' | ''

export interface UserProfileFormData {
  industry: string
  role: string
  primaryBusiness: string
  targetClients: string
  clientPainPoints: string
  desiredImage: string
  additionalInfo: string
}

export interface PersonaQuestionnaire extends UserProfileFormData {
  publicName: string
  occupation: string
  education: string
  workExperience: string
  strengths: string
  cases: string
  results: string
  proofNotes: string
  reputation: string
  audiences: string
  clientSituations: string
  paidStatus: PaidClientStatus
  paidNotes: string
  products: string
  delivery: string
  revenueNotes: string
  accountGoals: AccountGoal[]
  methods: string
  competitors: string
  differentiation: string
  platforms: string
  keyword1: string
  keyword2: string
  keyword3: string
  keywordNotes: string
  contentThemes: string
  signatureStory: string
  personaRedlines: string
  contentRedlines: string
  styleRedlines: string
  citePermission: CitePermission
  shareWillingness: ShareWillingness
}

export type WritingRuleSource = 'sample' | 'correction' | 'questionnaire' | 'manual' | 'legacy'

export interface WritingMemoryRule {
  id: string
  text: string
  basis: string
  scope: string
  source: WritingRuleSource
  createdAt?: string
}

export interface WritingMemoryVersion {
  id: string
  label: string
  createdAt: string
  summary: string
  writingStyle: string
  rules: WritingMemoryRule[]
}

export interface WritingMemoryState {
  summary: string
  rules: WritingMemoryRule[]
  pendingCandidates: WritingMemoryRule[]
  rejected: WritingMemoryRule[]
  todoItems: string[]
  lastAnalysis?: string[]
  lastSentences?: string[]
  versions: WritingMemoryVersion[]
  updatedAt: string
}

export interface WritingMemoryUpdate {
  writingStyle: string
  writingSamples: string
  writingMemory: WritingMemoryState
  summary: string
}

export interface PersonaRecord {
  id: string
  name: string
  mode: PersonaMode
  isActive: boolean
  content: string
  candidatesMarkdown: string
  formData: PersonaQuestionnaire
  summary: string
  selectedPositioning?: PositioningId
  selectedPackaging?: PackagingId
  legacyContent?: string
  writingStyle: string
  writingSamples: string
  writingMemory?: WritingMemoryState
  updatedAt: string
  questionnaireStep?: number
}

export interface MemoryClockOptions {
  now?: () => string
  nextId?: (prefix: string) => string
}

export interface ProfileField {
  label: string
  value: string
}

export interface NamedFieldBlock {
  title: string
  fields: ProfileField[]
}

export interface ParsedAccountCard {
  advantages: NamedFieldBlock
  audience: NamedFieldBlock
  positioning: Record<PositioningId, NamedFieldBlock>
  packaging: Record<PackagingId, NamedFieldBlock>
  redlines: NamedFieldBlock
}

export interface ParsedMainProfile {
  advantages: NamedFieldBlock
  audience: NamedFieldBlock
  positioning: NamedFieldBlock
  packaging: NamedFieldBlock
  redlines: NamedFieldBlock
  positioningId?: PositioningId
  packagingId?: PackagingId
}

// ---------------------------------------------------------------------------
// 选项常量
// ---------------------------------------------------------------------------

export const POSITIONING_IDS: readonly PositioningId[] = ['A', 'B', 'C']
export const PACKAGING_IDS: readonly PackagingId[] = ['professional', 'warm', 'differentiated']

export const POSITIONING_LABELS: Record<PositioningId, string> = {
  A: '专业权威型',
  B: '垂直细分型',
  C: '实战差异化型',
}

export const PACKAGING_LABELS: Record<PackagingId, string> = {
  professional: '专业型',
  warm: '亲和型',
  differentiated: '差异化型',
}

export const POSITIONING_FIELDS = [
  '基础身份',
  '核心优势',
  '精准用户',
  '核心需求',
  '细分赛道',
  '差异化价值',
  '可信背书',
  '产品承接',
  '一句话专业定位',
  '三个人格标签',
  '一句记忆点表达',
] as const

export const PACKAGING_FIELDS = ['账号昵称建议', '账号简介', '置顶内容主题'] as const
export const AUDIENCE_FIELDS = [
  '核心客户',
  '典型场景',
  '三大痛点',
  '当前替代方案及其不足',
  '购买动机',
] as const
export const ADVANTAGE_FIELDS = ['真实优势', '可放大的竞争力'] as const
export const REDLINE_FIELDS = ['人设红线', '内容红线', '风格红线'] as const

export const ACCOUNT_CARD_MODULES: readonly AccountCardModuleId[] = [
  'advantages',
  'audience',
  'positioning',
  'packaging',
  'redlines',
]

export const MODULE_META: Record<AccountCardModuleId, { number: string; label: string }> = {
  advantages: { number: '01', label: '人物优势' },
  audience: { number: '02', label: '目标人群与需求' },
  positioning: { number: '03', label: '人设定位方案' },
  packaging: { number: '04', label: '账号包装建议' },
  redlines: { number: '05', label: '禁止事项与表达红线' },
}

export const SIMPLE_WIZARD_STEPS = [
  {
    id: 'identity',
    label: '身份角色',
    title: '先认识一下你',
    lead: '用两个词说清你所在的行业和职业身份，后面的内容都会围绕它展开。',
  },
  {
    id: 'business',
    label: '业务与客户',
    title: '你帮谁解决什么问题',
    lead: '一句话说明主要业务，再写清最想服务的人。',
  },
  {
    id: 'edge',
    label: '补充与生成',
    title: '再补一点，让定位更准',
    lead: '这些都是选填项；可以直接用示例资料预览效果。',
  },
] as const

export const ADVANCED_STEPS = [
  { id: 'identity', label: '身份经历', title: '第 1 页｜身份与经历' },
  { id: 'audience', label: '用户与产品', title: '第 2 页｜用户与产品' },
  { id: 'method', label: '方法差异', title: '第 3 页｜方法与差异' },
  { id: 'account', label: '账号表达', title: '第 4 页｜账号与表达' },
] as const

export const ADVANCED_REQUIRED_BY_STEP: readonly (readonly (keyof PersonaQuestionnaire)[])[] = [
  ['publicName', 'occupation', 'workExperience', 'strengths', 'cases'],
  ['audiences', 'clientSituations', 'paidStatus', 'products', 'delivery', 'accountGoals'],
  [],
  [
    'platforms',
    'keyword1',
    'keyword2',
    'keyword3',
    'contentThemes',
    'personaRedlines',
    'contentRedlines',
    'styleRedlines',
  ],
]

export const ACCOUNT_GOAL_OPTIONS: readonly { value: AccountGoal; label: string }[] = [
  { value: 'consult', label: '获取咨询' },
  { value: 'service', label: '销售服务' },
  { value: 'product', label: '销售产品' },
  { value: 'influence', label: '建立影响力' },
  { value: 'other', label: '其他' },
]

export const PAID_STATUS_OPTIONS: readonly { value: PaidClientStatus; label: string }[] = [
  { value: 'yes', label: '有付费客户' },
  { value: 'none', label: '暂无付费客户' },
  { value: 'unsure', label: '暂不确定' },
]

export const CITE_PERMISSION_OPTIONS: readonly { value: CitePermission; label: string }[] = [
  { value: 'public', label: '允许公开' },
  { value: 'anonymous', label: '仅匿名引用' },
  { value: 'private', label: '不允许公开' },
]

export const SHARE_WILLINGNESS_OPTIONS: readonly { value: ShareWillingness; label: string }[] = [
  { value: 'public', label: '愿意公开' },
  { value: 'private', label: '不愿公开' },
  { value: 'unsure', label: '暂不确定' },
]

export const SIMPLE_PREVIEW_FIELDS: readonly { id: keyof UserProfileFormData; label: string }[] = [
  { id: 'industry', label: '行业' },
  { id: 'role', label: '身份' },
  { id: 'primaryBusiness', label: '主要业务' },
  { id: 'targetClients', label: '目标客户' },
  { id: 'clientPainPoints', label: '客户困扰' },
  { id: 'desiredImage', label: '希望建立的形象' },
  { id: 'additionalInfo', label: '补充资料' },
]

export const ADVANCED_PREVIEW_FIELDS: readonly { id: keyof PersonaQuestionnaire; label: string }[] = [
  { id: 'publicName', label: '公开姓名/昵称' },
  { id: 'occupation', label: '职业身份' },
  { id: 'audiences', label: '目标人群' },
  { id: 'products', label: '产品/服务' },
  { id: 'platforms', label: '经营平台' },
  { id: 'contentThemes', label: '内容主题' },
  { id: 'styleRedlines', label: '风格避用' },
  { id: 'keyword1', label: '关键词一' },
]

// ---------------------------------------------------------------------------
// 人设问卷：归一化、进度、校验、示例继承
// ---------------------------------------------------------------------------

export const EMPTY_QUESTIONNAIRE: PersonaQuestionnaire = {
  publicName: '',
  occupation: '',
  industry: '',
  role: '',
  primaryBusiness: '',
  targetClients: '',
  clientPainPoints: '',
  desiredImage: '',
  additionalInfo: '',
  education: '',
  workExperience: '',
  strengths: '',
  cases: '',
  results: '',
  proofNotes: '',
  reputation: '',
  audiences: '',
  clientSituations: '',
  paidStatus: '',
  paidNotes: '',
  products: '',
  delivery: '',
  revenueNotes: '',
  accountGoals: [],
  methods: '',
  competitors: '',
  differentiation: '',
  platforms: '',
  keyword1: '',
  keyword2: '',
  keyword3: '',
  keywordNotes: '',
  contentThemes: '',
  signatureStory: '',
  personaRedlines: '',
  contentRedlines: '',
  styleRedlines: '',
  citePermission: '',
  shareWillingness: '',
}

const QUESTIONNAIRE_STRING_KEYS = Object.keys(EMPTY_QUESTIONNAIRE).filter(
  (key) => key !== 'accountGoals' && key !== 'paidStatus' && key !== 'citePermission' && key !== 'shareWillingness',
) as Array<keyof PersonaQuestionnaire>

function asString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

export function cloneQuestionnaire(input?: Partial<PersonaQuestionnaire> | null): PersonaQuestionnaire {
  return normalizeQuestionnaire(input)
}

export function normalizeQuestionnaire(input?: Partial<PersonaQuestionnaire> | null): PersonaQuestionnaire {
  const source = (input ?? {}) as Record<string, unknown>
  const next = { ...EMPTY_QUESTIONNAIRE }
  for (const key of QUESTIONNAIRE_STRING_KEYS) {
    ;(next as unknown as Record<string, unknown>)[key] = asString(source[key])
  }
  const paid = asString(source.paidStatus)
  next.paidStatus = (PAID_STATUS_OPTIONS.some((item) => item.value === paid) ? paid : '') as PaidClientStatus
  const cite = asString(source.citePermission)
  next.citePermission = (CITE_PERMISSION_OPTIONS.some((item) => item.value === cite) ? cite : '') as CitePermission
  const share = asString(source.shareWillingness)
  next.shareWillingness = (SHARE_WILLINGNESS_OPTIONS.some((item) => item.value === share)
    ? share
    : '') as ShareWillingness
  const goals = Array.isArray(source.accountGoals) ? source.accountGoals : []
  const uniqueGoals = new Set<string>()
  for (const goal of goals) {
    if (ACCOUNT_GOAL_OPTIONS.some((item) => item.value === goal)) uniqueGoals.add(String(goal))
  }
  next.accountGoals = [...uniqueGoals] as AccountGoal[]
  return next
}

export function projectLegacyUserForm(q: PersonaQuestionnaire): UserProfileFormData {
  return {
    industry: q.industry,
    role: q.role,
    primaryBusiness: q.primaryBusiness,
    targetClients: q.targetClients,
    clientPainPoints: q.clientPainPoints,
    desiredImage: q.desiredImage,
    additionalInfo: q.additionalInfo,
  }
}

/** 切到高级版时只填空、不覆盖高级版已有值。 */
export function applySimpleInheritForAdvanced(input: PersonaQuestionnaire): PersonaQuestionnaire {
  const q = cloneQuestionnaire(input)
  if (!q.occupation.trim()) q.occupation = [q.industry.trim(), q.role.trim()].filter(Boolean).join(' · ')
  if (!q.workExperience.trim()) q.workExperience = q.primaryBusiness.trim()
  if (!q.strengths.trim()) q.strengths = q.desiredImage.trim()
  if (!q.audiences.trim()) q.audiences = q.targetClients.trim()
  if (!q.clientSituations.trim()) q.clientSituations = q.clientPainPoints.trim()
  if (!q.products.trim()) q.products = q.primaryBusiness.trim()
  if (!q.platforms.trim() && q.additionalInfo.trim()) q.platforms = q.additionalInfo.trim()
  return q
}

export function questionnaireProgress(
  q: PersonaQuestionnaire,
  mode: PersonaMode,
): { filled: number; total: number } {
  if (mode === 'simple') {
    const fields = SIMPLE_PREVIEW_FIELDS.map((field) => q[field.id].trim())
    return { filled: fields.filter(Boolean).length, total: fields.length }
  }
  const required = ADVANCED_REQUIRED_BY_STEP.flat()
  const filled = required.filter((key) =>
    key === 'accountGoals' ? q.accountGoals.length > 0 : q[key].trim().length > 0,
  ).length
  return { filled, total: required.length }
}

export function questionnairePreviewFields(
  q: PersonaQuestionnaire,
  mode: PersonaMode,
): Array<{ id: string; label: string; value: string }> {
  if (mode === 'simple') {
    return SIMPLE_PREVIEW_FIELDS.map((field) => ({ id: field.id, label: field.label, value: q[field.id].trim() }))
  }
  return ADVANCED_PREVIEW_FIELDS.map((field) => {
    const raw = field.id === 'keyword1' ? q.keyword1 : q[field.id]
    return { id: field.id, label: field.label, value: typeof raw === 'string' ? raw.trim() : '' }
  })
}

export function validateSimpleStep(q: PersonaQuestionnaire, step: number): Record<string, string> {
  const errors: Record<string, string> = {}
  if (step === 0) {
    if (!q.industry.trim()) errors.industry = '请填写所在行业。'
    if (!q.role.trim()) errors.role = '请填写职业身份。'
  } else if (step === 1) {
    if (!q.primaryBusiness.trim()) errors.primaryBusiness = '请用一句话说明你主要帮客户解决什么问题。'
    if (!q.targetClients.trim()) errors.targetClients = '请填写目标客户。'
  }
  return errors
}

export function validateSimpleCore(q: PersonaQuestionnaire): Record<string, string> {
  return { ...validateSimpleStep(q, 0), ...validateSimpleStep(q, 1) }
}

function isRequiredFilled(q: PersonaQuestionnaire, key: keyof PersonaQuestionnaire): boolean {
  if (key === 'accountGoals') return q.accountGoals.length > 0
  return q[key].trim().length > 0
}

export function validateAdvancedStep(q: PersonaQuestionnaire, step: number): Record<string, string> {
  const errors: Record<string, string> = {}
  const keys = ADVANCED_REQUIRED_BY_STEP[step] ?? []
  for (const key of keys) {
    if (isRequiredFilled(q, key)) continue
    errors[key] = key === 'accountGoals' ? '请至少选择一项账号目标。' : '请补充这一项后再继续。'
  }
  return errors
}

export function validateAdvancedAll(q: PersonaQuestionnaire): Record<string, string> {
  const errors: Record<string, string> = {}
  for (let step = 0; step < ADVANCED_REQUIRED_BY_STEP.length; step += 1) {
    Object.assign(errors, validateAdvancedStep(q, step))
  }
  return errors
}

export function advancedStepForField(key: string): number {
  for (let step = 0; step < ADVANCED_REQUIRED_BY_STEP.length; step += 1) {
    if ((ADVANCED_REQUIRED_BY_STEP[step] as readonly string[]).includes(key)) return step
  }
  return ADVANCED_REQUIRED_BY_STEP.length - 1
}

// ---------------------------------------------------------------------------
// 账号卡 / 主档 Markdown 解析与组合
// ---------------------------------------------------------------------------

function stripBold(text: string): string {
  return text.replace(/^\*\*(.+)\*\*$/, '$1').trim()
}

function headingTitle(line: string): string | null {
  const match = /^(#{1,3})\s+(.+)$/.exec(line.trim())
  if (!match) return null
  return match[2]
    .replace(/^[一二三四五六七八九十]+[、.．]\s*/, '')
    .replace(/^\d+[.、]\s*/, '')
    .trim()
}

function parseFields(body: string): ProfileField[] {
  const fields: ProfileField[] = []
  for (const raw of body.split(/\r?\n/)) {
    if (/^\s{2,}\S/.test(raw) && fields.length) {
      fields[fields.length - 1].value += `\n${raw.trim()}`
      continue
    }
    const line = raw.trim()
    if (!line || line.startsWith('```') || line.startsWith('>') || line.startsWith('---') || line.startsWith('|')) {
      continue
    }
    const bullet = /^[-*]\s+(.+)$/.exec(line)
    const text = bullet ? bullet[1] : line
    const kv = /^(.+?)[:：]\s*(.*)$/.exec(text)
    if (!kv) continue
    const label = stripBold(kv[1])
    const value = kv[2].trim()
    if (label && value) fields.push({ label, value })
  }
  return fields
}

function splitSections(markdown: string): Array<{ title: string; body: string }> {
  const lines = markdown.split(/\r?\n/)
  const sections: Array<{ title: string; body: string }> = []
  let current: { title: string; body: string } | null = null
  for (const line of lines) {
    const title = headingTitle(line)
    const depth = /^(#{1,3})\s+/.exec(line.trim())?.[1].length ?? 0
    if (title && depth >= 2) {
      if (current) sections.push(current)
      current = { title, body: '' }
      continue
    }
    if (current) current.body += `${line}\n`
  }
  if (current) sections.push(current)
  return sections
}

function findSection(
  sections: Array<{ title: string; body: string }>,
  matchers: string[],
): { title: string; body: string } | undefined {
  return sections.find((section) =>
    matchers.some((matcher) => section.title === matcher || section.title.includes(matcher)),
  )
}

function blockFromSection(
  section: { title: string; body: string } | undefined,
  fallbackTitle: string,
): NamedFieldBlock {
  return {
    title: section?.title || fallbackTitle,
    fields: section ? parseFields(section.body) : [],
  }
}

export function parseAccountCard(markdown: string): ParsedAccountCard | null {
  const trimmed = markdown.trim()
  if (!trimmed) return null
  const sections = splitSections(trimmed)
  if (sections.length < 4) return null
  const advantages = blockFromSection(findSection(sections, ['人物优势']), '一、人物优势')
  const audience = blockFromSection(findSection(sections, ['目标人群与需求']), '二、目标人群与需求')
  const positioning: Record<PositioningId, NamedFieldBlock> = {
    A: blockFromSection(findSection(sections, ['定位方案 A', '专业权威型']), '定位方案 A：专业权威型'),
    B: blockFromSection(findSection(sections, ['定位方案 B', '垂直细分型']), '定位方案 B：垂直细分型'),
    C: blockFromSection(findSection(sections, ['定位方案 C', '实战差异化型']), '定位方案 C：实战差异化型'),
  }
  const packaging: Record<PackagingId, NamedFieldBlock> = {
    professional: blockFromSection(
      sections.find((section) => section.title === '专业型' || /^专业型/.test(section.title)),
      '专业型',
    ),
    warm: blockFromSection(
      sections.find((section) => section.title === '亲和型' || section.title.includes('亲和型')),
      '亲和型',
    ),
    differentiated: blockFromSection(
      sections.find(
        (section) =>
          section.title === '差异化型' ||
          (/差异化型/.test(section.title) && !/定位方案|实战差异化/.test(section.title)),
      ),
      '差异化型',
    ),
  }
  const redlines = blockFromSection(
    findSection(sections, ['禁止事项与表达红线', '表达红线']),
    '五、禁止事项与表达红线',
  )
  return { advantages, audience, positioning, packaging, redlines }
}

export function fieldValue(block: NamedFieldBlock | undefined, label: string): string {
  return (
    block?.fields.find(
      (field) => field.label === label || field.label.includes(label) || label.includes(field.label),
    )?.value ?? ''
  )
}

export function moduleFields(moduleId: AccountCardModuleId): readonly string[] {
  if (moduleId === 'advantages') return ADVANTAGE_FIELDS
  if (moduleId === 'audience') return AUDIENCE_FIELDS
  if (moduleId === 'positioning') return POSITIONING_FIELDS
  if (moduleId === 'packaging') return PACKAGING_FIELDS
  return REDLINE_FIELDS
}

function renderFields(fields: ProfileField[]): string {
  return fields
    .map((field) => `- ${field.label}：${field.value.replace(/\r?\n+/g, ' ').trim()}`)
    .join('\n')
}

function pickFields(block: NamedFieldBlock, labels: readonly string[]): ProfileField[] {
  return labels.map((label) => {
    const hit = block.fields.find(
      (field) => field.label === label || field.label.includes(label) || label.includes(field.label),
    )
    return { label, value: hit?.value?.trim() || '暂无' }
  })
}

export function composeMainProfile(
  parsed: ParsedAccountCard,
  positioningId: PositioningId,
  packagingId: PackagingId,
): string {
  const positioning = parsed.positioning[positioningId]
  const packaging = parsed.packaging[packagingId]
  const positioningTitle = `三、人设定位方案｜方案 ${positioningId}：${POSITIONING_LABELS[positioningId]}`
  const packagingTitle = `四、账号包装建议｜${PACKAGING_LABELS[packagingId]}`
  return [
    '# 人设定位 Profile',
    '',
    '## 一、人物优势',
    renderFields(pickFields(parsed.advantages, ADVANTAGE_FIELDS)),
    '',
    '## 二、目标人群与需求',
    renderFields(pickFields(parsed.audience, AUDIENCE_FIELDS)),
    '',
    `## ${positioningTitle}`,
    renderFields(pickFields(positioning, POSITIONING_FIELDS)),
    '',
    `## ${packagingTitle}`,
    renderFields(pickFields(packaging, PACKAGING_FIELDS)),
    '',
    '## 五、禁止事项与表达红线',
    renderFields(pickFields(parsed.redlines, REDLINE_FIELDS)),
  ].join('\n')
}

export function parseMainProfile(markdown: string): ParsedMainProfile | null {
  const sections = splitSections(markdown)
  if (
    !sections.some((section) =>
      /人设定位方案|定位方案|账号包装建议|人物优势|目标人群与需求|禁止事项与表达红线/.test(section.title),
    )
  ) {
    return null
  }
  const positioningSection = findSection(sections, ['人设定位方案', '定位方案'])
  const packagingSection = findSection(sections, ['账号包装建议'])
  const positioningId = POSITIONING_IDS.find((id) => positioningSection?.title.includes(`方案 ${id}`))
  const packagingId = PACKAGING_IDS.find((id) => packagingSection?.title.includes(PACKAGING_LABELS[id]))
  return {
    advantages: blockFromSection(findSection(sections, ['人物优势']), '一、人物优势'),
    audience: blockFromSection(findSection(sections, ['目标人群与需求']), '二、目标人群与需求'),
    positioning: blockFromSection(positioningSection, '三、人设定位方案'),
    packaging: blockFromSection(packagingSection, '四、账号包装建议'),
    redlines: blockFromSection(findSection(sections, ['禁止事项与表达红线', '表达红线']), '五、禁止事项与表达红线'),
    positioningId,
    packagingId,
  }
}

export function patchMainProfileModule(
  markdown: string,
  moduleId: AccountCardModuleId,
  fields: ProfileField[],
): string {
  if (!parseMainProfile(markdown)) return markdown
  const matchers: Record<AccountCardModuleId, RegExp> = {
    advantages: /人物优势/,
    audience: /目标人群与需求/,
    positioning: /人设定位方案|定位方案/,
    packaging: /账号包装建议/,
    redlines: /禁止事项与表达红线|表达红线/,
  }
  const lines = markdown.split(/\r?\n/)
  const start = lines.findIndex((line) => {
    const title = headingTitle(line)
    return title !== null && /^#{2,3}\s/.test(line.trim()) && matchers[moduleId].test(title)
  })
  const format = (field: ProfileField) => `- ${field.label}：${field.value.trim().replace(/\r?\n/g, '\n  ')}`
  if (start < 0) {
    const titles: Record<AccountCardModuleId, string> = {
      advantages: '一、人物优势',
      audience: '二、目标人群与需求',
      positioning: '三、人设定位方案',
      packaging: '四、账号包装建议',
      redlines: '五、禁止事项与表达红线',
    }
    return `${markdown.trimEnd()}\n\n## ${titles[moduleId]}\n${fields.map(format).join('\n')}\n`
  }
  let end = start + 1
  while (end < lines.length && !/^#{1,3}\s/.test(lines[end].trim())) end += 1
  const section = lines.slice(start + 1, end)
  const pending = new Map(fields.map((field) => [field.label, field]))
  const updated: string[] = []
  for (let i = 0; i < section.length; i += 1) {
    const match = /^\s*[-*]\s+(.+?)[:：]/.exec(section[i])
    const label = match ? stripBold(match[1]) : ''
    const field = pending.get(label)
    if (!field) {
      updated.push(section[i])
      continue
    }
    updated.push(format(field))
    pending.delete(label)
    while (i + 1 < section.length && /^\s{2,}\S/.test(section[i + 1])) i += 1
  }
  if (pending.size) updated.push(...[...pending.values()].map(format))
  return [...lines.slice(0, start + 1), ...updated, ...lines.slice(end)].join('\n')
}

// ---------------------------------------------------------------------------
// 写作记忆（本地纯函数，适配自补丁 02 的界面逻辑）
// ---------------------------------------------------------------------------

export interface SourcedSentence {
  text: string
  source: 'sample' | 'correction'
  length: number
}

export interface WritingAnalysis {
  sentenceCount: number
  avgLength: number
  shortCount: number
  longCount: number
  exclamations: number
  questions: number
  features: string[]
  avoidItems: string[]
  lines: string[]
}

export interface WritingExtraction {
  summary: string
  identity: string
  advantages: string[]
  alignedFields: Array<{ field: string; label: string; value: string; source: string }>
  originalSentences: SourcedSentence[]
  analysis: WritingAnalysis
  candidates: WritingMemoryRule[]
  unchanged: string[]
  todoItems: string[]
}

export type CandidateDecision = 'accept' | 'reject'

export type PersonaMemorySource = Pick<
  PersonaRecord,
  'name' | 'content' | 'formData' | 'writingStyle' | 'writingSamples' | 'writingMemory' | 'summary' | 'updatedAt'
>

function resolveClock(options?: MemoryClockOptions): { now: () => string; nextId: (prefix: string) => string } {
  const now = options?.now ?? (() => new Date().toISOString())
  let sequence = 0
  const nextId =
    options?.nextId ??
    ((prefix: string) => `${prefix}_${Date.now().toString(36)}_${(sequence += 1).toString(36)}`)
  return { now, nextId }
}

function inline(text: string, max = 90): string {
  const flattened = text.replace(/\s+/g, ' ').trim()
  return flattened.length > max ? `${flattened.slice(0, max)}…` : flattened
}

function normalizeKey(text: string): string {
  return text.replace(/[\s\p{P}]/gu, '').toLowerCase()
}

function countChars(text: string): number {
  return text.replace(/[\s\p{P}]/gu, '').length
}

function splitSentences(text: string): string[] {
  return (text.match(/[^。！？!?；;…\n]+[。！？!?；;…]?/g) ?? [])
    .map((item) => item.trim())
    .filter((item) => countChars(item) >= 2 && !/^[-—_=]+$/.test(item))
}

function splitClauses(text: string): string[] {
  return text
    .split(/[，,。；;\n]+/)
    .map((item) => item.trim())
    .filter((item) => countChars(item) >= 2)
}

function composeStyleFromRules(rules: WritingMemoryRule[]): string {
  return rules
    .map((rule) => {
      if (rule.source === 'legacy' || rule.source === 'manual') return rule.text
      return `${rule.text}（依据：${rule.basis}；适用：${rule.scope}）`
    })
    .filter(Boolean)
    .join('\n')
}

export function cloneWritingMemory(memory?: WritingMemoryState | null): WritingMemoryState | undefined {
  if (!memory) return undefined
  return {
    ...memory,
    rules: (memory.rules ?? []).map((rule) => ({ ...rule })),
    pendingCandidates: (memory.pendingCandidates ?? []).map((rule) => ({ ...rule })),
    rejected: (memory.rejected ?? []).map((rule) => ({ ...rule })),
    todoItems: [...(memory.todoItems ?? [])],
    lastAnalysis: memory.lastAnalysis ? [...memory.lastAnalysis] : undefined,
    lastSentences: memory.lastSentences ? [...memory.lastSentences] : undefined,
    versions: (memory.versions ?? []).map((version) => ({
      ...version,
      rules: (version.rules ?? []).map((rule) => ({ ...rule })),
    })),
  }
}

export function buildPersonaSummary(source: PersonaMemorySource): {
  summary: string
  identity: string
  advantages: string[]
  alignedFields: Array<{ field: string; label: string; value: string; source: string }>
  todoItems: string[]
} {
  const q = normalizeQuestionnaire(source.formData)
  const name = q.publicName.trim() || source.name.trim() || '未命名账号'
  const identityParts = [name]
  const occupation = q.occupation.trim() || q.role.trim()
  if (occupation) identityParts.push(occupation)
  if (q.industry.trim() && q.industry.trim() !== occupation) identityParts.push(q.industry.trim())
  if (q.audiences.trim()) identityParts.push(`面向${inline(q.audiences, 50)}`)
  const identity = identityParts.join('，')

  const advantages: string[] = []
  if (q.cases.trim()) advantages.push(`做过：${inline(q.cases)}`)
  if (q.results.trim()) advantages.push(`结果：${inline(q.results)}`)
  if (q.strengths.trim()) advantages.push(`优势：${inline(q.strengths)}`)
  const problem = q.clientSituations.trim() || q.clientPainPoints.trim()
  if (problem) advantages.push(`能解决：${inline(problem)}`)
  if (q.methods.trim()) advantages.push(`方法：${inline(q.methods)}`)

  const summary = [
    `${identity}。`,
    advantages.length ? `${advantages.join('；')}。` : '优势尚未补充做过的事与能解决的问题。',
  ].join('')

  const todoItems: string[] = []
  if (!occupation) todoItems.push('身份缺少职业/身份字段，摘要需补“是谁”')
  if (!q.audiences.trim()) todoItems.push('目标人群未填，摘要无法说明对谁说话')
  if (q.strengths.trim() && !q.cases.trim() && !q.results.trim()) {
    todoItems.push('优势目前只有自述，缺“做过的事或结果”依据，建议补一条案例')
  } else if (!q.cases.trim() && !q.results.trim()) {
    todoItems.push('尚未填写案例或结果，优势暂时无法用事实支撑')
  }
  if (!q.styleRedlines.trim()) todoItems.push('问卷未填风格避用项，可在“明确纠正”里补一条')

  const alignedFields: Array<{ field: string; label: string; value: string; source: string }> = []
  const addField = (field: string, label: string, value: string, source = '人设问卷') => {
    if (value.trim()) alignedFields.push({ field, label, value: inline(value, 120), source })
  }
  addField('publicName', '账号名', q.publicName)
  addField('occupation', '职业身份', q.occupation)
  addField('industry', '行业', q.industry)
  addField('audiences', '目标人群', q.audiences)
  addField('clientSituations', '客户处境/困扰', problem)
  addField('cases', '做过的事', q.cases)
  addField('results', '结果', q.results)
  addField('strengths', '优势', q.strengths)
  addField('methods', '方法/交付', q.methods)
  addField('styleRedlines', '风格避用', q.styleRedlines)

  return { summary, identity, advantages, alignedFields, todoItems }
}

export function normalizeWritingMemory(
  source: PersonaMemorySource,
  options?: MemoryClockOptions,
): WritingMemoryState {
  const stored = source.writingMemory
  const style = source.writingStyle?.trim() ?? ''
  const base = buildPersonaSummary(source)
  const storedRules = Array.isArray(stored?.rules) ? stored.rules : []
  const rules: WritingMemoryRule[] = storedRules.length
    ? storedRules.map((rule) => ({ ...rule }))
    : style
      ? [
          {
            id: 'legacy-style',
            text: style,
            basis: '作者此前已确认的写法',
            scope: '全部内容',
            source: 'legacy',
          },
        ]
      : []
  const clock = resolveClock(options)
  return {
    summary: stored?.summary?.trim() || base.summary,
    rules,
    pendingCandidates: Array.isArray(stored?.pendingCandidates)
      ? stored.pendingCandidates.map((rule) => ({ ...rule }))
      : [],
    rejected: Array.isArray(stored?.rejected) ? stored.rejected.map((rule) => ({ ...rule })) : [],
    todoItems: Array.isArray(stored?.todoItems) && stored.todoItems.length ? [...stored.todoItems] : base.todoItems,
    lastAnalysis: Array.isArray(stored?.lastAnalysis) ? [...stored.lastAnalysis] : undefined,
    lastSentences: Array.isArray(stored?.lastSentences) ? [...stored.lastSentences] : undefined,
    versions: Array.isArray(stored?.versions)
      ? stored.versions.map((version) => ({ ...version, rules: version.rules.map((rule) => ({ ...rule })) }))
      : [],
    updatedAt: stored?.updatedAt || source.updatedAt || clock.now(),
  }
}

export function extractWritingMemory(
  source: PersonaMemorySource,
  samples: string | undefined,
  correction: string | undefined,
  options?: MemoryClockOptions,
): WritingExtraction {
  const clock = resolveClock(options)
  const base = buildPersonaSummary(source)
  const memory = normalizeWritingMemory(source, options)
  const sampleText = (samples ?? '').trim()
  const correctionText = (correction ?? '').trim()
  const sampleSentences = splitSentences(sampleText)
  const correctionClauses = splitClauses(correctionText)

  const originalSentences: SourcedSentence[] = [
    ...sampleSentences.map((text) => ({ text, source: 'sample' as const, length: countChars(text) })),
    ...correctionClauses.map((text) => ({ text, source: 'correction' as const, length: countChars(text) })),
  ].slice(0, 40)

  const lengths = sampleSentences.map(countChars)
  const sentenceCount = lengths.length
  const avgLength = sentenceCount
    ? Math.round((lengths.reduce((sum, n) => sum + n, 0) / sentenceCount) * 10) / 10
    : 0
  const shortCount = lengths.filter((n) => n <= 18).length
  const longCount = lengths.filter((n) => n >= 28).length
  const exclamations = (sampleText.match(/[！!]/g) ?? []).length
  const questions = sampleSentences.filter((s) => /[？?]/.test(s)).length
  const firstPersonSentences = sampleSentences.filter((s) =>
    /(^|[，,。！？!?；;\s])我(?![们]?[^]*?[们])|我们/.test(s),
  )
  const colloquialHits = sampleText.match(/(就|直接|还是|其实|照着|就行|不用|别)/g) ?? []
  const styleRedlineClauses = splitClauses(normalizeQuestionnaire(source.formData).styleRedlines)

  const avoidItems = Array.from(
    new Set([
      ...styleRedlineClauses,
      ...correctionClauses.filter((clause) => /^(不要|别|少用|不写|避免|不要用)/.test(clause)),
    ]),
  )

  const features: string[] = []
  if (sentenceCount) {
    if (avgLength <= 20) features.push('短句为主')
    else if (avgLength >= 27) features.push('长句展开')
    else features.push('长短句交错')
    if (exclamations === 1 && sentenceCount >= 4) features.push('感叹号很少')
    if (questions > 0) features.push('使用问句开头或转入')
    if (firstPersonSentences.length > 0) features.push('第一人称讲述')
    if (colloquialHits.length >= 2) features.push('口语化用词')
  }
  const lines = [
    sentenceCount
      ? `句长：样文 ${sentenceCount} 句，平均 ${avgLength} 字；短句 ${shortCount}/${sentenceCount}，长句 ${longCount}/${sentenceCount}`
      : '句长：本次未提供有效样文句子',
    `语气：感叹号 ${exclamations} 个，问句 ${questions} 个，第一人称 ${firstPersonSentences.length} 句`,
    `用词：${features.length ? features.join('、') : '样本不足，暂不归纳'}`,
    `避用项：${avoidItems.length ? avoidItems.join('；') : '问卷未填，暂以样文观察为准'}`,
  ]

  const candidates: WritingMemoryRule[] = []
  const unchanged: string[] = []
  const existingKeys = new Set(memory.rules.map((rule) => normalizeKey(rule.text)))
  const rejectedKeys = new Set(memory.rejected.map((rule) => normalizeKey(rule.text)))
  const push = (
    text: string,
    basis: string,
    scope: string,
    ruleSource: WritingMemoryRule['source'],
  ) => {
    const clean = text.trim()
    const key = normalizeKey(clean)
    if (!clean || !key) return
    if (rejectedKeys.has(key)) return
    if (existingKeys.has(key)) {
      if (!unchanged.includes(clean)) unchanged.push(clean)
      return
    }
    if (candidates.some((item) => normalizeKey(item.text) === key)) return
    candidates.push({
      id: clock.nextId('cand'),
      text: clean,
      basis: inline(basis, 140),
      scope,
      source: ruleSource,
      createdAt: clock.now(),
    })
  }

  if (sentenceCount) {
    const shortest = [...sampleSentences].sort((a, b) => countChars(a) - countChars(b))[0]
    const longest = [...sampleSentences].sort((a, b) => countChars(b) - countChars(a))[0]
    if (avgLength <= 20 && shortCount / sentenceCount >= 0.5) {
      push(
        '以短句为主，直接交代事情和安排，少绕弯',
        `原句「${shortest}」；${shortCount}/${sentenceCount} 句为短句，平均 ${avgLength} 字`,
        '朋友圈 / 短内容',
        'sample',
      )
    } else if (avgLength >= 27) {
      push(
        '句子可适当展开，先把缘由说清楚，再给安排',
        `原句「${longest}」；平均 ${avgLength} 字，长句 ${longCount}/${sentenceCount}`,
        '朋友圈 / 长内容',
        'sample',
      )
    } else {
      push(
        '长短句交错，按信息自然分段',
        `原句「${shortest}」；平均 ${avgLength} 字`,
        '朋友圈 / 通用内容',
        'sample',
      )
    }
    if (exclamations === 0 && sentenceCount >= 2) {
      push(
        '少用感叹号，不靠情绪词撑语气',
        `样文 ${sentenceCount} 句未出现感叹号`,
        '所有公开内容',
        'sample',
      )
    }
    const qSentence = sampleSentences.find((s) => /[？?]/.test(s))
    if (qSentence) {
      push('可以用提问或具体情境开头，再转入安排', `原句「${qSentence}」`, '朋友圈', 'sample')
    } else if (sentenceCount >= 2) {
      push('少用设问，直接陈述事情和安排', `样文 ${sentenceCount} 句未出现问句`, '朋友圈', 'sample')
    }
    if (firstPersonSentences.length) {
      push(
        '以第一人称直接讲述自己的安排或经历',
        `原句「${firstPersonSentences[0]}」`,
        '朋友圈 / 个人账号',
        'sample',
      )
    }
    if (colloquialHits.length >= 2) {
      push(
        '用词偏口语，少用书面连接词',
        `原句「${sampleSentences[0]}」；命中 ${colloquialHits.length} 处口语表达`,
        '朋友圈',
        'sample',
      )
    }
  }

  for (const clause of styleRedlineClauses) {
    push(clause, `问卷风格红线原句：「${clause}」`, '所有内容', 'questionnaire')
  }
  for (const clause of correctionClauses) {
    push(clause, `本次明确纠正原句：「${clause}」`, '当前账号同类内容', 'correction')
  }

  const todoItems = [...base.todoItems]
  const pushTodo = (item: string) => {
    if (item && !todoItems.includes(item)) todoItems.push(item)
  }
  if (!sentenceCount) pushTodo('还没有作者样文；可先粘贴 2–3 条已发布的同类朋友圈再提取')
  if (!correctionText) pushTodo('没有明确纠正时，候选规则只来自问卷与样文，确认前不会写回')
  if (!candidates.length && (sentenceCount || correctionClauses.length)) {
    pushTodo('本次没有发现新的候选规则；已有规则或已拒绝项不会重复出现')
  }

  return {
    summary: base.summary,
    identity: base.identity,
    advantages: base.advantages,
    alignedFields: base.alignedFields,
    originalSentences,
    analysis: {
      sentenceCount,
      avgLength,
      shortCount,
      longCount,
      exclamations,
      questions,
      features,
      avoidItems,
      lines,
    },
    candidates,
    unchanged,
    todoItems,
  }
}

/** 只把候选与摘要保存为“待确认”，不改动当前 writingStyle。 */
export function previewWritingMemory(
  source: PersonaMemorySource,
  samples: string | undefined,
  correction: string | undefined,
  options?: MemoryClockOptions,
): WritingMemoryUpdate & { extraction: WritingExtraction } {
  const clock = resolveClock(options)
  const memory = normalizeWritingMemory(source, options)
  const extraction = extractWritingMemory(source, samples, correction, options)
  const writingMemory: WritingMemoryState = {
    ...memory,
    summary: extraction.summary,
    todoItems: extraction.todoItems,
    lastAnalysis: extraction.analysis.lines,
    lastSentences: extraction.originalSentences.map(
      (item) => `${item.source === 'correction' ? '明确纠正' : '样文'}：${item.text}`,
    ),
    pendingCandidates: extraction.candidates,
    updatedAt: clock.now(),
  }
  return {
    writingStyle: source.writingStyle ?? '',
    writingSamples: (samples ?? '').trim(),
    writingMemory,
    summary: source.summary,
    extraction,
  }
}

/** 确认候选：采用项进入规则并生成版本；拒绝项只记录，不改变 writingStyle。 */
export function confirmWritingMemory(
  source: PersonaMemorySource,
  decisions: Record<string, CandidateDecision>,
  pendingOverride?: WritingMemoryRule[],
  options?: MemoryClockOptions,
): WritingMemoryUpdate & { acceptedCount: number; rejectedCount: number } {
  const clock = resolveClock(options)
  const memory = normalizeWritingMemory(source, options)
  const pending = pendingOverride ?? memory.pendingCandidates
  const accepted = pending.filter((candidate) => decisions[candidate.id] !== 'reject')
  const rejected = pending.filter((candidate) => decisions[candidate.id] === 'reject')
  const existingKeys = new Set(memory.rules.map((rule) => normalizeKey(rule.text)))
  const newAccepted = accepted.filter((rule) => !existingKeys.has(normalizeKey(rule.text)))
  const baseSummary = memory.summary || buildPersonaSummary(source).summary
  const nextRules = [...memory.rules, ...newAccepted]
  const oldStyle = source.writingStyle?.trim() ?? ''
  const nextStyle = newAccepted.length ? composeStyleFromRules(nextRules) : oldStyle

  const rejectedKeys = new Set(memory.rejected.map((rule) => normalizeKey(rule.text)))
  const nextRejected = [
    ...memory.rejected,
    ...rejected
      .filter((rule) => !rejectedKeys.has(normalizeKey(rule.text)))
      .map((rule) => ({
        ...rule,
        id: clock.nextId('rej'),
        source: rule.source ?? 'sample',
      })),
  ]

  let versions = [...memory.versions]
  if (newAccepted.length && nextStyle !== oldStyle) {
    const changedAt = clock.now()
    if (!versions.length && (oldStyle || memory.rules.length)) {
      versions.push({
        id: clock.nextId('ver'),
        label: '变更前',
        createdAt: changedAt,
        summary: baseSummary,
        writingStyle: oldStyle,
        rules: memory.rules.map((rule) => ({ ...rule })),
      })
    }
    versions = [
      {
        id: clock.nextId('ver'),
        label: '确认写作规则',
        createdAt: changedAt,
        summary: baseSummary,
        writingStyle: nextStyle,
        rules: nextRules.map((rule) => ({ ...rule })),
      },
      ...versions,
    ]
  }

  const writingMemory: WritingMemoryState = {
    ...memory,
    summary: baseSummary,
    rules: nextRules,
    pendingCandidates: [],
    rejected: nextRejected,
    versions,
    updatedAt: clock.now(),
  }
  return {
    writingStyle: nextStyle,
    writingSamples: source.writingSamples ?? '',
    writingMemory,
    summary: source.summary,
    acceptedCount: newAccepted.length,
    rejectedCount: rejected.length,
  }
}

/** 手动保存写作资料：写法变化时留存版本，避免旧写法无迹可回。 */
export function applyManualWritingEdit(
  source: PersonaMemorySource,
  data: { writingStyle: string; writingSamples: string },
  options?: MemoryClockOptions,
): WritingMemoryUpdate {
  const clock = resolveClock(options)
  const memory = normalizeWritingMemory(source, options)
  const oldStyle = source.writingStyle?.trim() ?? ''
  const nextStyle = data.writingStyle.trim()
  const nextSamples = data.writingSamples.trim()
  const summary = memory.summary || buildPersonaSummary(source).summary
  let nextRules = memory.rules
  let versions = memory.versions
  let pendingCandidates = memory.pendingCandidates

  if (nextStyle !== oldStyle) {
    nextRules = nextStyle
      ? [
          {
            id: clock.nextId('manual'),
            text: nextStyle,
            basis: '作者手动维护',
            scope: '全部内容',
            source: 'manual',
            createdAt: clock.now(),
          },
        ]
      : []
    pendingCandidates = []
    const changedAt = clock.now()
    if (!versions.length && (oldStyle || memory.rules.length)) {
      versions = [
        {
          id: clock.nextId('ver'),
          label: '变更前',
          createdAt: changedAt,
          summary,
          writingStyle: oldStyle,
          rules: memory.rules.map((rule) => ({ ...rule })),
        },
        ...versions,
      ]
    }
    const version: WritingMemoryVersion = {
      id: clock.nextId('ver'),
      label: '手动修改写作资料',
      createdAt: changedAt,
      summary,
      writingStyle: nextStyle,
      rules: nextRules.map((rule) => ({ ...rule })),
    }
    versions = [version, ...versions]
  }

  return {
    writingStyle: nextStyle,
    writingSamples: nextSamples,
    summary: source.summary,
    writingMemory: {
      ...memory,
      summary,
      rules: nextRules,
      pendingCandidates,
      versions,
      updatedAt: clock.now(),
    },
  }
}

/** 回退到指定版本：恢复摘要、规则与 writingStyle，并追加一条回退快照。 */
export function rollbackWritingMemory(
  source: PersonaMemorySource,
  versionId: string,
  options?: MemoryClockOptions,
): (WritingMemoryUpdate & { restoredLabel: string }) | null {
  const clock = resolveClock(options)
  const memory = normalizeWritingMemory(source, options)
  const target = memory.versions.find((version) => version.id === versionId)
  if (!target) return null
  const rules = target.rules.map((rule) => ({ ...rule }))
  const version: WritingMemoryVersion = {
    id: clock.nextId('ver'),
    label: `回退：${target.label}`,
    createdAt: clock.now(),
    summary: target.summary,
    writingStyle: target.writingStyle,
    rules: rules.map((rule) => ({ ...rule })),
  }
  const writingMemory: WritingMemoryState = {
    ...memory,
    summary: target.summary || memory.summary,
    rules,
    pendingCandidates: [],
    versions: [version, ...memory.versions],
    updatedAt: clock.now(),
  }
  return {
    writingStyle: target.writingStyle,
    writingSamples: source.writingSamples ?? '',
    writingMemory,
    summary: target.summary || source.summary,
    restoredLabel: target.label,
  }
}

// ---------------------------------------------------------------------------
// 人设记录：初始样例、派生展示、不可变更新
// ---------------------------------------------------------------------------

function nowIso(): string {
  return new Date().toISOString()
}

export function createInitialRecords(): PersonaRecord[] {
  const parsedCandidates = parseAccountCard(DEMO_CANDIDATES_MARKDOWN)
  const mainContent = parsedCandidates
    ? composeMainProfile(parsedCandidates, 'B', 'warm')
    : DEMO_CANDIDATES_MARKDOWN
  const mainSummary = parsedCandidates
    ? fieldValue(parsedCandidates.positioning.B, '一句话专业定位')
    : '正在用 AI 做业务增长的操盘手，把做过的事讲明白'

  const main: PersonaRecord = {
    id: DEMO_PERSONA_ID,
    name: '四海 · AI落地创业者',
    mode: 'advanced',
    isActive: true,
    content: mainContent,
    candidatesMarkdown: DEMO_CANDIDATES_MARKDOWN,
    formData: normalizeQuestionnaire(DEMO_QUESTIONNAIRE),
    summary: mainSummary,
    selectedPositioning: 'B',
    selectedPackaging: 'warm',
    legacyContent: LEGACY_ORIGINAL_SAMPLE,
    writingStyle: DEMO_WRITING_STYLE,
    writingSamples: DEMO_WRITING_SAMPLES,
    writingMemory: cloneWritingMemory(DEMO_WRITING_MEMORY_SEED),
    updatedAt: DEMO_UPDATED_AT,
    questionnaireStep: 0,
  }

  const selecting: PersonaRecord = {
    id: DEMO_SELECT_PERSONA_ID,
    name: '增长头马 · 公众号人设',
    mode: 'simple',
    isActive: false,
    content: '',
    candidatesMarkdown: DEMO_CANDIDATES_MARKDOWN,
    formData: normalizeQuestionnaire(DRAFT_SELECT_QUESTIONNAIRE),
    summary: '',
    writingStyle: '',
    writingSamples: '',
    updatedAt: DRAFT_SELECT_UPDATED_AT,
    questionnaireStep: 0,
  }

  const draft: PersonaRecord = {
    id: DEMO_DRAFT_PERSONA_ID,
    name: '四海AI增长圈 · 草稿',
    mode: 'simple',
    isActive: false,
    content: '',
    candidatesMarkdown: '',
    formData: normalizeQuestionnaire(SIMPLE_DRAFT_QUESTIONNAIRE),
    summary: '',
    writingStyle: '',
    writingSamples: '',
    updatedAt: DRAFT_SIMPLE_UPDATED_AT,
    questionnaireStep: 0,
  }

  return [main, selecting, draft]
}

export function phaseOf(record: PersonaRecord | null | undefined): PersonaWorkPhase {
  if (!record) return 'questionnaire'
  if (record.content.trim()) return 'profile'
  if (record.candidatesMarkdown.trim()) return 'select'
  return 'questionnaire'
}

export function displayNameOf(record: PersonaRecord): string {
  return record.name
}

export function displaySummaryOf(record: PersonaRecord, fallback = '尚未添加简介'): string {
  const summary = record.summary?.trim()
  if (summary && !/^user\s+profile$/i.test(summary)) return summary
  const form = normalizeQuestionnaire(record.formData)
  return form.role.trim() || form.industry.trim() || fallback
}

export function positioningNameOf(record: PersonaRecord): string {
  const parsed = parseMainProfile(record.content)
  if (record.selectedPositioning) {
    return `方案 ${record.selectedPositioning}｜${POSITIONING_LABELS[record.selectedPositioning]}`
  }
  const label = parsed?.positioning.title.split('｜')[1]
  return label || record.summary || '待定'
}

export function packagingNameOf(record: PersonaRecord): string {
  if (record.selectedPackaging) return PACKAGING_LABELS[record.selectedPackaging]
  const parsed = parseMainProfile(record.content)
  return parsed?.packaging.title.split('｜')[1] || '—'
}

export function validateRecordName(name: string): string | null {
  return name.trim() ? null : '请输入档案名称。'
}

export function renameRecord(records: PersonaRecord[], id: string, name: string): PersonaRecord[] {
  const nextName = name.trim()
  if (!nextName) throw new Error('请输入档案名称。')
  return records.map((record) => (record.id === id ? { ...record, name: nextName } : record))
}

export function setDefaultRecord(records: PersonaRecord[], id: string): PersonaRecord[] {
  if (!records.some((record) => record.id === id)) return records
  return records.map((record) => ({ ...record, isActive: record.id === id }))
}

export function upsertRecord(records: PersonaRecord[], record: PersonaRecord): PersonaRecord[] {
  const exists = records.some((item) => item.id === record.id)
  return exists ? records.map((item) => (item.id === record.id ? record : item)) : [record, ...records]
}

export function createRecordFromForm(
  form: PersonaQuestionnaire,
  mode: PersonaMode,
  existingIds: readonly string[],
  options?: { now?: string },
): PersonaRecord {
  const data = cloneQuestionnaire(form)
  let index = existingIds.length + 1
  let id = `persona-new-${index}`
  while (existingIds.includes(id)) {
    index += 1
    id = `persona-new-${index}`
  }
  return {
    id,
    name: data.publicName.trim() || data.role.trim() || data.industry.trim() || '未命名人设',
    mode,
    isActive: false,
    content: '',
    candidatesMarkdown: '',
    formData: data,
    summary: '',
    writingStyle: '',
    writingSamples: '',
    updatedAt: options?.now ?? nowIso(),
    questionnaireStep: 0,
  }
}

export function applyMainCombo(
  record: PersonaRecord,
  positioning: PositioningId,
  packaging: PackagingId,
  options?: { now?: string },
): PersonaRecord {
  const parsed = parseAccountCard(record.candidatesMarkdown)
  if (!parsed) throw new Error('候选方案内容缺失，无法保存主定位与表达风格。')
  const content = composeMainProfile(parsed, positioning, packaging)
  const summary = fieldValue(parsed.positioning[positioning], '一句话专业定位') || record.name
  return {
    ...record,
    content,
    selectedPositioning: positioning,
    selectedPackaging: packaging,
    summary,
    updatedAt: options?.now ?? nowIso(),
  }
}

export function applyModuleEdit(
  record: PersonaRecord,
  moduleId: AccountCardModuleId,
  fields: ProfileField[],
  options?: { now?: string },
): PersonaRecord {
  if (!parseMainProfile(record.content)) {
    throw new Error('当前档案不是结构化人设主档，无法按模块保存。')
  }
  return {
    ...record,
    content: patchMainProfileModule(record.content, moduleId, fields),
    updatedAt: options?.now ?? nowIso(),
  }
}

export function applyWritingUpdate(
  record: PersonaRecord,
  update: WritingMemoryUpdate,
  options?: { now?: string },
): PersonaRecord {
  return {
    ...record,
    writingStyle: update.writingStyle,
    writingSamples: update.writingSamples,
    writingMemory: cloneWritingMemory(update.writingMemory),
    summary: update.summary.trim() || record.summary,
    updatedAt: options?.now ?? nowIso(),
  }
}

/** 生成阶段完成时载入预置候选方案（不调用任何模型）。 */
export function applySampleCandidates(record: PersonaRecord, options?: { now?: string }): PersonaRecord {
  return {
    ...record,
    candidatesMarkdown: DEMO_CANDIDATES_MARKDOWN,
    updatedAt: options?.now ?? nowIso(),
  }
}

export function formatDateTime(iso: string): string {
  if (!iso) return ''
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(iso)
  if (match) return `${match[1]} ${match[2]}`
  return iso
}

export function formatDate(iso: string): string {
  if (!iso) return ''
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(iso)
  return match ? match[1] : iso
}
