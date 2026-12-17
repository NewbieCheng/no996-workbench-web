/**
 * Native DSH runtime adapter (D02). Production code imports `createRuntime`
 * from here; the shared RuntimePort is the only contract above it.
 */
export { createRuntime } from './harness.ts'
export type {
  RuntimeDiagnostic,
  RuntimeDiagnosticLifecycle,
  RuntimeDiagnosticNotification,
  RuntimeDiagnosticStream,
  RuntimeOptions,
  RuntimeSdkModule,
} from './harness.ts'
export {
  DSH_PACKAGE,
  DSH_PROFILE,
  DSH_VERSION,
  LOGIN_PROFILE,
  MAX_MODEL_ID_LENGTH,
  PLUGIN_NAME,
  PLUGIN_SPEC,
  PLUGIN_VERSION,
  PROVIDER_ID,
  SDK_PACKAGE,
  SDK_VERSION,
  SUBSCRIPTION_CONFIG_FILENAME,
  WORKBENCH_APP_DIR,
  defaultDataRoot,
  findLocalNodeExecutable,
  isSupportedNode,
  isValidModelId,
  profileDirectory,
  readInstalledPlugin,
  readLocalNodeVersion,
  readSdkVersion,
  readSubscriptionConfig,
  resolveDshCli,
  resolveWorkbenchPaths,
  writeSubscriptionConfig,
} from './config.ts'
export type {
  InstalledPlugin,
  ResolvedDshCli,
  SubscriptionConfig,
  SubscriptionConfigRead,
  WorkbenchPathInput,
  WorkbenchPaths,
} from './config.ts'
export { buildRuntimeEnv, describeEnvPresence, filterPathValue } from './environment.ts'
export type { EnvPresenceSummary, RuntimeEnvOptions } from './environment.ts'
export { RuntimeError, classifyErrorMessage, classifyRunError, classifyStartError, makeFailure } from './errors.ts'
export type { RunErrorClassification, RuntimeStage, StartClassification } from './errors.ts'
export { RUNTIME_STREAM_MODE, extractTurnEndFailure, observeNotification } from './events.ts'
export type { NotificationObservation, RuntimeNotification } from './events.ts'
export {
  ASSISTANT_STREAM_PATCH_RELATIVE,
  ASSISTANT_STREAM_PROTOCOL_VERSION,
  ASSISTANT_STREAM_TOKEN_ENV,
  ASSISTANT_STREAM_URL_ENV,
  createAssistantStreamBridge,
  createAssistantStreamProjector,
  findAssistantStreamPatch,
  parseAssistantStreamEvent,
  readHelloToken,
  tokensMatch,
} from './assistant-stream.ts'
export type {
  AssistantStreamBridge,
  AssistantStreamBridgeCallbacks,
  AssistantStreamEndOutcome,
  AssistantStreamProjector,
  AssistantStreamProjectorOptions,
  AssistantStreamProtocolError,
  AssistantStreamWireEvent,
} from './assistant-stream.ts'
