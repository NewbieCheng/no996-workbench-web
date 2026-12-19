/**
 * Build-time replacement for the legacy Vite-only `page-registry.ts`.
 *
 * It is the same-source registration for the 27 retained business preview
 * assets (ui02 / ui05 / ui06, nine views each). Removed preview owners
 * (ui03 chat, ui04 memory/knowledge, ui07 settings) are intentionally not
 * imported or bundled. No page component is copied or rewritten here.
 */
import { collectSuperPageRegistrations } from '../../../../src/features/super-workbench/page-contract.ts'
import ui02 from '../../../../src/features/super-workbench-pages/ui02/register.tsx'
import ui05 from '../../../../src/features/super-workbench-pages/ui05/register.tsx'
import ui06 from '../../../../src/features/super-workbench-pages/ui06/register.tsx'

// `import.meta.glob(..., { eager: true })` yields module namespace objects
// shaped `{ default: [...] }`; wrap each default import to keep the exact
// input shape expected by `collectSuperPageRegistrations`.
export const SUPER_PAGE_MODULES: Record<string, unknown> = {
  ui02: { default: ui02 },
  ui05: { default: ui05 },
  ui06: { default: ui06 },
}

export const SUPER_PAGE_REGISTRY = collectSuperPageRegistrations(SUPER_PAGE_MODULES)
