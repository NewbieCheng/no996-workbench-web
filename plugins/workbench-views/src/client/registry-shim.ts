/**
 * Build-time replacement for the legacy Vite-only `page-registry.ts`.
 *
 * It is the same-source registration for the 27 retained business preview
 * assets (operations / content-studios / media-studios, nine views each).
 * Removed preview owners (chat, memory/knowledge, settings) are intentionally
 * not imported or bundled. No page component is copied or rewritten here.
 */
import { collectSuperPageRegistrations } from '../../../../src/features/super-workbench/page-contract.ts'
import operations from '../../../../src/features/super-workbench-pages/operations/register.tsx'
import contentStudios from '../../../../src/features/super-workbench-pages/content-studios/register.tsx'
import mediaStudios from '../../../../src/features/super-workbench-pages/media-studios/register.tsx'

// `import.meta.glob(..., { eager: true })` yields module namespace objects
// shaped `{ default: [...] }`; wrap each default import to keep the exact
// input shape expected by `collectSuperPageRegistrations`.
export const SUPER_PAGE_MODULES: Record<string, unknown> = {
  operations: { default: operations },
  'content-studios': { default: contentStudios },
  'media-studios': { default: mediaStudios },
}

export const SUPER_PAGE_REGISTRY = collectSuperPageRegistrations(SUPER_PAGE_MODULES)
