import { createPreviewNotice } from '../../../local/ui-reference/index.ts'
import {
  CONFIG_STEPS,
  DEFAULT_PERSONA_ID,
  EMPTY_DEMO_WEEK_START,
  INITIAL_ACTIVE_DATE,
  INITIAL_WEEK_RANGE,
  INITIAL_WEEK_START,
  MOMENTS_COPY_STAGES,
  MOMENTS_PLAN_STAGES,
  QUICK_IDEAS,
  QUICK_INITIAL_WORKS,
  QUICK_SAMPLE_MATERIALS,
  QUICK_VOICE_SAMPLE,
  SAMPLE_PERSONAS,
  VERSION_LABELS,
  buildDayContentDrafts,
  buildPlanItems,
  buildRewrittenDayVersions,
  contentDirectionOptions,
  createDefaultConfigForm,
  createExampleConfigForm,
  createInitialWeeks,
  createQuickProducts,
  createWeekRecordFromConfig,
  formatWeekLabel,
  momentsCategoryById,
  parseDateKey,
  shiftMonth,
  shiftWeekStart,
  weekRangeOf,
} from './fixtures.ts'
import type {
  ConfigAssistField,
  DayGoalStatus,
  FeedbackBackTo,
  FeedbackCode,
  FeedbackState,
  MomentsCalendarIndex,
  MomentsContent,
  MomentsNotice,
  MomentsRefState,
  MomentsRefView,
  MomentsRunKind,
  MomentsScheduleItem,
  MomentsVersionMeta,
  MomentsWeekEntry,
  MomentsWeekView,
  PlanEditingState,
  QuickDraft,
  QuickState,
  QuickVariant,
  RunningState,
  WeekConfigFormState,
  WeekRollup,
} from './types.ts'

/* -------------------------------------------------------------------------- */
/* 纯函数选择器                                                              */
/* -------------------------------------------------------------------------- */

export function clampVersionIndex(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(2, Math.max(0, Math.trunc(value)))
}

export function resolveDisplayBody(content: MomentsContent, version: number): string {
  const index = clampVersionIndex(version)
  const adopted = index === clampVersionIndex(content.currentVersion)
  if (adopted && content.manuallyEdited && content.editedText?.trim()) return content.editedText
  return content.versions[index] ?? ''
}

export function resolveContentBody(content: MomentsContent): string {
  return resolveDisplayBody(content, content.currentVersion)
}

export function getVersionMeta(content: MomentsContent, version: number): MomentsVersionMeta | undefined {
  return content.versionMeta.find((row) => row.version === version) ?? content.versionMeta[version]
}

export function resolveDayStatus(items: MomentsScheduleItem[], contents: MomentsContent[]): DayGoalStatus {
  if (items.length === 0) return 'empty'
  if (items.some((item) => item.generationStatus === 'generating')) return 'generating'
  if (items.some((item) => item.generationStatus === 'failed')) return 'failed'
  const ready =
    contents.length > 0 &&
    items.every((item) => {
      const row = contents.find((content) => content.scheduleItemId === item.id)
      return Boolean(row && row.versions.length >= 3)
    })
  if (ready) return 'ready'
  if (contents.length > 0) return 'ready'
  return 'planned'
}

export function dayStatusLabel(status: DayGoalStatus): string {
  switch (status) {
    case 'ready':
      return '已出稿'
    case 'generating':
      return '生成中'
    case 'failed':
      return '生成失败'
    case 'planned':
      return '待生成'
    default:
      return '暂无排期'
  }
}

export function getWeekEntry(state: MomentsRefState, weekStart = state.anchorWeekStart): MomentsWeekEntry | null {
  return state.weeks[weekStart] ?? null
}

export function getWeekView(state: MomentsRefState, weekStart = state.anchorWeekStart): MomentsWeekView | null {
  const entry = getWeekEntry(state, weekStart)
  if (!entry) return null
  const scheduledDates = [...new Set(entry.items.map((item) => item.date))]
  const generatedDays = scheduledDates.filter((date) => {
    const dayItems = entry.items.filter((item) => item.date === date)
    const dayContents = entry.contents.filter((content) => content.date === date)
    return resolveDayStatus(dayItems, dayContents) === 'ready'
  }).length
  return {
    week: entry.week,
    items: entry.items,
    contents: entry.contents,
    scheduledDays: scheduledDates.length,
    generatedDays,
  }
}

export function itemsForDate(week: MomentsWeekView | null, date: string): MomentsScheduleItem[] {
  return (week?.items ?? [])
    .filter((item) => item.date === date)
    .sort((a, b) => a.publishOrder - b.publishOrder)
}

export function contentsForDate(week: MomentsWeekView | null, date: string): MomentsContent[] {
  return (week?.contents ?? [])
    .filter((row) => row.date === date)
    .sort((a, b) => a.publishOrder - b.publishOrder)
}

export function getDayRollup(index: MomentsCalendarIndex | null, date: string): DayGoalStatus {
  return index?.byDate[date]?.status ?? 'empty'
}

export function getWeekRollup(index: MomentsCalendarIndex | null, weekStart: string): WeekRollup {
  return (
    index?.byWeekStart[weekStart] ?? {
      weekStart,
      weekEnd: weekRangeOf(weekStart).weekEnd,
      status: 'none',
      scheduledDays: 0,
      generatedDays: 0,
      confirmed: false,
    }
  )
}

export function buildCalendarIndex(weeks: Record<string, MomentsWeekEntry>): MomentsCalendarIndex {
  const byDate: MomentsCalendarIndex['byDate'] = {}
  const byWeekStart: MomentsCalendarIndex['byWeekStart'] = {}
  for (const entry of Object.values(weeks)) {
    const dates = [...new Set(entry.items.map((item) => item.date))].sort()
    let generatedDays = 0
    for (const date of dates) {
      const dayItems = entry.items.filter((item) => item.date === date)
      const dayContents = entry.contents.filter((content) => content.date === date)
      const status = resolveDayStatus(dayItems, dayContents)
      if (status === 'ready') generatedDays += 1
      byDate[date] = {
        date,
        weekId: entry.week.id,
        hasPlan: true,
        hasContent: dayContents.length > 0,
        status,
      }
    }
    byWeekStart[entry.week.weekStart] = {
      weekStart: entry.week.weekStart,
      weekEnd: entry.week.weekEnd,
      status: entry.week.status,
      scheduledDays: dates.length,
      generatedDays,
      confirmed: entry.week.status === 'confirmed',
    }
  }
  return { byWeekStart, byDate }
}

export function getPersona(state: MomentsRefState) {
  return SAMPLE_PERSONAS.find((persona) => persona.id === state.personaId) ?? null
}

export function getActiveWeekContents(state: MomentsRefState): MomentsContent[] {
  const week = getWeekView(state)
  return contentsForDate(week, state.activeDate)
}

export function findContentById(
  state: MomentsRefState,
  contentId: string | null,
): { entry: MomentsWeekEntry; content: MomentsContent } | null {
  if (!contentId) return null
  for (const entry of Object.values(state.weeks)) {
    const content = entry.contents.find((row) => row.id === contentId)
    if (content) return { entry, content }
  }
  return null
}

export function currentDrawerContent(state: MomentsRefState): MomentsContent | null {
  return findContentById(state, state.drawer.contentId)?.content ?? null
}

/* -------------------------------------------------------------------------- */
/* 配置校验 / 示例辅助                                                       */
/* -------------------------------------------------------------------------- */

export function validateConfigStep(step: number, form: WeekConfigFormState): string[] {
  const errors: string[] = []
  if (step === 0) {
    if (form.mode === 'theme' && !form.productName.trim() && !form.activityName.trim()) {
      errors.push('主题推广周需要至少填写主推产品或主推活动。')
    }
    return errors
  }
  if (step === 1) {
    if (form.splitByDay) {
      if (
        form.perDay.length !== 7 ||
        form.perDay.some((count) => !Number.isInteger(count) || count < 1 || count > 4)
      ) {
        errors.push('按天设置时，每天发布条数需为 1–4 的整数。')
      }
    } else if (!Number.isInteger(form.perWeek) || form.perWeek < 1 || form.perWeek > 28) {
      errors.push('每周发布条数需为 1–28 的整数。')
    }
    return errors
  }
  if (!form.businessPurpose.trim()) errors.push('请填写本周经营目的。')
  if (!form.coreTasks.trim()) errors.push('请填写本周核心任务。')
  return errors
}

