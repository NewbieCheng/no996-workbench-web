import type { UiReferenceLocale } from './types.ts'

/**
 * 五页 UI 参考的统一预览提示与动作清单（U0 冻结）。
 *
 * 规则：
 * - 页面上的“生成 / 上传 / 保存 / 导出 / 下载 / 历史”等控件，要么只改变页面局部状态并展示
 *   预置示例，要么用 `previewNotice()` 明确提示“UI 预览，未连接真实服务”；不能无响应，
 *   也不能显示“已保存/已生成/已上传”却不给示例结果或预览标记。
 * - 这里不发送请求、不写 localStorage/IndexedDB、不触发生成文件。
 * - 页内可以有自己额外的动作，用 `createPreviewNotice()` 自定义动作名即可。
 */

/** [id, 中文动作名, English label] —— 动作清单一经发布只增不改名。 */
export const PREVIEW_ACTIONS = [
  ['select-product', '切换产品', 'Switch product'],
  ['create-product', '创建产品', 'Create product'],
  ['rename-product', '重命名产品', 'Rename product'],
  ['delete-product', '删除产品', 'Delete product'],
  ['upload-material', '添加产品资料', 'Add product material'],
  ['paste-material', '粘贴产品资料', 'Paste product material'],
  ['parse-material', '查看示例解析', 'View sample parsing'],
  ['remove-material', '移除资料', 'Remove material'],
  ['generate-cognition', '生成基础认知', 'Generate base cognition'],
  ['edit-cognition', '编辑基础认知', 'Edit base cognition'],
  ['confirm-cognition', '确认基础认知', 'Confirm base cognition'],
  ['generate-doc', '生成母文档', 'Generate master document'],
  ['regenerate-doc', '重新生成母文档', 'Regenerate master document'],
  ['save-doc', '保存母文档编辑', 'Save document edits'],
  ['confirm-doc', '确认母文档', 'Confirm master document'],
  ['open-doc-history', '查看文档历史', 'Open document history'],
  ['upload-photo', '添加产品实拍', 'Add product photo'],
  ['select-photo', '选择示例实拍', 'Select sample photo'],
  ['set-main-photo', '设为主图', 'Set main photo'],
  ['remove-photo', '删除实拍素材', 'Remove photo'],
  ['toggle-output-option', '调整输出选择', 'Adjust output options'],
  ['generate-images', '生成产品细节图', 'Generate product images'],
  ['retry-images', '重新生成细节图', 'Retry product images'],
  ['export-images', '导出细节图', 'Export product images'],
  ['select-template', '选择海报模板', 'Select poster template'],
  ['select-copy-draft', '选择文案草稿', 'Select copy draft'],
  ['edit-copy', '编辑海报文案', 'Edit poster copy'],
  ['switch-size', '切换海报尺寸', 'Switch poster size'],
  ['switch-theme', '切换海报主题', 'Switch poster theme'],
  ['save-poster-work', '保存海报作品', 'Save poster work'],
  ['open-poster-history', '打开海报历史', 'Open poster history'],
  ['export-poster', '导出海报', 'Export poster'],
  ['select-reference-poster', '选择参考海报', 'Select reference poster'],
  ['analyze-reference-poster', '拆解参考海报', 'Analyze reference poster'],
  ['edit-breakdown', '修改拆解要点', 'Edit breakdown points'],
  ['edit-remake-copy', '填写复刻文案', 'Edit remake copy'],
  ['toggle-remake-confirm', '勾选生成前确认', 'Toggle pre-generation checks'],
  ['generate-remake', '质检生成复刻海报', 'Generate remake preview'],
  ['switch-remake-view', '切换版式与 AI 对照', 'Switch layout / AI comparison'],
  ['open-remake-history', '打开复刻历史', 'Open remake history'],
  ['save-remake', '保存复刻作品', 'Save remake work'],
  ['export-remake', '导出复刻作品', 'Export remake work'],
  ['edit-handoff', '编辑资料交接卡', 'Edit handoff card'],
  ['confirm-handoff', '确认资料交接卡', 'Confirm handoff card'],
  ['select-framework', '选择内容框架', 'Select content framework'],
  ['select-detail-copy', '选定文案版本', 'Select copy version'],
  ['edit-detail-copy', '编辑详情页文案', 'Edit detail page copy'],
  ['regenerate-detail-copy', '重新生成文案', 'Regenerate copy'],
  ['add-detail-screen', '增加分屏', 'Add detail screen'],
  ['reorder-detail-screens', '重排分屏', 'Reorder detail screens'],
  ['edit-detail-screen', '编辑分屏', 'Edit detail screen'],
  ['switch-detail-theme', '切换详情页主题', 'Switch detail page theme'],
  ['switch-detail-view', '切换线框与视觉', 'Switch wireframe / visual'],
  ['open-detail-history', '打开详情页历史', 'Open detail page history'],
  ['export-detail-page', '导出详情页', 'Export detail page'],
] as const

