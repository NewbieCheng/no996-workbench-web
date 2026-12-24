/** Build-time virtual modules provided by scripts/build-client.mjs. */
declare module 'virtual:no996-views-css' {
  const css: string
  export default css
}

declare module 'virtual:no996-logo' {
  const dataUrl: string
  export default dataUrl
}

// Shared workbench-ui imports its tokens as text; the views build resolves
// every CSS import to a no-op module and injects shared tokens at runtime.
declare module '*.css' {
  const css: string
  export default css
}

// The reused preview sources were authored with Vite's import.meta helpers.
// At runtime the views build adapters replace both calls; these declarations
// keep the source type-checkable without depending on Vite.
interface ImportMetaEnv {
  readonly BASE_URL: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
  glob(pattern: string, options?: Record<string, unknown>): Record<string, unknown>
}