export function validateConfigAll(form: WeekConfigFormState): string[] {
  return [0, 1, 2].flatMap((step) => validateConfigStep(step, form))
}

export function configStepLabel(step: number): string {
  return CONFIG_STEPS[step]?.label ?? ''
}

export function buildConfigSuggestion(field: ConfigAssistField, form: WeekConfigFormState): string {
  const product = form.productName.trim() || '本周产品'
  const activity = form.activityName.trim()
  if (field === 'businessPurpose') {
    return form.mode === 'theme'
      ? `用一周内容把「${product}」${activity ? `与「${activity}」` : ''}讲清楚：先场景、再证据、最后说明适合谁，降低硬广感。`
      : `围绕「${product}」的真实使用日常，用 3–4 条轻量内容让熟人感受到你的状态与坚持，再自然聊到需求。`
  }
  return form.mode === 'theme'
    ? '完成 5 条不同切口的排期：场景激活、价值认知、证据验证、适配判断、真实日常各一条；不写夸大功效和未经确认的优惠。'
    : '保持稳定更新节奏：2 条真实日常、1 条专业方法、1 条用户互动、1 条客户问答记录；不堆卖点，不承诺效果。'
}

export function buildDirectionSuggestion(mode: 'daily' | 'theme', current: string): string {
  const options = contentDirectionOptions(mode)
  return options.find((option) => option !== current.trim()) ?? options[0] ?? '真人生活'
}

export function buildRevisionSuggestion(): string {
  return '把第 2 天换成真实工作日常，第 4 天换成一次具体的客户问答记录；整体少一点营销词，每条只讲透一个判断。'
}

/* -------------------------------------------------------------------------- */
/* 快捷创作示例结果（确定性拼装，不读取网络/存储/模型）                         */
/* -------------------------------------------------------------------------- */

const QUICK_ANGLE_TITLES: Record<string, string[]> = {
  tips: ['做法清单版', '顺序步骤版', '轻提醒版'],
  opinion: ['直接亮观点版', '解释为什么版', '回到坚持版'],
  case: ['先讲卡点版', '过程拆解版', '结果复盘版'],
  product: ['场景代入版', '一个卖点版', '适合谁版'],
  daily: ['随手记录版', '细节感受版', '轻收尾版'],
  promo: ['时间提醒版', '说清适合谁版', '参与方式版'],
}

function buildQuickContext(
  quick: QuickState,
  persona: (typeof SAMPLE_PERSONAS)[number] | null,
  productName: string | null,
): string {
  const products = createQuickProducts()
  const product = products.find((item) => item.id === quick.productId) ?? null
  const category = momentsCategoryById(quick.categoryId)
  const lines = [
    '【创作场景】朋友圈 · 快捷创作（本机虚构示例，不发送给任何模型或服务）',
    `【本次输入】${quick.input.trim() || '（未填写，使用素材文本）'}`,
    `【人设】${persona ? `${persona.name}；${persona.role}；语气：${persona.tone}` : '未选择人设卡，只使用本次输入'}`,
    `【产品记忆】${
      product
        ? `${product.name}；${product.docReady ? product.description : '尚未生成母文档，本条示例不引用产品卖点'}`
        : '未关联产品'
    }`,
    `【内容类型】${category ? `${category.name}（${category.structure}）` : '不指定，按素材使用默认模板'}`,
    `【素材】${
      quick.materials.length > 0
        ? quick.materials
            .map((item) => `${item.kind === 'link' ? '链接占位' : '文本'}：${item.label}${item.content ? ` — ${item.content}` : ''}`)
            .join('；')
        : '无'
    }`,
    `【落款示例】${productName ?? '自由创作'}${persona ? ` · ${persona.name}` : ''}`,
  ]
  return lines.join('\n')
}

export function buildQuickDraft(quick: QuickState, personaId: string | null): QuickDraft {
  const products = createQuickProducts()
  const product = products.find((item) => item.id === quick.productId) ?? null
  const persona = SAMPLE_PERSONAS.find((item) => item.id === personaId) ?? null
  const category = momentsCategoryById(quick.categoryId)
  const materialText = quick.materials
    .map((item) => item.content?.trim() || (item.kind === 'link' ? '' : item.label.trim()))
    .filter(Boolean)
    .join('\n\n')
  const base = quick.input.trim() || materialText || '今天想分享一个很小的生活片段。'
  const titles = category ? (QUICK_ANGLE_TITLES[category.id] ?? QUICK_ANGLE_TITLES.daily!) : ['自然记录版', '换个开头版', '轻一点收尾版']
  const productLine = product?.docReady
    ? '本地部署的 AI超级助理，把个人经历、产品资料和过往作品放进资料库，写朋友圈前先出一版像本人的初稿。'
    : ''
  const tail = persona
    ? `按自己的节奏来，清爽一点，也真诚一点。—— ${persona.name}`
    : '先把这一刻记下来，慢一点也没关系。'
  const shortBase = base.length > 48 ? `${base.slice(0, 48)}…` : base
  const variants: QuickVariant[] = [
    {
      id: 'quick-v1',
      angleTitle: titles[0] ?? '自然记录版',
      text: [base, productLine].filter(Boolean).join('\n\n'),
      imageSuggestion: '电脑屏幕或桌面随手拍（示例图）',
    },
    {
      id: 'quick-v2',
      angleTitle: titles[1] ?? '换个开头版',
      text: [
        `换个角度说：${base}`,
        productLine
          ? '还是那套 AI超级助理：资料放在本地，按改稿持续更新要求，越用越像本人。'
          : '把这件事放进今天的具体场景里，慢一点说清楚。',
      ].join('\n\n'),
      imageSuggestion: '产品与日常场景同框（示例图）',
    },
    {
      id: 'quick-v3',
      angleTitle: titles[2] ?? '轻一点收尾版',
      text: [shortBase, tail].join('\n\n'),
    },
  ]
  const frameworkName = category ? category.name : '按素材默认模板'
  return {
    productId: product?.id ?? '',
    productName: product?.name ?? '自由创作',
    frameworkName,
    categoryId: category?.id ?? '',
    input: quick.input.trim(),
    variants,
    personaUsed: Boolean(persona),
    personaName: persona?.name ?? '',
    materialCount: quick.materials.length,
    materialLabels: quick.materials.map((item) => item.label),
    contextText: buildQuickContext(quick, persona, product?.name ?? null),
    generator: 'preview-sample',
  }
}

/* -------------------------------------------------------------------------- */
/* 导出预览（只在弹层内生成文本，不写文件、不下载）                             */
/* -------------------------------------------------------------------------- */

