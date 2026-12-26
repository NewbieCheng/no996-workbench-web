/**
 * 预置示例产品导入：账本（按 scopeKey 隔离的会话内账本）、导入计划与种子表单构建。
 *
 * 背景：创作页产品下拉只认宿主 context.products（知识库分桶），只存本地草稿
 * 不足以让种子产品出现在创作页；故导入时须先建本地版本（走页面 saveVersion），
 * 再尽力写入知识库（saveArchiveDocument 回执进 knowledgeDoc），失败保留本地版本。
 *
 * 账本不写浏览器存储：恢复层禁止直连浏览器存储，账本只在本次页面会话内存中；
 * 刷新后由服务端持久化的历史版本（含 seedId）派生已导入状态，导入计划据此续传。
 * 本模块不依赖 React/DOM：纯逻辑可单测。
 * 产品图片禁止写入草稿 JSON（服务端明令），仅在展示层按 seedId 匹配 dataUri。
 *
 * 文档映射按含义：knowledge←母文档、insights←用户洞察、sellingPoints←核心卖点
 * （原型 docs 下标为 [母文档, 卖点, 洞察]，与课程流程顺序不同，不可按下标记对调）。
 */
import {
  PRODUCT_SEED_PRODUCTS,
  PRODUCT_SEED_VERSION,
  type ProductSeedDocument,
  type ProductSeedDocumentKind,
  type ProductSeedEntry,
} from '../../../../../../../shared/product-seed.ts'
import type { ProductForm } from '../../pages/foundation-model.ts'
import { PRODUCT_INTAKE_LIMIT, normalizeProductForm } from './model.ts'
import type { AnalysisDoc, ProductHubForm } from './types.ts'

export interface ProductSeedLedger {
  readonly version: string
  readonly importedAt: number
  readonly seedIds: string[]
  readonly tombstones: string[]
}

export type SeedStorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export function seedLedgerKey(scopeKey: string): string {
  return `product-hub:seed-ledger:${scopeKey}`
}

// 会话内存账本：进程内 Map 按 scopeKey 存放账本 JSON 串；不落浏览器存储。
const memoryLedgers = new Map<string, string>()
const memoryStorage: SeedStorageLike = {
  getItem: (key: string) => memoryLedgers.get(key) ?? null,
  setItem: (key: string, value: string) => { memoryLedgers.set(key, value) },
  removeItem: (key: string) => { memoryLedgers.delete(key) },
}

function defaultStorage(): SeedStorageLike | null {
  return memoryStorage
}

export function emptySeedLedger(now: number): ProductSeedLedger {
  return { version: PRODUCT_SEED_VERSION, importedAt: now, seedIds: [], tombstones: [] }
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  const out: string[] = []
  for (const item of value) {
    if (typeof item === 'string' && item.trim() && !out.includes(item)) out.push(item)
  }
  return out
}

export function readSeedLedger(
  scopeKey: string,
  storage: SeedStorageLike | null = defaultStorage(),
): ProductSeedLedger | null {
  if (!storage) return null
  try {
    const raw = storage.getItem(seedLedgerKey(scopeKey))
    if (!raw) return null
    const value = JSON.parse(raw) as Record<string, unknown>
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null
    if (typeof value.version !== 'string' || !value.version.trim()) return null
    return {
      version: value.version,
      importedAt: typeof value.importedAt === 'number' && Number.isFinite(value.importedAt) ? value.importedAt : 0,
      seedIds: stringList(value.seedIds),
      tombstones: stringList(value.tombstones),
    }
  } catch {
    return null
  }
}

export function writeSeedLedger(
  scopeKey: string,
  ledger: ProductSeedLedger,
  storage: SeedStorageLike | null = defaultStorage(),
): boolean {
  if (!storage) return false
  try {
    storage.setItem(seedLedgerKey(scopeKey), JSON.stringify(ledger))
    return true
  } catch {
    return false
  }
}