export type PreviewAction = (typeof PREVIEW_ACTIONS)[number][0]

const ACTION_LABELS: Record<string, Record<UiReferenceLocale, string>> = Object.fromEntries(
  PREVIEW_ACTIONS.map(([id, zh, en]) => [id, { 'zh-CN': zh, 'en-US': en }]),
)

const PREVIEW_LABELS: Record<UiReferenceLocale, string> = {
  'zh-CN': 'UI 预览',
  'en-US': 'UI preview',
}

export const PREVIEW_ACTION_IDS: readonly PreviewAction[] = PREVIEW_ACTIONS.map(([id]) => id)

export function isPreviewAction(value: string): value is PreviewAction {
  return Object.prototype.hasOwnProperty.call(ACTION_LABELS, value)
}

export function previewActionLabel(action: string, locale: UiReferenceLocale = 'zh-CN'): string {
  return ACTION_LABELS[action]?.[locale] ?? action
}

export interface PreviewNoticeOptions {
  /** 动作作用的对象，例如产品名、作品名、分屏序号。 */
  target?: string
  /** 页面切换到的示例状态说明，如“已切换到示例结果”。不要写成真实成功。 */
  effect?: string
  locale?: UiReferenceLocale
}

export interface UiPreviewNotice {
  kind: 'preview' | 'unsupported'
  action: string
  /** 统一徽标文案：中文“UI 预览” / English “UI preview”。 */
  label: string
  locale: UiReferenceLocale
  /** 可直接交给 `onNotice` 或本地提示条展示的完整文本。 */
  text: string
}

function buildNotice(
  kind: UiPreviewNotice['kind'],
  action: string,
  actionLabel: string,
  options: PreviewNoticeOptions,
): UiPreviewNotice {
  const locale = options.locale ?? 'zh-CN'
  const label = PREVIEW_LABELS[locale]
  const target = options.target?.trim()
  const effect = options.effect?.trim()
  if (kind === 'unsupported') {
    const text =
      locale === 'en-US'
        ? `${label}: “${actionLabel}”${target ? ` (${target})` : ''} is not connected to a real service.`
        : `${label}：「${actionLabel}」${target ? `（${target}）` : ''}暂未连接真实服务。`
    return { kind, action, label, locale, text }
  }
  const text =
    locale === 'en-US'
      ? `${label}: “${actionLabel}”${target ? ` (${target})` : ''} is for interface demonstration only; no real service is connected.${effect ? ` ${effect}` : ''} It does not call a model, upload, persist, or generate real files.`
      : `${label}：「${actionLabel}」${target ? `（${target}）` : ''}仅用于界面演示，未连接真实服务。${effect ? `${effect}` : ''}不会调用模型、上传、写入持久存储或生成真实文件。`
  return { kind, action, label, locale, text }
}

/** 标准动作的统一预览提示（不执行任何真实操作）。 */
export function previewNotice(action: PreviewAction, options: PreviewNoticeOptions = {}): UiPreviewNotice {
  const locale = options.locale ?? 'zh-CN'
  return buildNotice('preview', action, previewActionLabel(action, locale), options)
}

/** 只需要一行文本时使用；等价于 `previewNotice(action, options).text`。 */
export function previewNoticeText(action: PreviewAction, options: PreviewNoticeOptions = {}): string {
  return previewNotice(action, options).text
}

/** 页内额外动作使用：传入自己的中文/English 动作名，仍保证统一“UI 预览”措辞。 */
export function createPreviewNotice(actionLabel: string, options: PreviewNoticeOptions & { actionId?: string } = {}): UiPreviewNotice {
  return buildNotice('preview', options.actionId ?? actionLabel, actionLabel, options)
}

/** 明确提示某个入口尚未连接（如暂不可用的上传/导出）。 */
export function unavailableNotice(
  featureLabel: string,
  options: { target?: string; locale?: UiReferenceLocale; actionId?: string } = {},
): UiPreviewNotice {
  return buildNotice('unsupported', options.actionId ?? featureLabel, featureLabel, options)
}

/** 五页统一的只读说明文案，可放在页面底部或弹层里。 */
export function previewFooterNote(locale: UiReferenceLocale = 'zh-CN'): string {
  return locale === 'en-US'
    ? `${PREVIEW_LABELS[locale]} · Samples are fictional and in-memory only. Generating, uploading, exporting and history are interface demonstrations; no model, upload, persistence or real files are involved.`
    : `${PREVIEW_LABELS[locale]} · 页面中的产品、图片、文案均为虚构示例，只在当前页面内切换。生成、上传、导出与历史均为界面演示，不调用模型、不上传、不持久保存、不生成真实文件。`
}