export function buildExportPreview(
  state: MomentsRefState,
  start: string,
  end: string,
): { ok: boolean; text?: string; count?: number; error?: string } {
  if (!start || !end) return { ok: false, error: '请选择开始与结束日期。' }
  if (start > end) return { ok: false, error: '开始日期不能晚于结束日期。' }
  const entries = Object.values(state.weeks)
  const rows: Array<{ entry: MomentsWeekEntry; item: MomentsScheduleItem }> = []
  for (const entry of entries) {
    for (const item of entry.items) {
      if (item.date >= start && item.date <= end) rows.push({ entry, item })
    }
  }
  if (rows.length === 0) return { ok: false, error: '所选日期范围内没有排期内容可导出。' }
  rows.sort((a, b) => a.item.date.localeCompare(b.item.date) || a.item.publishOrder - b.item.publishOrder)
  const lines: string[] = [
    '# 朋友圈运营导出预览（示例）',
    '',
    `> ${start} 至 ${end}`,
    '> 本文件仅用于 UI 预览，不会下载或写入磁盘。',
    '',
  ]
  const dates = [...new Set(rows.map((row) => row.item.date))]
  for (const date of dates) {
    lines.push(`## ${date}`, '')
    for (const { entry, item } of rows.filter((row) => row.item.date === date)) {
      const content = entry.contents.find((row) => row.scheduleItemId === item.id) ?? null
      lines.push(`### ${String(item.publishOrder).padStart(2, '0')} · ${item.topic}`, '')
      lines.push(`**内容方向**：${item.contentDirection}`)
      if (item.captureSuggestion?.trim()) lines.push(`**建议捕捉**：${item.captureSuggestion.trim()}`)
      lines.push('')
      if (content) {
        const meta = getVersionMeta(content, content.currentVersion)
        lines.push(
          `**当前版本**：版本${VERSION_LABELS[clampVersionIndex(content.currentVersion)] ?? '一'}${
            meta?.angleTitle ? ` · ${meta.angleTitle}` : ''
          }${content.manuallyEdited ? ' · 已手动编辑' : ''}${content.usedMock ? ' · 示例文案' : ''}`,
          '',
          resolveContentBody(content),
          '',
        )
      } else {
        lines.push('> 该条尚未生成文案（示例占位）。', '')
      }
      lines.push('---', '')
    }
  }
  return { ok: true, text: lines.join('\n').trimEnd() + '\n', count: rows.length }
}

/* -------------------------------------------------------------------------- */
/* 示例反馈文案                                                              */
/* -------------------------------------------------------------------------- */

export function buildFeedback(code: FeedbackCode): FeedbackState {
  if (code === 'USER_PROFILE_REQUIRED') {
    return {
      code,
      message: '还没有选择人设卡。先选择一个人设，才能按你的语气写文案（示例）。',
      recoveryAction: '请先选择示例人设，再重新点击生成。',
      backTo: 'material',
    }
  }
  if (code === 'INVALID_INPUT') {
    return {
      code,
      message: '示例输入不完整：需要先确认周排期，并填写对应的规划信息。',
      details: ['本周排期状态', '本周经营目的', '本周核心任务'],
      recoveryAction: '请返回补全后再试。',
      backTo: 'config',
    }
  }
  if (code === 'QC_FAILED') {
    return {
      code,
      message: '示例结果未通过质量检查：检测到无来源的数字表达。',
      details: ['请补充可核对的来源，或删去具体数字。', '示例详情仅用于界面演示。'],
      recoveryAction: '可以返回修改后重新生成。',
      backTo: 'config',
    }
  }
  return {
    code: 'ERROR',
    message: '示例运行没有完成，请检查输入后再试。',
    recoveryAction: '返回上一步修改后重新生成。',
    backTo: 'overview',
  }
}

function feedbackState(code: FeedbackCode, backTo: FeedbackBackTo, extra: Partial<FeedbackState> = {}): FeedbackState {
  return { ...buildFeedback(code), backTo, ...extra }
}

/* -------------------------------------------------------------------------- */
/* 初始状态                                                                  */
/* -------------------------------------------------------------------------- */

export function createInitialMomentsState(): MomentsRefState {
  return {
    view: 'quick',
    personaId: DEFAULT_PERSONA_ID,
    anchorWeekStart: INITIAL_WEEK_START,
    activeDate: INITIAL_ACTIVE_DATE,
    weeks: createInitialWeeks(),
    loadingStatus: 'loaded',
    loadingError: '',
    notice: null,
    calendar: { open: false, year: 2026, month: 12 },
    config: {
      step: 0,
      form: createDefaultConfigForm(null),
      touched: false,
      assist: null,
    },
    running: null,
    feedback: null,
    planEditing: null,
    planRevision: '',
    planRevisionSuggestion: null,
    material: { values: {}, skipConfirmOpen: false },
    drawer: { contentId: null, viewing: 0, editing: false, draftText: '', instruction: '' },
    quick: {
      productId: createQuickProducts()[0]!.id,
      input: '',
      materials: [],
      linkOpen: false,
      linkValue: '',
      categoryId: '',
      toolPanel: null,
      pickIdeaIndex: 0,
      nextSeq: 1,
      generating: false,
      result: null,
      error: '',
      works: QUICK_INITIAL_WORKS.map((work) => ({ ...work, variants: work.variants.map((variant) => ({ ...variant })) })),
      worksSeq: 1,
    },
    export: {
      open: false,
      start: INITIAL_WEEK_START,
      end: INITIAL_WEEK_RANGE.weekEnd,
      error: '',
      preview: null,
    },
  }
}

/* -------------------------------------------------------------------------- */
/* 动作类型                                                                  */
/* -------------------------------------------------------------------------- */

export type MomentsAction =
  | { type: 'dismiss-notice' }
  | { type: 'open-quick' }
  | { type: 'open-overview' }
  | { type: 'open-plan' }
  | { type: 'open-config' }
  | { type: 'select-persona'; id: string | null }
  | { type: 'set-active-date'; date: string }
  | { type: 'shift-week'; delta: number }
  | { type: 'pick-date'; date: string }
  | { type: 'open-calendar' }
  | { type: 'close-calendar' }
  | { type: 'calendar-shift'; delta: number }
  | { type: 'demo-loading' }
  | { type: 'demo-load-error' }
  | { type: 'retry-load' }
  | { type: 'show-sample-week' }
  | { type: 'week-load-complete' }
  | { type: 'demo-empty-week' }
  | { type: 'open-day'; date: string }
  | { type: 'regenerate-day'; date: string }
  | { type: 'config-step'; step: number }
  | { type: 'config-next' }
  | { type: 'config-prev' }
  | { type: 'config-patch'; patch: Partial<WeekConfigFormState> }
  | { type: 'config-fill-example' }
  | { type: 'config-assist'; field: ConfigAssistField }
  | { type: 'config-assist-apply' }
  | { type: 'config-assist-dismiss' }
  | { type: 'config-submit' }
  | { type: 'plan-edit-start'; itemId: string }
  | { type: 'plan-edit-change'; patch: Partial<Pick<PlanEditingState, 'contentDirection' | 'topic' | 'captureSuggestion'>> }
  | { type: 'plan-edit-assist' }
  | { type: 'plan-edit-assist-apply' }
  | { type: 'plan-edit-assist-dismiss' }
  | { type: 'plan-edit-save' }
  | { type: 'plan-edit-cancel' }
  | { type: 'plan-revision-change'; value: string }
  | { type: 'plan-revision-assist' }
  | { type: 'plan-revision-assist-apply' }
  | { type: 'plan-revision-assist-dismiss' }
  | { type: 'plan-revise' }
  | { type: 'plan-confirm' }
  | { type: 'running-tick' }
  | { type: 'running-complete' }
  | { type: 'running-cancel' }
  | { type: 'running-back' }
  | { type: 'demo-running-error' }
  | { type: 'running-retry' }
  | { type: 'material-change'; itemId: string; value: string }
  | { type: 'material-fill-sample' }
  | { type: 'material-open-skip' }
  | { type: 'material-close-skip' }
  | { type: 'run-copy' }
  | { type: 'material-confirm-skip' }
  | { type: 'open-drawer'; contentId: string }
  | { type: 'close-drawer' }
  | { type: 'drawer-view-version'; version: number }
  | { type: 'drawer-edit-start' }
  | { type: 'drawer-edit-change'; value: string }
  | { type: 'drawer-edit-save' }
  | { type: 'drawer-edit-cancel' }
  | { type: 'drawer-adopt' }
  | { type: 'drawer-instruction-change'; value: string }
  | { type: 'drawer-rewrite' }
  | { type: 'preview-copy'; label: string; target?: string }
  | { type: 'quick-input'; value: string }
  | { type: 'quick-product'; productId: string }
  | { type: 'quick-category'; categoryId: string }
  | { type: 'quick-toggle-tool'; tool: 'voice' | 'upload' }
  | { type: 'quick-toggle-link' }
  | { type: 'quick-link-change'; value: string }
  | { type: 'quick-add-link' }
  | { type: 'quick-add-material'; materialId: string }
  | { type: 'quick-add-voice-sample' }
  | { type: 'quick-remove-material'; id: string }
  | { type: 'quick-pick-idea' }
  | { type: 'quick-generate' }
  | { type: 'quick-generated' }
  | { type: 'quick-save-work' }
  | { type: 'quick-delete-work'; id: string }
  | { type: 'open-export' }
  | { type: 'close-export' }
  | { type: 'export-start'; value: string }
  | { type: 'export-end'; value: string }
  | { type: 'export-markdown' }
  | { type: 'feedback-back' }
  | { type: 'feedback-profile' }
  | { type: 'feedback-retry' }
  | { type: 'demo-feedback'; code: FeedbackCode }

