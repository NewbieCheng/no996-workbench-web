/** 阶段分析元数据的归一化（纯逻辑，无 React/DOM/宿主依赖）。 */
import type { AnalysisMeta } from './types.ts'

export function normalizeAnalysisMeta(raw: unknown): AnalysisMeta {
  const metaRaw = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}
  const generatedAt =
    typeof metaRaw.generatedAt === 'number' && Number.isFinite(metaRaw.generatedAt) ? metaRaw.generatedAt : 0
  const mode =
    metaRaw.mode === 'rewrite' || metaRaw.mode === 'generate' || metaRaw.mode === 'knowledge' || metaRaw.mode === 'insights'
      ? metaRaw.mode
      : undefined
  const rawDemo = metaRaw.demo && typeof metaRaw.demo === 'object' && !Array.isArray(metaRaw.demo)
    ? metaRaw.demo as Record<string, unknown>
    : null
  const demo = rawDemo
    && typeof rawDemo.datasetId === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(rawDemo.datasetId)
    && typeof rawDemo.datasetVersion === 'number' && Number.isInteger(rawDemo.datasetVersion) && rawDemo.datasetVersion > 0
    && typeof rawDemo.sourceLabel === 'string' && rawDemo.sourceLabel.trim()
    ? {
        datasetId: rawDemo.datasetId.slice(0, 80),
        datasetVersion: rawDemo.datasetVersion,
        sourceLabel: rawDemo.sourceLabel.trim().slice(0, 250),
      }
    : undefined
  return {
    generatedAt,
    ...(typeof metaRaw.receiptId === 'string' && metaRaw.receiptId ? { receiptId: metaRaw.receiptId.slice(0, 200) } : {}),
    ...(typeof metaRaw.sessionId === 'string' && metaRaw.sessionId ? { sessionId: metaRaw.sessionId.slice(0, 200) } : {}),
    ...(typeof metaRaw.turn === 'number' && Number.isFinite(metaRaw.turn) ? { turn: metaRaw.turn } : {}),
    ...(typeof metaRaw.seq === 'number' && Number.isFinite(metaRaw.seq) ? { seq: metaRaw.seq } : {}),
    ...(mode ? { mode } : {}),
    ...(demo ? { demo } : {}),
  }
}
