/**
 * P2-08 public facade: right-dock target resolution, follow/pin, binding epochs
 * and explicit expand / new / retry intents.
 *
 * Implementation is split by responsibility, all in this directory:
 * - `dock-target-types.ts`   shared contracts and constants (no runtime logic)
 * - `dock-target-resolve.ts` 06 slot resolution, member/ordinary branches, pin/follow, target keys
 * - `dock-target-session.ts` binding epoch, subscription release, late results and focus
 * - `dock-target-intent.ts`  expand / new-in-project / new-standalone / retry controller
 *
 * Pure logic only: no React, DOM, storage, network, timer, or model calls. The
 * Host remains the source of truth for 06 bindings and permissions; a business
 * entry never guesses a recipient from the native session list, while native
 * ordinary conversations keep their own explicit branch.
 */
export * from './dock-target-types.ts'
export * from './dock-target-resolve.ts'
export * from './dock-target-session.ts'
export * from './dock-target-intent.ts'