/* -------------------------------------------------------------------------- */
/* 内部辅助                                                                  */
/* -------------------------------------------------------------------------- */

function preview(label: string, options: { target?: string; effect?: string } = {}): MomentsNotice {
  return createPreviewNotice(label, { ...options, locale: 'zh-CN' })
}

function errorNotice(text: string): MomentsNotice {
  return { kind: 'error', action: 'error', label: '无法继续', locale: 'zh-CN', text }
}

function withNotice(state: MomentsRefState, notice: MomentsNotice | null): MomentsRefState {
  return { ...state, notice }
}

function updateWeekEntry(
  state: MomentsRefState,
  weekStart: string,
  updater: (entry: MomentsWeekEntry) => MomentsWeekEntry,
): Record<string, MomentsWeekEntry> {
  const entry = state.weeks[weekStart]
  if (!entry) return state.weeks
  return { ...state.weeks, [weekStart]: updater(entry) }
}

function updateContentInWeeks(
  state: MomentsRefState,
  contentId: string,
  updater: (content: MomentsContent) => MomentsContent,
): Record<string, MomentsWeekEntry> {
  const next: Record<string, MomentsWeekEntry> = { ...state.weeks }
  for (const [weekKey, entry] of Object.entries(state.weeks)) {
    const index = entry.contents.findIndex((row) => row.id === contentId)
    if (index < 0) continue
    const contents = entry.contents.slice()
    contents[index] = updater(contents[index]!)
    next[weekKey] = { ...entry, contents }
  }
  return next
}

function resetDrawer(state: MomentsRefState): MomentsRefState['drawer'] {
  return { ...state.drawer, contentId: null, editing: false, draftText: '', instruction: '', error: undefined }
}

function applyFeedbackNavigation(state: MomentsRefState, feedback: FeedbackState): MomentsRefState {
  if (feedback.backTo === 'material') {
    return { ...state, feedback: null, view: 'material', material: { ...state.material, skipConfirmOpen: false } }
  }
  if (feedback.backTo === 'config') {
    return { ...state, feedback: null, view: 'config' }
  }
  if (feedback.backTo === 'drawer') {
    const found = findContentById(state, feedback.returnContentId ?? null)
    if (found) {
      return {
        ...state,
        feedback: null,
        view: 'day-content',
        activeDate: found.content.date,
        anchorWeekStart: found.entry.week.weekStart,
        drawer: {
          ...state.drawer,
          contentId: found.content.id,
          viewing: clampVersionIndex(found.content.currentVersion),
          editing: false,
          draftText: '',
          instruction: '',
          error: undefined,
        },
      }
    }
    return { ...state, feedback: null, view: 'day-content' }
  }
  return { ...state, feedback: null, view: 'overview' }
}

function completeRunning(state: MomentsRefState): MomentsRefState {
  const running = state.running
  if (!running) return state
  if (running.kind === 'plan') {
    const weekId = state.anchorWeekStart
    const existing = state.weeks[weekId]?.week ?? null
    const form = running.config ?? createDefaultConfigForm(existing)
    const items = buildPlanItems(form, weekId, Boolean(running.revise))
    const record = createWeekRecordFromConfig(form, weekId, 'draft')
    const range = weekRangeOf(weekId)
    const activeDate = range.dates.includes(state.activeDate) ? state.activeDate : range.dates[0]!
    const entry: MomentsWeekEntry = { week: record, items, contents: [] }
    return withNotice(
      {
        ...state,
        view: 'plan',
        running: null,
        activeDate,
        planEditing: null,
        planRevision: '',
        planRevisionSuggestion: null,
        weeks: { ...state.weeks, [weekId]: entry },
      },
      preview(running.revise ? '按意见重新生成排期' : '生成周排期', {
        target: formatWeekLabel(range.weekStart, range.weekEnd),
        effect: running.revise
          ? '已用预置示例按修改意见替换本周排期（草稿），请检查后确认。'
          : '已切换到示例周排期（草稿），可继续编辑、重新生成或确认排期。',
      }),
    )
  }
  if (running.kind === 'copy') {
    const date = running.targetDate ?? state.activeDate
    const weekStart = weekRangeOf(date).weekStart
    const entry = state.weeks[weekStart]
    if (!entry) {
      return { ...state, running: null, view: 'overview', notice: errorNotice('示例数据里找不到这一周，无法生成今日文案。') }
    }
    const dayItems = entry.items.filter((item) => item.date === date).sort((a, b) => a.publishOrder - b.publishOrder)
    if (dayItems.length === 0) {
      return { ...state, running: null, view: 'material', notice: errorNotice('今天还没有排期条目，请先回到周排期安排内容。') }
    }
    const nextItems = entry.items.map((item) => {
      if (item.date !== date) return item
      return { ...item, generationStatus: 'ready' as const, error: undefined }
    })
    let contents = entry.contents.slice()
    for (const item of dayItems) {
      const drafts = buildDayContentDrafts(item)
      const existing = contents.find((row) => row.scheduleItemId === item.id)
      const content: MomentsContent = {
        id: existing?.id ?? `mct-${date}-${item.publishOrder}`,
        scheduleItemId: item.id,
        weekId: weekStart,
        date,
        publishOrder: item.publishOrder,
        contentDirection: item.contentDirection,
        topic: item.topic,
        versions: drafts.versions,
        versionMeta: drafts.versionMeta,
        currentVersion: existing ? clampVersionIndex(existing.currentVersion) : 0,
        manuallyEdited: false,
        usedMock: true,
        updatedAt: '2026-12-17T12:30:00.000Z',
      }
      if (existing) contents = contents.map((row) => (row.id === existing.id ? content : row))
      else contents = [...contents, content]
    }
    const nextEntry: MomentsWeekEntry = { week: entry.week, items: nextItems, contents }
    return withNotice(
      {
        ...state,
        view: 'day-content',
        running: null,
        activeDate: date,
        weeks: { ...state.weeks, [weekStart]: nextEntry },
      },
      preview('生成今日文案', {
        target: `${date}（${dayItems.length} 条）`,
        effect: '已切换到示例文案，每条排期提供三个版本；可查看详情、切换版本或重新生成。',
      }),
    )
  }
  // rewrite
  const found = findContentById(state, running.targetContentId ?? null)
  if (!found) {
    return { ...state, running: null, view: 'day-content', notice: errorNotice('找不到要改写的示例文案。') }
  }
  const rewritten = buildRewrittenDayVersions(found.content, running.instruction ?? '')
  const updated: MomentsContent = {
    ...found.content,
    versions: rewritten.versions,
    versionMeta: rewritten.versionMeta,
    currentVersion: clampVersionIndex(found.content.currentVersion),
    manuallyEdited: false,
    editedText: undefined,
    usedMock: true,
    updatedAt: '2026-12-17T12:30:00.000Z',
  }
  return withNotice(
    {
      ...state,
      view: 'day-content',
      running: null,
      activeDate: found.content.date,
      anchorWeekStart: found.entry.week.weekStart,
      drawer: { ...resetDrawer(state), contentId: null },
      weeks: updateContentInWeeks(state, found.content.id, () => updated),
    },
    preview('重新生成三个版本', {
      target: found.content.topic,
      effect: '示例改写结果已替换该条文案的三个版本，可打开详情查看新的版本与配图建议。',
    }),
  )
}

