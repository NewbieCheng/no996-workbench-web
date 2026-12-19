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
export const TOKEN_OVERRIDES = {
  '--dsw-alias-brand-primary': { light: '#C44812', dark: '#FF8A4C' },
  '--dsw-alias-button-primary-hover': { light: '#A63A0D', dark: '#FFA66E' },
}
