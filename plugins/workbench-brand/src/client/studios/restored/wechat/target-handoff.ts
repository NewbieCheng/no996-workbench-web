/**
 * Pure orchestration for WeChat's located「指哪改」handoff.
 *
 * The preview can supply rendered plain text (from a drag selection) or raw
 * markdown (from a whole-target click). Before handing anything off we read the
 * latest article, re-derive the readable location label, and require the picked
 * text to still belong to that title, block or image alt. The article, images,
 * draft autosave and publish state are never mutated and nothing is sent.
 */
import type { StudioActions, StudioContext } from '../../types.ts'
import { handoffDraft, notify } from '../shared/shell/handoff.ts'
import { IMAGE_BLOCK, splitBlocks } from './article.ts'
import {
  buildWechatTargetDraftText,
  normalizeWechatBlockIds,
  type WechatState,
  type WechatTargetSelection,
} from './model.ts'

export interface WechatTargetHandoffOutcome {
  readonly ok: boolean
  readonly message: string
}

export interface WechatTargetHandoffDeps {
  readonly actions?: StudioActions
  readonly context?: StudioContext
  readonly running: boolean
  /** Another native-draft handoff from this page is already in flight. */
  readonly busy?: boolean
  /** Latest article state, read synchronously at handoff time. */
  readonly getState: () => WechatState
}

const TARGET_EXCERPT_MAX = 120

function normalizeText(value: unknown): string {
  return typeof value === 'string'
    ? value.replace(/\u0000/g, '').replace(/\s+/g, ' ').trim()
    : ''
}

function plainInline(source: string): string {
  return source.replace(/\*\*([^*]+)\*\*/g, '$1')
}

/**
 * Plain visible text projected from the safe markdown-lite renderer, used only
 * to validate a DOM selection against its source block. Formatting markers and
 * horizontal rules produce no selectable text.
 */
function blockVisibleText(block: string): string {
  const parts: string[] = []
  for (const rawLine of block.replace(/\r\n?/g, '\n').split('\n')) {
    const line = rawLine.trimEnd()
    if (!line.trim()) continue
    const heading = /^(#{1,6})\s+(.+)$/.exec(line)
    if (heading) {
      parts.push(plainInline(heading[2]))
      continue
    }
    if (/^\s*(?:---+|\*\*\*+)\s*$/.test(line)) continue
    const quote = /^>\s?(.*)$/.exec(line)
    if (quote) {
      parts.push(plainInline(quote[1]))
      continue
    }
    const item = /^\s*(?:[-*+]|\d+[.)])\s+(.+)$/.exec(line)
    parts.push(plainInline(item ? item[1] : line))
  }
  return normalizeText(parts.join(' '))
}

type ParsedTarget =
  | { readonly kind: 'title' }
  | { readonly kind: 'content' | 'image'; readonly id: string | null; readonly legacyIndex: number | null }

function parseTargetId(raw: unknown): ParsedTarget | null {
  if (raw === 'title') return { kind: 'title' }
  if (typeof raw !== 'string') return null
  const match = /^(content|image):(.+)$/.exec(raw)
  if (!match) return null
  const kind = match[1] === 'content' ? 'content' : 'image'
  const suffix = match[2] ?? ''
  // Old callers and old in-flight handoffs may still send `content:<index>`.
  // New preview targets always use the stable `b-…` block ID.
  if (/^\d+$/.test(suffix)) {
    const index = Number(suffix)
    return Number.isSafeInteger(index) ? { kind, id: null, legacyIndex: index } : null
  }
  return suffix ? { kind, id: suffix, legacyIndex: null } : null
}

function targetExcerpt(text: string): string {
  return [...normalizeText(text)].slice(0, TARGET_EXCERPT_MAX).join('')
}