function startRunCopy(state: MomentsRefState): MomentsRefState {
  const entry = state.weeks[state.anchorWeekStart]
  const date = state.activeDate
  const items = entry ? itemsForDate(getWeekView(state), date) : []
  if (!getPersona(state)) {
    return {
      ...state,
      view: 'feedback',
      material: { ...state.material, skipConfirmOpen: false },
      feedback: feedbackState('USER_PROFILE_REQUIRED', 'material', {
        message: '还没有选择人设卡。先选择一个人设，才能按你的语气生成今日文案（示例）。',
        recoveryAction: '请先在右上角选择示例人设，再重新点击生成。',
      }),
    }
  }
  if (!entry || entry.week.status !== 'confirmed') {
    return {
      ...state,
      view: 'feedback',
      material: { ...state.material, skipConfirmOpen: false },
      feedback: feedbackState('INVALID_INPUT', 'material', {
        message: '需要先确认周排期，再生成今日文案。请回到周排期确认。',
        details: items.length === 0 ? ['当前日期没有排期条目'] : ['本周排期还是草稿状态'],
        recoveryAction: '请先到「周计划」确认排期。',
      }),
    }
  }
  if (items.length === 0) {
    return { ...state, notice: errorNotice('今天还没有排期条目，请先回到周排期安排内容。') }
  }
  const running: RunningState = {
    kind: 'copy',
    stage: 0,
    size: MOMENTS_COPY_STAGES.length,
    error: '',
    targetDate: date,
  }
  return { ...state, view: 'running', running, material: { ...state.material, skipConfirmOpen: false }, notice: null }
}

/* -------------------------------------------------------------------------- */
/* Reducer                                                                   */
/* -------------------------------------------------------------------------- */

