import type { StudioDomain } from '../studio-domain.ts'

function invalid(reason: string): never {
  throw Error(`INVALID_OUTPUT：${reason}，已保留原稿`)
}

function exact(value: unknown, keys: string[]) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).length !== keys.length || !keys.every(k => Object.hasOwn(value, k))) {
    invalid(`结果应且仅应包含 ${keys.join('、')}`)
  }
  return value as Record<string, unknown>
}

function normalized(value: string) {
  return value.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}\p{Cf}]/gu, '')
}

function text(value: unknown, max: number, multiline = false) {
  if (typeof value !== 'string' || value.length > max || !normalized(value) ||
      (!multiline && /[\r\n]/.test(value)) || /(?:图片|配图|文章|笔记)(?:已|已经)(?:生成|上传|发布|排版)|已(?:经)?(?:为你)?(?:生成|上传|发布|排版)(?:了)?(?:图片|配图|文章|笔记)|!\[[^\]]*\]\(|<img\b/i.test(value)) {
    invalid('文本缺失、过长或包含非文字交付')
  }
  return value.trim()
}

function list(value: unknown, min: number, max: number, length: number) {
  if (!Array.isArray(value) || value.length < min || value.length > max) invalid('候选数量不符')
  const rows = value.map(item => text(item, length))
  if (new Set(rows.map(normalized)).size !== rows.length) invalid('候选重复')
  return rows
}

const common = ['topic', 'platform', 'goal', 'productText', 'personaText', 'materialText', 'referenceText',
  'audience', 'contentMode', 'expressionStyle', 'voiceTone', 'length', 'creativeRequirements', 'extraParams', 'hardCheck']
const xhs = [...common, 'autoTags', 'summary', 'tags']
const wechat = [...common, 'articleTemplate']

function auxiliary(inputs: string[]) {
  const angles: StudioDomain = {
    inputs, required: ['topic'],
    validate: data => list(exact(data, ['angles']).angles, 3, 3, 800),
  }
  const outline: StudioDomain = {
    inputs: [...inputs, 'title', 'content', 'imageCount'], required: ['topic'],
    validate: data => list(exact(data, ['blocks']).blocks, 3, 5, 1000),
  }
  const rewrite: StudioDomain = {
    inputs: [...inputs, 'title', 'targetText', 'targetItemId'], required: ['targetText', 'targetItemId'],
    validate(data, input) {
      const content = text(exact(data, ['content']).content, 20000, true)
      if (input.targetItemId !== 'content' || !input.targetText || normalized(content) === normalized(input.targetText)) {
        invalid('改写目标不是正文或正文没有变化')
      }
      return [content]
    },
  }
  return { angles, outline, rewrite }
}

const note = auxiliary(xhs)
const article = auxiliary(wechat)

// The client consumes validated items in slot order; never parse headings from prose.
export const socialDomain: Record<string, StudioDomain> = {
  'xiaohongshu:generate': {
    inputs: xhs, required: ['topic'],
    validate(data, input) {
      const { title, content, summary, tags } = exact(data, ['title', 'content', 'summary', 'tags'])
      const topicTags = list(tags, input.autoTags === 'true' ? 1 : 0, input.autoTags === 'false' ? 0 : 10, 16)
      if (topicTags.some(tag => /[#\s]/.test(tag))) invalid('标签不得含井号或空格')
      return [text(title, input.contentMode === 'article' ? 64 : 40), text(content, 20000, true), text(summary, 400), ...topicTags]
    },
  },
  'xiaohongshu:angles': note.angles,
  'xiaohongshu:outline': note.outline,
  'xiaohongshu:rewrite': note.rewrite,
  'xiaohongshu:image': {
    inputs: [...xhs, 'title', 'pageIndex', 'pageRole', 'caption', 'imagePrompt', 'structure'],
    required: ['topic', 'pageIndex', 'caption'],
    validate(data, input) {
      const { caption } = exact(data, ['caption'])
      const value = text(caption, 2000, true)
      if (!input.caption || normalized(value) !== normalized(input.caption)) {
        invalid('生图回执应原样回传本页图上文字')
      }
      return [value]
    },
  },
  'wechat-article:generate': {
    inputs: wechat, required: ['topic'],
    validate(data) {
      const { title, content } = exact(data, ['title', 'content'])
      return [text(title, 64), text(content, 20000, true)]
    },
  },
  'wechat-article:rewrite': article.rewrite,
}
