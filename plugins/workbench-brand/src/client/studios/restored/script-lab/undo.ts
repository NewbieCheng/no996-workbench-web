/**
 * Snapshot clones for script-lab undo.
 *
 * Drafts contain only plain data; copy every nested object/array so a later
 * edit cannot mutate a recorded snapshot. Kept React/DOM-free for tests.
 */
import type {
  LiveScriptDraft,
  RestoredLiveProduct,
  RestoredLiveSegment,
  RestoredVideoSegment,
  VideoScriptDraft,
} from './types.ts'

function cloneVideoSegment(segment: RestoredVideoSegment): RestoredVideoSegment {
  return { ...segment }
}

function cloneLiveSegment(segment: RestoredLiveSegment): RestoredLiveSegment {
  return { ...segment }
}

function cloneLiveProduct(product: RestoredLiveProduct): RestoredLiveProduct {
  return { ...product }
}

export function cloneVideoDraft(draft: VideoScriptDraft): VideoScriptDraft {
  return {
    ...draft,
    config: { ...draft.config },
    segments: draft.segments.map(cloneVideoSegment),
    editedIds: [...draft.editedIds],
    breakdown: draft.breakdown.map(cloneVideoSegment),
  }
}

export function cloneLiveDraft(draft: LiveScriptDraft): LiveScriptDraft {
  return {
    ...draft,
    config: { ...draft.config },
    segments: draft.segments.map(cloneLiveSegment),
    products: draft.products.map(cloneLiveProduct),
    editedIds: [...draft.editedIds],
  }
}