export async function handoffWechatTarget(
  deps: WechatTargetHandoffDeps,
  target: WechatTargetSelection,
): Promise<WechatTargetHandoffOutcome> {
  const fail = (message: string, report = true): WechatTargetHandoffOutcome => {
    if (report) notify(deps.actions, message, 'warning')
    return { ok: false, message }
  }
  if (deps.running) {
    return fail('正在生成或改写中，请稍候再带入修改说明；原稿保持不变。')
  }
  if (deps.busy) {
    return fail('已有一份修改说明正在带入，请稍候再试；原稿保持不变。', false)
  }
  if (typeof deps.actions?.bringToConversation !== 'function') {
    return fail('当前宿主未提供原生对话入口，未带入修改说明；原稿保持不变。')
  }

  let current: WechatState
  try {
    const value = deps.getState()
    if (!value || typeof value !== 'object') throw new TypeError('article state unavailable')
    current = value
  } catch {
    return fail('无法核对当前文章，未带入旧修改说明；请重新选择后再试。')
  }
  const stateTitle = typeof current.title === 'string' ? current.title : ''
  const stateTopic = typeof current.topic === 'string' ? current.topic : ''
  const stateContent = typeof current.content === 'string' ? current.content : ''
  const workTitle = stateTitle.trim() || stateTopic.trim() || '未命名作品'
  const handoffTitle = stateTitle.trim() || stateTopic.trim() || '公众号快捷创作草稿'
  const parsed = parseTargetId(target && target.id)
  if (!parsed) {
    return fail('未识别要修改的位置，未带入修改说明；原稿保持不变。')
  }
  const pickedText = normalizeText(target && target.text)
  let selection: WechatTargetSelection

  if (parsed.kind === 'title') {
    const displayTitle = stateTitle.trim() || stateTopic.trim() || '文章标题将显示在这里'
    if (!pickedText || !normalizeText(displayTitle).includes(pickedText)) {
      return fail('标题或选中文字已变化，未带入旧修改说明；请重新选择后再试，原稿保持不变。')
    }
    selection = { id: 'title', label: '标题', text: pickedText }
  } else {
    const blocks = splitBlocks(stateContent)
    const blockIds = normalizeWechatBlockIds(current.blockIds, blocks)
    const index = parsed.id === null ? parsed.legacyIndex : blockIds.indexOf(parsed.id)
    if (index === null || index < 0 || index >= blocks.length) {
      return fail('这个位置在当前文章中已不存在，未带入旧修改说明；请重新选择后再试，原稿保持不变。')
    }
    const block = blocks[index]
    const blockId = blockIds[index]
    if (block === undefined) {
      return fail('这个位置在当前文章中已不存在，未带入旧修改说明；请重新选择后再试，原稿保持不变。')
    }
    if (parsed.kind === 'image') {
      const image = IMAGE_BLOCK.exec(block)
      if (!image) {
        return fail('所选图片已变化，未带入旧修改说明；请重新选择后再试，原稿保持不变。')
      }
      const alt = image[1] ?? ''
      if (pickedText !== normalizeText(alt)) {
        return fail('图片说明已变化，未带入旧修改说明；请重新选择后再试，原稿保持不变。')
      }
      const imageIndex = blocks
        .slice(0, index)
        .filter((candidate) => IMAGE_BLOCK.test(candidate)).length
      const label = `配图 ${imageIndex + 1}${alt ? `「${alt}」` : ''}`
      selection = { id: `image:${blockId ?? index}`, label, text: normalizeText(alt) }
    } else {
      if (IMAGE_BLOCK.test(block)) {
        return fail('这个位置是图片而不是可改文字；请改选图片说明或正文段落，原稿保持不变。')
      }
      const visible = blockVisibleText(block)
      const raw = normalizeText(block)
      if (!visible) {
        return fail('这个位置没有可修改的文字，未带入修改说明；原稿保持不变。')
      }
      if (!pickedText || (!visible.includes(pickedText) && !raw.includes(pickedText))) {
        return fail('选中文字已不是当前段落内容，未带入旧修改说明；请重新选择后再试，原稿保持不变。')
      }
      selection = { id: `content:${blockId ?? index}`, label: `正文第 ${index + 1} 段`, text: pickedText }
    }
  }

  const draftText = buildWechatTargetDraftText(selection, workTitle)
  const excerpt = targetExcerpt(selection.text)
  const placed = await handoffDraft(deps.actions, {
    pageId: 'wechat-article',
    methodId: 'targeted-selection',
    title: handoffTitle,
    draftText,
    context: deps.context,
    items: [{ id: selection.id, text: excerpt || selection.label }],
    selectedItemIds: [selection.id],
    targetItemId: selection.id,
    mode: 'rewrite',
  })
  if (!placed) {
    const message = '未能把选区带到原生对话，原稿保持不变；可重试或直接复制选中的内容。'
    notify(deps.actions, message, 'warning')
    return { ok: false, message }
  }
  const message = '已带到原生对话（放入输入框或复制到剪贴板），尚未发送；请核对并补一句修改要求后由你发送。'
  notify(deps.actions, message, 'ok')
  return { ok: true, message }
}
