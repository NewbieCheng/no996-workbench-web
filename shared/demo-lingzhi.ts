/**
 * 纯示例结果模型：用户提供文档转换出的演示图库与只读上下文。
 *
 * 与官方生成证据分离：这里不接受 receipt、sessionId 或任意 URL，也不推断
 * 图片是模型生成的。宿主只从受控示例路由提供已随仓库发布的网页副本。
 */
export const DEMO_LINGZHI_DATASET_ID = 'lingzhi-peptide'
export const DEMO_LINGZHI_VERSION = 1
export const DEMO_LINGZHI_ASSET_PREFIX = '/local/v1/demo-lingzhi/assets/'
export const DEMO_LINGZHI_NOTICE =
  '根据用户提供的 Word 文档整理的演示结果，不是本系统实际 AI 生成记录；图片无生成回执，上下文为派生回放，不是原始会话。'

export interface DemoGalleryAsset {
  readonly assetId: string
  readonly caption: string
  readonly attemptLabel: string
  readonly url: string
  readonly width: number
  readonly height: number
  readonly bytes: number
  readonly mediaType: 'image/jpeg'
}

export interface DemoContextMessage {
  readonly role: 'user' | 'assistant'
  readonly text: string
  readonly assetIds?: readonly string[]
}

export interface DemoGalleryContext {
  readonly conversationId: string
  readonly title: string
  readonly disclosure: string
  readonly originalSessionProvided: false
  readonly messages: readonly DemoContextMessage[]
}

export interface DemoGalleryWork {
  readonly workId: string
  readonly title: string
  readonly summary: string
  readonly completeness: string
  readonly limitations: readonly string[]
  readonly assets: readonly DemoGalleryAsset[]
  readonly context: DemoGalleryContext | null
}

export interface DemoGallery {
  readonly datasetId: string
  readonly datasetVersion: number
  readonly sourceLabel: string
  readonly notice: string
  readonly works: readonly DemoGalleryWork[]
}

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null
}

function clean(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

function positiveInt(value: unknown, max: number): number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= max ? value : 0
}

function idOf(value: unknown, max = 100): string {
  const id = clean(value, max)
  return /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(id) ? id : ''
}

function stringList(value: unknown, maxItems: number, maxLength: number): string[] {
  if (!Array.isArray(value)) return []
  const out: string[] = []
  for (const item of value.slice(0, maxItems)) {
    const text = clean(item, maxLength)
    if (text && !out.includes(text)) out.push(text)
  }
  return out
}

function normalizeAsset(raw: unknown, allowedIds: ReadonlySet<string>): DemoGalleryAsset | null {
  const value = record(raw)
  if (!value) return null
  const assetId = idOf(value.assetId, 40)
  const width = positiveInt(value.width, 8192)
  const height = positiveInt(value.height, 8192)
  const bytes = positiveInt(value.bytes, 20 * 1024 * 1024)
  const caption = clean(value.caption, 300)
  const mediaType = value.mediaType === 'image/jpeg' ? 'image/jpeg' : ''
  if (!assetId.match(/^img-\d{3}$/) || !allowedIds.has(assetId) || !width || !height || !bytes || !mediaType) return null
  if (value.url !== `${DEMO_LINGZHI_ASSET_PREFIX}${assetId}.jpg`) return null
  return {
    assetId,
    caption,
    attemptLabel: clean(value.attemptLabel, 100) || '文档嵌入示例图',
    url: value.url,
    width,
    height,
    bytes,
    mediaType,
  }
}

function normalizeContext(raw: unknown, assetIds: ReadonlySet<string>): DemoGalleryContext | null {
  const value = record(raw)
  if (!value) return null
  const conversationId = idOf(value.conversationId, 100)
  const title = clean(value.title, 200)
  const disclosure = clean(value.disclosure, 300)
  if (!conversationId || !title || !disclosure) return null
  const messages: DemoContextMessage[] = []
  for (const entry of Array.isArray(value.messages) ? value.messages.slice(0, 20) : []) {
    const item = record(entry)
    if (!item) continue
    const role = item.role === 'user' || item.role === 'assistant' ? item.role : null
    const text = clean(item.text, 1600)
    if (!role || !text) continue
    const linked = stringList(item.assetIds, 8, 40).filter((id) => assetIds.has(id))
    messages.push({ role, text, ...(linked.length > 0 ? { assetIds: linked } : {}) })
  }
  if (messages.length === 0) return null
  return { conversationId, title, disclosure, originalSessionProvided: false, messages }
}

/** Drop untrusted/foreign demo fields instead of coercing them into verified evidence. */
export function normalizeDemoGallery(raw: unknown): DemoGallery | undefined {
  const value = record(raw)
  if (!value || idOf(value.datasetId, 80) !== DEMO_LINGZHI_DATASET_ID
    || positiveInt(value.datasetVersion, 1000) !== DEMO_LINGZHI_VERSION) return undefined
  const works: DemoGalleryWork[] = []
  const seenWorkIds = new Set<string>()
  const seenAssetIds = new Set<string>()
  for (const entry of Array.isArray(value.works) ? value.works.slice(0, 8) : []) {
    const work = record(entry)
    if (!work) continue
    const workId = idOf(work.workId, 100)
    const title = clean(work.title, 200)
    const summary = clean(work.summary, 500)
    if (!workId || seenWorkIds.has(workId) || !title) continue
    const declaredAssetIds = new Set(
      Array.isArray(work.assets)
        ? work.assets.map((item) => idOf(record(item)?.assetId, 40)).filter(Boolean)
        : [],
    )
    const assets: DemoGalleryAsset[] = []
    for (const item of Array.isArray(work.assets) ? work.assets.slice(0, 40) : []) {
      const asset = normalizeAsset(item, declaredAssetIds)
      if (!asset || seenAssetIds.has(asset.assetId)) continue
      seenAssetIds.add(asset.assetId)
      assets.push(asset)
    }
    const localAssetIds = new Set(assets.map((asset) => asset.assetId))
    const context = normalizeContext(work.context, localAssetIds)
    seenWorkIds.add(workId)
    works.push({
      workId,
      title,
      summary,
      completeness: clean(work.completeness, 80),
      limitations: stringList(work.limitations, 8, 300),
      assets,
      context,
    })
  }
  if (works.length === 0) return undefined
  return {
    datasetId: DEMO_LINGZHI_DATASET_ID,
    datasetVersion: DEMO_LINGZHI_VERSION,
    sourceLabel: clean(value.sourceLabel, 250) || '用户提供的 Word 文档 · 演示数据',
    notice: DEMO_LINGZHI_NOTICE,
    works,
  }
}

export function demoGalleryAssets(gallery: DemoGallery | undefined): readonly DemoGalleryAsset[] {
  return gallery ? gallery.works.flatMap((work) => work.assets) : []
}

/** Bounded read-only document contexts (for example the three product-center replays). */
export function normalizeDemoConversations(raw: unknown): readonly DemoGalleryContext[] {
  const out: DemoGalleryContext[] = []
  const seen = new Set<string>()
  for (const entry of Array.isArray(raw) ? raw.slice(0, 8) : []) {
    const context = normalizeContext(entry, new Set())
    if (!context || seen.has(context.conversationId)) continue
    seen.add(context.conversationId)
    out.push(context)
  }
  return out
}