export function momentsReferenceReducer(state: MomentsRefState, action: MomentsAction): MomentsRefState {
  switch (action.type) {
    case 'dismiss-notice':
      return { ...state, notice: null }

    case 'open-quick':
      return { ...state, view: 'quick', calendar: { ...state.calendar, open: false } }

    case 'open-overview':
      return {
        ...state,
        view: 'overview',
        loadingStatus: state.loadingStatus === 'loading' ? 'loaded' : state.loadingStatus,
        loadingError: state.loadingStatus === 'error' ? state.loadingError : '',
        calendar: { ...state.calendar, open: false },
      }

    case 'open-plan': {
      const entry = state.weeks[state.anchorWeekStart]
      if (!entry) {
        return withNotice(state, errorNotice('这一周还没有示例排期，请先生成或填写本周配置。'))
      }
      return {
        ...state,
        view: 'plan',
        planEditing: null,
        calendar: { ...state.calendar, open: false },
      }
    }

    case 'open-config': {
      const entry = state.weeks[state.anchorWeekStart] ?? null
      return {
        ...state,
        view: 'config',
        planEditing: null,
        config: { step: 0, form: createDefaultConfigForm(entry?.week ?? null), touched: false, assist: null },
        notice: null,
      }
    }

    case 'select-persona': {
      const persona = SAMPLE_PERSONAS.find((item) => item.id === action.id) ?? null
      return withNotice(
        {
          ...state,
          personaId: persona?.id ?? null,
          quick: {
            ...state.quick,
            generating: false,
            result: null,
            error: '',
          },
        },
        preview('切换人设', {
          target: persona ? persona.name : '未选择人设卡',
          effect: persona
            ? '已切换到示例人设，快捷创作中之前的结果已清空。'
            : '已关闭人设注入，仅使用本次输入；生成今日文案前需要选择一个人设。',
        }),
      )
    }

    case 'set-active-date': {
      if (action.date === state.activeDate) return state
      return { ...state, activeDate: action.date, planEditing: null, material: { values: {}, skipConfirmOpen: false } }
    }

    case 'shift-week': {
      if (state.view === 'quick' || state.view === 'config' || state.view === 'feedback') return state
      const nextStart = shiftWeekStart(state.anchorWeekStart, action.delta)
      const range = weekRangeOf(nextStart)
      const nextView: MomentsRefView = state.weeks[nextStart] ? state.view : 'overview'
      return {
        ...state,
        anchorWeekStart: nextStart,
        activeDate: range.dates[0]!,
        view: nextView,
        planEditing: null,
        planRevision: '',
        planRevisionSuggestion: null,
        material: { values: {}, skipConfirmOpen: false },
        drawer: resetDrawer(state),
        notice: null,
      }
    }

    case 'pick-date': {
      const range = weekRangeOf(action.date)
      const nextStart = range.weekStart
      const hasWeek = Boolean(state.weeks[nextStart])
      const nextView: MomentsRefView =
        hasWeek && state.view !== 'quick' && state.view !== 'config' && state.view !== 'feedback'
          ? state.view
          : 'overview'
      return {
        ...state,
        anchorWeekStart: nextStart,
        activeDate: action.date,
        view: nextView,
        calendar: { ...state.calendar, open: false },
        planEditing: null,
        material: { values: {}, skipConfirmOpen: false },
        drawer: resetDrawer(state),
        notice: null,
      }
    }

    case 'open-calendar': {
      const date = parseDateKey(state.anchorWeekStart)
      return {
        ...state,
        calendar: { open: true, year: date.getFullYear(), month: date.getMonth() + 1 },
      }
    }

    case 'close-calendar':
      return { ...state, calendar: { ...state.calendar, open: false } }

    case 'calendar-shift': {
      const next = shiftMonth(state.calendar.year, state.calendar.month, action.delta)
      return { ...state, calendar: { ...state.calendar, year: next.year, month: next.month } }
    }

    case 'demo-loading':
      return { ...state, view: 'overview', loadingStatus: 'loading', loadingError: '', notice: null }

    case 'demo-load-error':
      return {
        ...state,
        view: 'overview',
        loadingStatus: 'error',
        loadingError: '示例：本周排期加载失败。可点击「重试」查看加载流程，或「查看示例」直接恢复本地预览数据。',
        notice: null,
      }

    case 'retry-load':
      return { ...state, view: 'overview', loadingStatus: 'loading', loadingError: '', notice: null }

    case 'show-sample-week':
      return { ...state, loadingStatus: 'loaded', loadingError: '' }

    case 'week-load-complete':
      return state.loadingStatus === 'loading' ? { ...state, loadingStatus: 'loaded', loadingError: '' } : state

    case 'demo-empty-week': {
      const range = weekRangeOf(EMPTY_DEMO_WEEK_START)
      return {
        ...state,
        view: 'overview',
        anchorWeekStart: EMPTY_DEMO_WEEK_START,
        activeDate: range.dates[0]!,
        loadingStatus: 'loaded',
        loadingError: '',
        notice: null,
      }
    }

    case 'open-day': {
      const entry = state.weeks[state.anchorWeekStart]
      if (!entry) return state
      const hasContent = entry.contents.some((row) => row.date === action.date)
      return {
        ...state,
        activeDate: action.date,
        view: hasContent ? 'day-content' : 'material',
        material: { values: {}, skipConfirmOpen: false },
        planEditing: null,
        drawer: resetDrawer(state),
        notice: null,
      }
    }

    case 'regenerate-day': {
      const entry = state.weeks[state.anchorWeekStart]
      if (!entry) return state
      return {
        ...state,
        activeDate: action.date,
        view: 'material',
        material: { values: {}, skipConfirmOpen: false },
        planEditing: null,
        notice: null,
      }
    }

    /* ----------------------------- 配置向导 ----------------------------- */

    case 'config-step':
      if (action.step < 0 || action.step > 2) return state
      return { ...state, config: { ...state.config, step: action.step, touched: false } }

    case 'config-next':
      if (state.config.step >= 2) return state
      if (validateConfigStep(state.config.step, state.config.form).length > 0) {
        return { ...state, config: { ...state.config, touched: true } }
      }
      return { ...state, config: { ...state.config, step: state.config.step + 1, touched: false, assist: null } }

    case 'config-prev':
      return { ...state, config: { ...state.config, step: Math.max(0, state.config.step - 1), touched: false, assist: null } }

    case 'config-patch':
      return {
        ...state,
        config: {
          ...state.config,
          form: { ...state.config.form, ...action.patch },
          touched: false,
          assist: null,
        },
      }

    case 'config-fill-example':
      return withNotice(
        {
          ...state,
          config: { ...state.config, form: createExampleConfigForm(), step: 2, touched: false, assist: null },
        },
        preview('填入示例配置', { effect: '已填入本周示例配置，可直接提交生成示例排期。' }),
      )

    case 'config-assist': {
      const suggestion = buildConfigSuggestion(action.field, state.config.form)
      return { ...state, config: { ...state.config, assist: { field: action.field, suggestion } } }
    }

    case 'config-assist-apply': {
      const assist = state.config.assist
      if (!assist) return state
      return withNotice(
        {
          ...state,
          config: {
            ...state.config,
            form: { ...state.config.form, [assist.field]: assist.suggestion },
            assist: null,
          },
        },
        preview('采用示例润色建议', {
          target: assist.field === 'businessPurpose' ? '本周经营目的' : '本周核心任务',
          effect: '已将示例建议写入当前表单，可继续修改。',
        }),
      )
    }

    case 'config-assist-dismiss':
      return { ...state, config: { ...state.config, assist: null } }

    case 'config-submit': {
      const errors = validateConfigAll(state.config.form)
      if (errors.length > 0) {
        let firstStep = 0
        if (validateConfigStep(0, state.config.form).length === 0) {
          firstStep = validateConfigStep(1, state.config.form).length > 0 ? 1 : 2
        }
        return withNotice(
          {
            ...state,
            config: { ...state.config, step: firstStep, touched: true, assist: null },
          },
          errorNotice(errors[0]!),
        )
      }
      const running: RunningState = {
        kind: 'plan',
        stage: 0,
        size: MOMENTS_PLAN_STAGES.length,
        error: '',
        config: {
          ...state.config.form,
          perDay: [...state.config.form.perDay],
        },
      }
      return { ...state, view: 'running', running, planEditing: null, notice: null }
    }

    /* ----------------------------- 周排期 ------------------------------- */

    case 'plan-edit-start': {
      const entry = state.weeks[state.anchorWeekStart]
      const item = entry?.items.find((row) => row.id === action.itemId)
      if (!item) return state
      const editing: PlanEditingState = {
        itemId: item.id,
        contentDirection: item.contentDirection,
        topic: item.topic,
        captureSuggestion: item.captureSuggestion ?? '',
      }
      return { ...state, planEditing: editing }
    }

    case 'plan-edit-change': {
      if (!state.planEditing) return state
      return {
        ...state,
        planEditing: { ...state.planEditing, ...action.patch, suggestion: undefined, error: undefined },
      }
    }

    case 'plan-edit-assist': {
      if (!state.planEditing) return state
      const mode = getWeekEntry(state)?.week.planningMode ?? 'daily'
      const suggestion = buildDirectionSuggestion(mode, state.planEditing.contentDirection)
      return { ...state, planEditing: { ...state.planEditing, suggestion, error: undefined } }
    }

    case 'plan-edit-assist-apply': {
      if (!state.planEditing?.suggestion) return state
      return withNotice(
        {
          ...state,
          planEditing: {
            ...state.planEditing,
            contentDirection: state.planEditing.suggestion,
            suggestion: undefined,
            error: undefined,
          },
        },
        preview('采用示例方向建议', {
          target: state.planEditing.suggestion,
          effect: '已替换当前编辑条目的内容方向，保存后才会体现在示例排期里。',
        }),
      )
    }

    case 'plan-edit-assist-dismiss':
      return state.planEditing ? { ...state, planEditing: { ...state.planEditing, suggestion: undefined } } : state

    case 'plan-edit-save': {
      const editing = state.planEditing
      if (!editing) return state
      if (!editing.topic.trim()) {
        return { ...state, planEditing: { ...editing, error: '选题不能为空。' } }
      }
      const weeks = updateWeekEntry(state, state.anchorWeekStart, (entry) => ({
        ...entry,
        items: entry.items.map((item) =>
          item.id === editing.itemId
            ? {
                ...item,
                contentDirection: editing.contentDirection.trim(),
                topic: editing.topic.trim(),
                captureSuggestion: editing.captureSuggestion.trim() || undefined,
                updatedAt: '2026-12-17T12:10:00.000Z',
              }
            : item,
        ),
      }))
      return withNotice(
        { ...state, weeks, planEditing: null },
        preview('保存排期编辑', {
          target: editing.topic.trim(),
          effect: '已更新当前页面示例排期条目，刷新后恢复初始样例。',
        }),
      )
    }

    case 'plan-edit-cancel':
      return { ...state, planEditing: null }

    case 'plan-revision-change':
      return {
        ...state,
        planRevision: action.value,
        planRevisionSuggestion: action.value === state.planRevision ? state.planRevisionSuggestion : null,
      }

    case 'plan-revision-assist':
      return { ...state, planRevisionSuggestion: buildRevisionSuggestion() }

    case 'plan-revision-assist-apply':
      if (!state.planRevisionSuggestion) return state
      return withNotice(
        { ...state, planRevision: state.planRevisionSuggestion, planRevisionSuggestion: null },
        preview('采用示例修改意见', { effect: '已将示例修改意见填入排期修改框，可继续编辑后再重新生成。' }),
      )

    case 'plan-revision-assist-dismiss':
      return { ...state, planRevisionSuggestion: null }

    case 'plan-revise': {
      if (!state.planRevision.trim()) {
        return { ...state, notice: errorNotice('请先写下想怎么修改，再重新生成排期。') }
      }
      const entry = state.weeks[state.anchorWeekStart]
      if (!entry) return state
      const form = createDefaultConfigForm(entry.week)
      const running: RunningState = {
        kind: 'plan',
        stage: 0,
        size: MOMENTS_PLAN_STAGES.length,
        error: '',
        revisionInstruction: state.planRevision.trim(),
        revise: true,
        config: form,
      }
      return {
        ...state,
        view: 'running',
        running,
        planEditing: null,
        planRevision: '',
        planRevisionSuggestion: null,
        notice: null,
      }
    }

    case 'plan-confirm': {
      const entry = state.weeks[state.anchorWeekStart]
      if (!entry || entry.items.length === 0) {
        return {
          ...state,
          view: 'feedback',
          feedback: feedbackState('INVALID_INPUT', 'overview', {
            message: '本周还没有排期内容，请先生成或编辑周排期。',
            details: ['排期条目为空'],
            recoveryAction: '返回后点击「生成本周排期」示例。',
          }),
        }
      }
      if (entry.week.status === 'confirmed') {
        return withNotice(state, preview('确认并保存排期', { target: '本周排期', effect: '本周排期已经是示例确认状态。' }))
      }
      const weeks = updateWeekEntry(state, state.anchorWeekStart, (current) => ({
        ...current,
        week: {
          ...current.week,
          status: 'confirmed',
          scheduleVersion: `${state.anchorWeekStart}@preview-confirmed`,
          updatedAt: '2026-12-17T12:20:00.000Z',
        },
      }))
      return withNotice(
        { ...state, weeks },
        preview('确认并保存排期', {
          target: formatWeekLabel(entry.week.weekStart, entry.week.weekEnd),
          effect: '已将本周排期设为示例确认状态；仅保存在当前页面，不会写入真实存储。',
        }),
      )
    }

    /* ----------------------------- 运行态 ------------------------------- */

    case 'running-tick': {
      if (!state.running || state.running.error) return state
      if (state.running.stage + 1 >= state.running.size) return completeRunning(state)
      return { ...state, running: { ...state.running, stage: state.running.stage + 1 } }
    }

    case 'running-complete':
      return completeRunning(state)

    case 'running-cancel':
    case 'running-back':
      if (!state.running) return state
      return withNotice(
        { ...state, view: 'overview', running: null, notice: null },
        preview('停止示例生成', { effect: '已停止示例进度并回到周总览，未调用或中断任何真实模型。' }),
      )

    case 'demo-running-error':
      return {
        ...state,
        view: 'running',
        running: {
          kind: 'plan',
          stage: 2,
          size: MOMENTS_PLAN_STAGES.length,
          error: '示例失败：排期结构校验未通过——第 4 天缺少内容方向。',
        },
        notice: null,
      }

    case 'running-retry':
      if (!state.running?.error) return state
      return withNotice(
        { ...state, running: { ...state.running, stage: 0, error: '' } },
        preview('重试示例运行', { effect: '已重新开始示例进度，不会请求真实服务。' }),
      )

    /* ----------------------------- 今日素材 ----------------------------- */

    case 'material-change':
      return {
        ...state,
        material: {
          ...state.material,
          values: { ...state.material.values, [action.itemId]: action.value },
        },
      }

    case 'material-fill-sample': {
      const items = itemsForDate(getWeekView(state), state.activeDate)
      const values = { ...state.material.values }
      for (const item of items) {
        values[item.id] = `今天真实片段（示例）：围绕「${item.topic}」，记录了一个现场小观察，可继续改成你的真实素材。`
      }
      return withNotice(
        { ...state, material: { ...state.material, values } },
        preview('填入示例素材', { target: `${items.length} 条排期`, effect: '已为今天的每条排期填入示例素材，可继续编辑或清空。' }),
      )
    }

    case 'material-open-skip':
      return { ...state, material: { ...state.material, skipConfirmOpen: true } }

    case 'material-close-skip':
      return { ...state, material: { ...state.material, skipConfirmOpen: false } }

    case 'run-copy':
      return startRunCopy(state)

    case 'material-confirm-skip':
      return startRunCopy(state)

    /* ----------------------------- 内容详情抽屉 -------------------------- */

    case 'open-drawer': {
      const found = findContentById(state, action.contentId)
      if (!found) return state
      return {
        ...state,
        drawer: {
          contentId: found.content.id,
          viewing: clampVersionIndex(found.content.currentVersion),
          editing: false,
          draftText: '',
          instruction: '',
          error: undefined,
        },
      }
    }

    case 'close-drawer':
      return { ...state, drawer: resetDrawer(state) }

    case 'drawer-view-version': {
      if (!state.drawer.contentId) return state
      return {
        ...state,
        drawer: { ...state.drawer, viewing: clampVersionIndex(action.version), editing: false, error: undefined },
      }
    }

    case 'drawer-edit-start': {
      const content = currentDrawerContent(state)
      if (!content) return state
      return {
        ...state,
        drawer: {
          ...state.drawer,
          editing: true,
          draftText: resolveDisplayBody(content, state.drawer.viewing),
          error: undefined,
        },
      }
    }

    case 'drawer-edit-change':
      return { ...state, drawer: { ...state.drawer, draftText: action.value, error: undefined } }

    case 'drawer-edit-save': {
      const content = currentDrawerContent(state)
      if (!content) return state
      const text = state.drawer.draftText
      const trimmed = text.trim()
      if (!trimmed && !content.manuallyEdited) {
        return { ...state, drawer: { ...state.drawer, editing: false, error: undefined } }
      }
      const weeks = updateContentInWeeks(state, content.id, (row) => ({
        ...row,
        editedText: trimmed ? text : undefined,
        manuallyEdited: trimmed.length > 0,
        updatedAt: '2026-12-17T12:40:00.000Z',
      }))
      return withNotice(
        {
          ...state,
          weeks,
          drawer: { ...state.drawer, editing: false, error: undefined },
        },
        preview('保存编辑正文', {
          target: content.topic,
          effect: trimmed
            ? '已为当前页面示例文案写入人工编辑文本与「已手动编辑」标记。'
            : '已清除人工编辑文本，卡片将回到示例原稿。',
        }),
      )
    }

    case 'drawer-edit-cancel':
      return { ...state, drawer: { ...state.drawer, editing: false, error: undefined } }

    case 'drawer-adopt': {
      const content = currentDrawerContent(state)
      if (!content) return state
      const version = clampVersionIndex(state.drawer.viewing)
      const weeks = updateContentInWeeks(state, content.id, (row) => ({
        ...row,
        currentVersion: version,
        updatedAt: '2026-12-17T12:41:00.000Z',
      }))
      return withNotice(
        { ...state, weeks },
        preview('采用示例版本', {
          target: `版本${VERSION_LABELS[version] ?? '一'}`,
          effect: `已将版本${VERSION_LABELS[version] ?? '一'}设为当前采用版本（仅当前页面预览）。`,
        }),
      )
    }

    case 'drawer-instruction-change':
      return {
        ...state,
        drawer: { ...state.drawer, instruction: action.value, error: undefined },
      }

    case 'drawer-rewrite': {
      const content = currentDrawerContent(state)
      if (!content) return state
      const instruction = state.drawer.instruction.trim()
      if (!instruction) {
        return { ...state, drawer: { ...state.drawer, error: '请先填写优化指令，再重新生成三个版本。' } }
      }
      if (!getPersona(state)) {
        return {
          ...state,
          view: 'feedback',
          drawer: resetDrawer(state),
          feedback: feedbackState('USER_PROFILE_REQUIRED', 'drawer', {
            returnContentId: content.id,
            message: '还没有选择人设卡。先选择一个人设，才能重新生成文案（示例）。',
            recoveryAction: '请先在右上角选择示例人设，再重新点击重新生成。',
          }),
        }
      }
      const running: RunningState = {
        kind: 'rewrite',
        stage: 0,
        size: MOMENTS_COPY_STAGES.length,
        error: '',
        targetContentId: content.id,
        instruction,
      }
      return { ...state, view: 'running', running, drawer: resetDrawer(state), notice: null }
    }

    /* ----------------------------- 快捷创作 ----------------------------- */

    case 'quick-input':
      return {
        ...state,
        quick: {
          ...state.quick,
          input: action.value,
          error: '',
        },
      }

    case 'quick-product': {
      const products = createQuickProducts()
      const product = products.find((item) => item.id === action.productId) ?? null
      const unchanged = state.quick.productId === action.productId && !state.quick.result && !state.quick.generating
      if (unchanged) return state
      return withNotice(
        {
          ...state,
          quick: {
            ...state.quick,
            productId: product?.id ?? '',
            generating: false,
            result: null,
            error: '',
          },
        },
        preview('切换产品记忆', {
          target: product?.name ?? '不使用产品资料',
          effect: product?.docReady
            ? '已切换到示例产品记忆，之前的结果已清空。'
            : product
              ? '该产品还没有示例母文档，本次结果不会引用产品卖点；之前的结果已清空。'
              : '本次不关联产品资料，之前的结果已清空。',
        }),
      )
    }

    case 'quick-category':
      return { ...state, quick: { ...state.quick, categoryId: action.categoryId, error: '' } }

    case 'quick-toggle-tool':
      return {
        ...state,
        quick: {
          ...state.quick,
          toolPanel: state.quick.toolPanel === action.tool ? null : action.tool,
          linkOpen: false,
          error: '',
        },
      }

    case 'quick-toggle-link':
      return {
        ...state,
        quick: {
          ...state.quick,
          linkOpen: !state.quick.linkOpen,
          toolPanel: null,
          error: '',
        },
      }

    case 'quick-link-change':
      return { ...state, quick: { ...state.quick, linkValue: action.value, error: '' } }

    case 'quick-add-link': {
      const value = state.quick.linkValue.trim()
      if (!value) return { ...state, quick: { ...state.quick, error: '请先粘贴链接地址。' } }
      if (!/^https?:\/\//i.test(value)) {
        return { ...state, quick: { ...state.quick, error: '链接需要以 http:// 或 https:// 开头。' } }
      }
      const id = `quick-link-${state.quick.nextSeq}`
      return withNotice(
        {
          ...state,
          quick: {
            ...state.quick,
            materials: [...state.quick.materials, { id, kind: 'link', label: value }],
            linkValue: '',
            linkOpen: false,
            nextSeq: state.quick.nextSeq + 1,
            error: '',
          },
        },
        preview('添加链接素材', {
          target: value,
          effect: '已加入链接占位（示例），不会访问该地址；生成时仍需移除或改成文字素材。',
        }),
      )
    }

    case 'quick-add-material': {
      const sample = QUICK_SAMPLE_MATERIALS.find((item) => item.id === action.materialId)
      if (!sample) return state
      if (state.quick.materials.some((item) => item.id === `quick-sample-${sample.id}`)) {
        return { ...state, quick: { ...state.quick, error: '这条示例素材已经在本次素材里了。' } }
      }
      const material = {
        id: `quick-sample-${sample.id}`,
        kind: 'file' as const,
        label: sample.label,
        content: sample.content,
      }
      return withNotice(
        {
          ...state,
          quick: { ...state.quick, materials: [...state.quick.materials, material], error: '' },
        },
        preview('添加示例素材', {
          target: sample.label,
          effect: '已加入当前快捷创作素材（仅示例文本，不上传文件）。',
        }),
      )
    }

    case 'quick-add-voice-sample':
      return withNotice(
        {
          ...state,
          quick: {
            ...state.quick,
            input: state.quick.input.trim() ? `${state.quick.input.trim()} ${QUICK_VOICE_SAMPLE}` : QUICK_VOICE_SAMPLE,
            toolPanel: null,
            error: '',
          },
        },
        preview('使用示例语音转写', { effect: '已将预置示例文字写入输入框；未请求麦克风权限。' }),
      )

    case 'quick-remove-material': {
      const target = state.quick.materials.find((item) => item.id === action.id)
      if (!target) return state
      return withNotice(
        {
          ...state,
          quick: { ...state.quick, materials: state.quick.materials.filter((item) => item.id !== action.id), error: '' },
        },
        preview('移除素材', { target: target.label, effect: '已从本次快捷创作素材中移除。' }),
      )
    }

    case 'quick-pick-idea': {
      const idea = QUICK_IDEAS[state.quick.pickIdeaIndex % QUICK_IDEAS.length]!
      return withNotice(
        {
          ...state,
          quick: {
            ...state.quick,
            input: idea,
            pickIdeaIndex: state.quick.pickIdeaIndex + 1,
            error: '',
          },
        },
        preview('让 AI 帮我选', {
          effect: '已填入一条预置示例灵感，可直接修改后再生成；未调用任何模型。',
        }),
      )
    }

    case 'quick-generate': {
      const quick = state.quick
      if (quick.generating) return state
      if (quick.materials.some((item) => item.kind === 'link')) {
        return {
          ...state,
          quick: { ...quick, error: '暂时无法读取链接正文，请移除链接并粘贴原文（示例预览不会访问链接）。' },
        }
      }
      if (!quick.input.trim() && !quick.materials.some((item) => item.content?.trim())) {
        return { ...state, quick: { ...quick, error: '先写下今天想说的内容，或添加一条示例素材后再生成。' } }
      }
      return { ...state, quick: { ...quick, generating: true, result: null, error: '' }, notice: null }
    }

    case 'quick-generated': {
      if (!state.quick.generating) return state
      const result = buildQuickDraft(state.quick, state.personaId)
      return withNotice(
        { ...state, quick: { ...state.quick, generating: false, result, error: '' } },
        preview('生成朋友圈文案', {
          target: result.productName,
          effect: '已切换到本地预置示例结果（三个不同切口版本），未调用任何模型。',
        }),
      )
    }

    case 'quick-save-work': {
      const draft = state.quick.result
      if (!draft) return state
      const work = {
        id: `qw-local-${state.quick.worksSeq}`,
        productName: draft.productName,
        input: draft.input || draft.materialLabels.join('、') || '未写想法',
        variants: draft.variants.map((variant) => ({ ...variant })),
        generator: 'preview-sample' as const,
        createdAtLabel: '刚刚（示例）',
      }
      return withNotice(
        {
          ...state,
          quick: {
            ...state.quick,
            works: [work, ...state.quick.works],
            worksSeq: state.quick.worksSeq + 1,
          },
        },
        preview('存为示例作品', {
          effect: '已将本次示例结果加入当前页面的作品记录，刷新后恢复初始记录。',
        }),
      )
    }

    case 'quick-delete-work': {
      if (!state.quick.works.some((work) => work.id === action.id)) return state
      return withNotice(
        {
          ...state,
          quick: { ...state.quick, works: state.quick.works.filter((work) => work.id !== action.id) },
        },
        preview('删除作品记录', { effect: '仅从当前页面的示例作品记录移除，不删除任何真实数据。' }),
      )
    }

    case 'preview-copy':
      return withNotice(
        state,
        preview(action.label, {
          target: action.target,
          effect: '示例文本只作界面展示，未写入系统剪贴板。',
        }),
      )

    /* ----------------------------- 导出弹层 ----------------------------- */

    case 'open-export':
      return {
        ...state,
        export: {
          open: true,
          start: state.anchorWeekStart,
          end: weekRangeOf(state.anchorWeekStart).weekEnd,
          error: '',
          preview: null,
        },
      }

    case 'close-export':
      return { ...state, export: { ...state.export, open: false, error: '', preview: null } }

    case 'export-start':
      return { ...state, export: { ...state.export, start: action.value, error: '', preview: null } }

    case 'export-end':
      return { ...state, export: { ...state.export, end: action.value, error: '', preview: null } }

    case 'export-markdown': {
      const result = buildExportPreview(state, state.export.start, state.export.end)
      if (!result.ok) {
        return { ...state, export: { ...state.export, error: result.error ?? '导出预览生成失败。', preview: null } }
      }
      return withNotice(
        { ...state, export: { ...state.export, error: '', preview: result.text ?? '' } },
        preview('导出 Markdown', {
          target: `${state.export.start} 至 ${state.export.end}`,
          effect: `已生成 ${result.count ?? 0} 条排期的示例导出内容，仅在弹层内预览，不会下载或写出任何文件。`,
        }),
      )
    }

    /* ----------------------------- 反馈 / 示例 --------------------------- */

    case 'feedback-back':
      return state.feedback ? applyFeedbackNavigation(state, state.feedback) : state

    case 'feedback-retry':
      return state.feedback ? applyFeedbackNavigation(state, state.feedback) : state

    case 'feedback-profile': {
      if (!state.feedback) return state
      const persona = SAMPLE_PERSONAS[0]!
      const navigated = applyFeedbackNavigation(
        { ...state, personaId: DEFAULT_PERSONA_ID, quick: { ...state.quick, result: null, generating: false } },
        state.feedback,
      )
      return withNotice(
        navigated,
        preview('选择示例人设', {
          target: persona.name,
          effect: '已选择示例人设，可重新点击生成。',
        }),
      )
    }

    case 'demo-feedback':
      return {
        ...state,
        view: 'feedback',
        feedback: buildFeedback(action.code),
        running: null,
        notice: null,
      }

    default:
      return state
  }
}

export function isPreviewNoticeActive(notice: MomentsNotice | null): notice is Exclude<MomentsNotice, { kind: 'error' }> {
  return Boolean(notice && notice.kind !== 'error')
}

export const RUNNING_KIND_LABEL: Record<MomentsRunKind, string> = {
  plan: '周排期',
  copy: '今日文案',
  rewrite: '文案改写',
}

export function stagesForRunning(running: RunningState) {
  return running.kind === 'plan' ? MOMENTS_PLAN_STAGES : MOMENTS_COPY_STAGES
}
