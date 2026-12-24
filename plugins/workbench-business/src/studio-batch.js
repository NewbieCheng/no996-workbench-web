/**
 * Stable entry point for the Studio batch Host service. The implementation is
 * split by responsibility under `./batch/`; this file preserves the public
 * exports used by `host.js` and the existing service tests.
 */
export { createStudioBatchHandler } from './batch/service.js'
export { STUDIO_BATCH_ROUTES } from './batch/contract.js'
