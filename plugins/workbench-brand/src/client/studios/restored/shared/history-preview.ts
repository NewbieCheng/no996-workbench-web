/**
 * Stable entry for the human-readable history preview. The pure view-model
 * implementation and its static label configuration live in `./history/`.
 */
export type {
  HistoryPreviewField,
  HistoryPreviewItem,
  HistoryPreviewSection,
} from './history/preview.ts'
export { buildHistoryPreview } from './history/preview.ts'
