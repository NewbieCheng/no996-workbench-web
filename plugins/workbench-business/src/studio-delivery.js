/**
 * Stable entry point for the Studio delivery Host service. The implementation
 * is split by responsibility under `./delivery/`; this file preserves the
 * public export used by `host.js` and the existing service tests.
 */
export { createStudioDeliveryService } from './delivery/service.js'
