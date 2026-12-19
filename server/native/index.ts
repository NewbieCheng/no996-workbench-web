/**
 * P1.1 官方原生底座公共出口。
 */
export {
  OFFICIAL_HOST_DEFAULTS,
  OfficialHostError,
  REDACTED,
  Redactor,
  buildChildEnvironment,
  redactSecrets,
  resolveDedicatedDirectories,
  startOfficialHost,
} from './official-host.ts'
export type {
  DedicatedDirectoryInput,
  DedicatedDirectoryResult,
  OfficialHost,
  OfficialHostErrorCode,
  OfficialHostErrorDetails,
  OfficialHostExitInfo,
  OfficialHostLogStream,
  OfficialHostStartOptions,
  OfficialHostStopOptions,
  OfficialHostStopResult,
  OfficialHostSummary,
  PreparedEnvironment,
  RedactedLogLine,
} from './official-host.ts'
