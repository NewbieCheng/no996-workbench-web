/**
 * Build-time replacement for the legacy Vite-only `page-registry.ts`.
 *
 * It is the same-source registration: every owner `register.tsx` under
 * src/features/super-workbench-pages is imported eagerly and collected by the
 * existing `collectSuperPageRegistrations` pure function. No page component
 * is copied or rewritten here.
 */
import { collectSuperPageRegistrations } from '../../../../src/features/super-workbench/page-contract.ts'
import ui02 from '../../../../src/features/super-workbench-pages/ui02/register.tsx'
import ui03 from '../../../../src/features/super-workbench-pages/ui03/register.tsx'
import ui04 from '../../../../src/features/super-workbench-pages/ui04/register.tsx'
import ui05 from '../../../../src/features/super-workbench-pages/ui05/register.tsx'
import ui06 from '../../../../src/features/super-workbench-pages/ui06/register.tsx'
import ui07 from '../../../../src/features/super-workbench-pages/ui07/register.tsx'

// `import.meta.glob(..., { eager: true })` yields module namespace objects
// shaped `{ default: [...] }`; wrap each default import to keep the exact
// input shape expected by `collectSuperPageRegistrations`.
export const SUPER_PAGE_MODULES: Record<string, unknown> = {
  ui02: { default: ui02 },
  ui03: { default: ui03 },
  ui04: { default: ui04 },
  ui05: { default: ui05 },
  ui06: { default: ui06 },
  ui07: { default: ui07 },
}

export const SUPER_PAGE_REGISTRY = collectSuperPageRegistrations(SUPER_PAGE_MODULES)