/** 删除种子入口（若页面将来新增）显式调用：把 seedId 记入 tombstones 并移出 seedIds。 */
export function recordSeedTombstone(ledger: ProductSeedLedger, seedId: string): ProductSeedLedger {
  return {
    ...ledger,
    seedIds: ledger.seedIds.filter((id) => id !== seedId),
    tombstones: ledger.tombstones.includes(seedId) ? [...ledger.tombstones] : [...ledger.tombstones, seedId],
  }
}

export function seedEntryById(seedId: string): ProductSeedEntry | null {
  return PRODUCT_SEED_PRODUCTS.find((entry) => entry.id === seedId) ?? null
}

/** 展示层用：按 seedId 命中的种子产品图 dataUri；未命中返回 null。 */
export function seedImageForId(seedId: string): string | null {
  return seedEntryById(seedId)?.image.dataUri ?? null
}

function compactText(text: string): string {
  return text.replace(/[\s·・\-—_/]/g, '').toLowerCase()
}

/** 宿主/既有草稿同名判定：标签与「名称(+副标题核心)」一致即视为已存在。 */
export function seedNameMatches(label: string, seed: ProductSeedEntry): boolean {
  const compactLabel = compactText(label)
  if (!compactLabel) return false
  const name = compactText(seed.name)
  const full = compactText(`${seed.name}${seed.subtitle}`)
  if (compactLabel === name || compactLabel === full) return true
  const subtitleCore = compactText(seed.subtitle.split(/[·・]/).pop() ?? '')
  return Boolean(name && subtitleCore.length >= 2 && compactLabel.includes(name) && compactLabel.includes(subtitleCore))
}

export function isBlankProductDraft(form: ProductForm | ProductHubForm | null | undefined): boolean {
  if (!form) return true
  const hub = form as ProductHubForm
  if (form.name.trim() || form.specs.trim() || form.price.trim() || form.certificates.trim()) return false
  if (form.sellingPoints.some((point) => point.text.trim() || point.evidence.trim())) return false
  if (hub.intake?.text.trim()) return false
  if (hub.knowledgeDoc) return false
  if (hub.artifactDocs && Object.keys(hub.artifactDocs).length > 0) return false
  if (hub.seed) return false
  if (hub.demoContexts && hub.demoContexts.length > 0) return false
  const analysis = hub.analysis
  if (analysis && (analysis.knowledge?.content.trim() || analysis.insights?.content.trim() || analysis.position)) return false
  return true
}

/** Auto-seed only a genuinely empty page, including the just-hydrated remote draft. */
export function shouldAutoSeedProductExamples(input: {
  readonly hostCount: number
  readonly hasLedger: boolean
  readonly remoteDraft: ProductHubForm | null | undefined
  readonly localDrafts: Readonly<Record<string, ProductForm | ProductHubForm | undefined>>
}): boolean {
  if (input.hostCount > 0 || input.hasLedger) return false
  if (input.remoteDraft && !isBlankProductDraft(input.remoteDraft)) return false
  return Object.values(input.localDrafts).every((draft) => isBlankProductDraft(draft))
}

export interface SeedImportPlanEntry {
  readonly seed: ProductSeedEntry
  /** 已有种子草稿但尚无知识库回执：只重试知识库写入，不重复建本地版本。 */
  readonly retryKnowledgeOnly: boolean
}

export interface SeedImportPlan {
  readonly create: SeedImportPlanEntry[]
  readonly retryKnowledge: SeedImportPlanEntry[]
}

