/**
 * Product stage document runs: bind an AI result to the target document and
 * source-fact baseline captured when the run starts.
 *
 * Pure helpers only. A manually edited target is a conflict (never overwrite);
 * changed source facts make the result stale (keep it, but require review).
 */
import {
  buildProductFactsText,
  normalizeAnalysisState,
  normalizeProductForm,
} from './model.ts'
import type {
  AnalysisDoc,
  AnalysisStep,
  ProductAnalysisState,
  ProductHubForm,
} from './types.ts'

export type DocRunConflictKind = 'none' | 'target-changed' | 'facts-changed'

export function docRunTargetOf(
  analysis: ProductAnalysisState,
  step: AnalysisStep,
): AnalysisDoc | null {
  return step === 0 ? analysis.knowledge : analysis.insights
}

function docFingerprint(doc: AnalysisDoc | null | undefined): string {
  if (!doc) return ''
  return JSON.stringify({
    content: doc.content,
    origin: doc.origin,
    confirmed: doc.confirmed,
    stale: doc.stale === true,
    report: doc.report ?? null,
    meta: doc.meta,
  })
}

/** Target-document fingerprint for the stage document being generated. */
export function docRunTargetSignature(form: ProductHubForm, step: AnalysisStep): string {
  const analysis = normalizeAnalysisState(normalizeProductForm(form).analysis)
  return docFingerprint(docRunTargetOf(analysis, step))
}

/** Source facts (including explicitly selected materials and confirmed upstream) sent to AI. */
export function docRunSourceSignature(form: ProductHubForm, step: AnalysisStep): string {
  const normalized = normalizeProductForm(form)
  const analysis = normalizeAnalysisState(normalized.analysis)
  const knowledge = analysis.knowledge
  return JSON.stringify({
    facts: buildProductFactsText(normalized),
    materialRefIds: [...normalized.materialRefIds].sort(),
    ...(step === 1
      ? {
          upstream: knowledge
            ? { content: knowledge.content, confirmed: knowledge.confirmed, stale: knowledge.stale === true }
            : null,
        }
      : {}),
  })
}

/**
 * Compare the live form against the run-start baseline.
 * `target-changed` wins over `facts-changed`: user edits to the generated stage
 * document must never be overwritten, even if other facts also changed.
 */
export function classifyDocRunConflict(
  step: AnalysisStep,
  baseline: ProductHubForm,
  current: ProductHubForm,
): DocRunConflictKind {
  if (docRunTargetSignature(current, step) !== docRunTargetSignature(baseline, step)) return 'target-changed'
  if (docRunSourceSignature(current, step) !== docRunSourceSignature(baseline, step)) return 'facts-changed'
  return 'none'
}
