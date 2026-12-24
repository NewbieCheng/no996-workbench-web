/** Static copy and metadata for the"关于我们" footer dialog. */
export const ABOUT_TRIGGER_LABEL = '关于我们'
export const ABOUT_DIALOG_LABEL = '关于我们'
export const ABOUT_CLOSE_LABEL = '关闭关于我们'
export const ABOUT_CONFIRM_LABEL = '知道了'
export const ABOUT_DESCRIPTION = '面向内容创作、电商视觉与团队协作的 AI 工作台，基于官方 DSH Web 原生对话与执行链构建。'

export interface AboutMetaRow {
  readonly label: string
  readonly value: string
}

export const ABOUT_META_ROWS: readonly AboutMetaRow[] = [
  { label: '品牌', value: '今天不加班 AI' },
  { label: '外观', value: '浅色 / 深色双模式' },
]