export function planSeedImport(args: {
  readonly ledger: ProductSeedLedger | null
  readonly drafts: Readonly<Record<string, ProductForm | ProductHubForm | undefined>>
  readonly hostNames: readonly string[]
}): SeedImportPlan {
  const { ledger, drafts, hostNames } = args
  const importedIds = new Set(ledger?.seedIds ?? [])
  const tombstoned = new Set(ledger?.tombstones ?? [])
  const draftBySeedId = new Map<string, ProductHubForm>()
  const existingNames: string[] = [...hostNames]
  for (const draft of Object.values(drafts)) {
    if (!draft) continue
    const hub = draft as ProductHubForm
    if (hub.seed?.seedId) draftBySeedId.set(hub.seed.seedId, hub)
    else if (draft.name.trim()) existingNames.push(draft.name)
  }
  const create: SeedImportPlanEntry[] = []
  const retryKnowledge: SeedImportPlanEntry[] = []
  for (const seed of PRODUCT_SEED_PRODUCTS) {
    if (tombstoned.has(seed.id)) continue
    const existingDraft = draftBySeedId.get(seed.id)
    if (existingDraft) {
      if (!importedIds.has(seed.id) || !existingDraft.knowledgeDoc) {
        retryKnowledge.push({ seed, retryKnowledgeOnly: true })
      }
      continue
    }
    if (importedIds.has(seed.id)) continue
    if (existingNames.some((label) => seedNameMatches(label, seed))) continue
    create.push({ seed, retryKnowledgeOnly: false })
  }
  return { create, retryKnowledge }
}

function sectionBody(doc: ProductSeedDocument, heading: string): string {
  return doc.sections.find((section) => section.heading === heading)?.body.trim() ?? ''
}

function docMarkdown(seed: ProductSeedEntry, kind: ProductSeedDocumentKind): string {
  const doc = seed.documents[kind]
  const lines: string[] = [
    `# 《${seed.name}${doc.title}》`,
    '',
    `> 示例 · 待确认（预置种子 ${seed.id} v${PRODUCT_SEED_VERSION}；未经核实的功效、用户假设与模拟问句不得写成已验证事实）`,
    '',
  ]
  for (const section of doc.sections) {
    lines.push(`## ${section.heading}`, '', section.body.trim() || '待补充', '')
  }
  return lines.join('\n').trimEnd()
}

function seedAnalysisDoc(content: string, mode: 'knowledge' | 'insights', now: number): AnalysisDoc {
  return {
    content: content.slice(0, 9000),
    origin: 'manual',
    meta: { generatedAt: now, mode },
    confirmed: false,
  }
}

/** 由种子条目构建本地草稿表单（三份文档按含义映射；状态一律待确认）。 */
export function buildSeedProductForm(seed: ProductSeedEntry, now: number): ProductHubForm {
  const sellingDoc = seed.documents.sellingPoints
  const corePoint = sectionBody(sellingDoc, '核心卖点')
  const evidence = sectionBody(sellingDoc, '卖点依据')
  const positioning = sectionBody(sellingDoc, '一句话定位')
  const factMap = sectionBody(sellingDoc, '候选卖点与产品事实')
  const consumerLine = sectionBody(sellingDoc, '消费者语言')
  const sellingPoints = [
    ...(corePoint && evidence ? [{ id: `seed-sp-${seed.id}-core`, text: corePoint, evidence }] : []),
    ...(positioning && factMap ? [{ id: `seed-sp-${seed.id}-position`, text: positioning, evidence: factMap }] : []),
    ...(consumerLine && evidence ? [{ id: `seed-sp-${seed.id}-consumer`, text: consumerLine, evidence }] : []),
  ]
  return normalizeProductForm({
    name: seed.name,
    specs: seed.spec,
    price: '',
    certificates: '',
    masterDocRef: '',
    materialRefIds: [],
    sellingPoints,
    intake: { text: seed.rawText.slice(0, PRODUCT_INTAKE_LIMIT), updatedAt: now },
    seed: {
      seedId: seed.id,
      subtitle: seed.subtitle,
      category: seed.category,
      sourceLabel: seed.sourceLabel,
      version: PRODUCT_SEED_VERSION,
    },
    analysis: {
      knowledge: seedAnalysisDoc(docMarkdown(seed, 'knowledge'), 'knowledge', now),
      insights: seedAnalysisDoc(docMarkdown(seed, 'insights'), 'insights', now),
      position: null,
      positionConfirmed: false,
      sellingPointsConfirmed: false,
      activeStep: 0,
    },
  })
}
