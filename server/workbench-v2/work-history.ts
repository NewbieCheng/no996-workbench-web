/**
 * Work-level history public facade: one relationship model and one read path
 * (plan 8.7/8.8). Implementation is split by responsibility:
 * - work-history-types.ts        constants, error and public record/view types
 * - work-history-core.ts         validation, display text, access, frozen-link resolution
 * - work-history-projections.ts  listWorks/listVersions/readVersion/resolveConversation
 *                                and projectKnowledgeIndex
 *
 * Pure projection over an injected snapshot. This module never reads or writes
 * real Studio data, files, SQLite, the network, the DOM or model sessions. It
 * never mints IDs: work/version/session/link IDs, display numbers and knowledge
 * short codes all come from trusted callers or trusted snapshots.
 *
 * Key rules:
 * - A work is identified by (spaceId, documentId). Titles and display names
 *   are presentation only; renaming never changes the ID.
 * - Version links are frozen evidence for the version that was saved. Changing
 *   the current main session never backfills old links, and resolving an old
 *   version never substitutes today's main session.
 * - Access is checked before filtering, sorting, counting or paginating, so
 *   revoked titles, thumbnails, counts and session IDs cannot leak.
 * - `resolveConversation` is the only place that returns a real native session
 *   ID, and only after a version link, session ownership, purpose and current
 *   authorization all verify. Unverified outcomes return no session ID.
 * - Knowledge index rows carry only display cells and trusted short codes, never
 *   real document/version/session IDs, absolute paths, URLs or credentials.
 */

export * from './work-history-types.ts'
export {
  buildWorkDisplayName,
  effectiveWorkAccess,
  formatHistoryTime,
  formatVersionLabel,
  sanitizeWorkTitle,
} from './work-history-core.ts'
export type { DisplayNameParts, SanitizeTitleOptions } from './work-history-core.ts'
export {
  listVersions,
  listWorks,
  projectKnowledgeIndex,
  readVersion,
  resolveConversation,
} from './work-history-projections.ts'
