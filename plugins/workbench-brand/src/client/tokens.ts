/** Stable identity shared by the sidebar entry and the main panel. */
export const PANEL_ID = 'no996.workbench'

/** Document title maintained globally while the brand plugin is enabled. */
export const BRAND_TITLE = '今天不加班'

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
  '--dsw-alias-bg-layer-1': { light: '#FFFFFF', dark: '#101215' },
  '--dsw-alias-bg-layer-2': { light: '#F7F8FA', dark: '#16181C' },
  '--dsw-alias-bg-layer-3': { light: '#F1F3F5', dark: '#1D2026' },
  '--dsw-alias-bg-overlay': { light: '#FFFFFF', dark: '#111317' },
  '--dsw-alias-card-fill': { light: 'rgba(255, 255, 255, 0.72)', dark: 'rgba(255, 255, 255, 0.04)' },
  '--dsw-alias-card-fill-hover': { light: 'rgba(255, 255, 255, 0.90)', dark: 'rgba(255, 255, 255, 0.065)' },
  '--dsw-specific-sidebar-fill': { light: '#F4F5F7', dark: '#101114' },
  '--dsw-alias-border-l1': { light: 'rgba(9, 9, 11, 0.07)', dark: 'rgba(255, 255, 255, 0.075)' },
  '--dsw-alias-border-l2': { light: 'rgba(9, 9, 11, 0.13)', dark: 'rgba(255, 255, 255, 0.13)' },
  '--dsw-alias-border-l3': { light: 'rgba(9, 9, 11, 0.16)', dark: 'rgba(255, 255, 255, 0.16)' },
  '--dsw-alias-interactive-bg-hover': { light: 'rgba(5, 29, 67, 0.05)', dark: 'rgba(255, 255, 255, 0.06)' },
  '--dsw-alias-interactive-bg-active': { light: 'rgba(255, 100, 0, 0.10)', dark: 'rgba(255, 100, 0, 0.14)' },
  '--dsw-alias-label-primary': { light: '#0A0B0D', dark: '#F5F6F7' },
  '--dsw-alias-label-secondary': { light: '#63666E', dark: '#8B909A' },
  '--dsw-alias-label-tertiary': { light: '#81858C', dark: '#6E737D' },
  '--dsw-font-family': { light: ALIBABA_PUHUITI_STACK, dark: ALIBABA_PUHUITI_STACK },
}
