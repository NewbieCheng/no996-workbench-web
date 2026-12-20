/** Stable identity shared by the sidebar entry and the main panel. */
export const PANEL_ID = 'no996.workbench'

/** Document title maintained while the workbench panel is mounted. */
export const BRAND_TITLE = '不加班 AI 工作台'

/** Theme override layer source id (owned and disposed by this plugin). */
export const THEME_SOURCE = 'no996-workbench-brand'

/**
 * Official `ctx.theme.overrideTokens` layer: only alias tokens, with explicit
 * light and dark values so text and controls keep contrast in both schemes.
 * The injected stylesheet is the only owner of component-local styles.
 */
const ALIBABA_PUHUITI_STACK =
  "'Alibaba PuHuiTi', -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif"

export const TOKEN_OVERRIDES = {
  '--dsw-alias-brand-primary': { light: '#FF6400', dark: '#FF7A24' },
  '--dsw-alias-button-primary-hover': { light: '#E55A00', dark: '#FF9248' },
  '--dsw-alias-bg-base': { light: '#FBFBFC', dark: '#08090A' },
  '--dsw-specific-sidebar-fill': { light: '#F4F5F7', dark: '#101114' },
  '--dsw-alias-border-l1': { light: 'rgba(9, 9, 11, 0.07)', dark: 'rgba(255, 255, 255, 0.075)' },
  '--dsw-alias-interactive-bg-hover': { light: 'rgba(5, 29, 67, 0.05)', dark: 'rgba(255, 255, 255, 0.06)' },
  '--dsw-font-family': { light: ALIBABA_PUHUITI_STACK, dark: ALIBABA_PUHUITI_STACK },
}
