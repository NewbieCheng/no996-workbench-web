/**
 * S2 team backend public surface: native Agent Teams observation projection,
 * local work-group messages, idempotent send-to-lead routing and the
 * `/local/v1/team/*` route adapter.
 */
export { createTeamService, handleTeamRoute, TeamServiceError } from './service.ts'
export type {
  TeamRouteContext,
  TeamRouteOutcome,
  TeamService,
  TeamServiceOptions,
} from './service.ts'
export { findTeamModePatch, TEAM_MODE_PATCH_RELATIVE } from './patch.ts'
export {
  MAX_ACTIVITIES,
  MAX_LAST_SUMMARY_CODE_POINTS,
  TeamObservationStore,
  projectObservation,
} from './observer.ts'
export type { ProjectedObservation, RootObservation } from './observer.ts'
export { teamStatePaths } from './store.ts'
