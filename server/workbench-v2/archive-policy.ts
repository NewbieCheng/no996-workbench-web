import type { WorkbenchCatalog } from './catalog.ts'
import {
  ARCHIVE_DEFAULT_CADENCE,
  ARCHIVE_DEFAULT_LOCAL_TIME,
  ARCHIVE_DEFAULT_RETENTION_DAYS,
  ARCHIVE_POLICY_SCOPE,
  ArchiveError,
  type ArchiveCapabilities,
  type ArchivePolicy,
  type ArchivePolicyResult,
  type EnableArchivePolicyInput,
  type PolicyRow,
} from './archive-model.ts'
import { assertArchiveTimeZone, assertRetentionDays, parseLocalTime } from './archive-time.ts'
import { assertSpace, ensureArchiveSchema, tableExists } from './archive-store.ts'

// Policy: default closed; enabling needs an explicit matching confirmation.

const consumedConfirmations = new WeakSet<object>()

function defaultPolicy(spaceId: string): ArchivePolicy {
  return {
    spaceId,
    enabled: false,
    timeZone: null,
    localTime: ARCHIVE_DEFAULT_LOCAL_TIME,
    cadence: ARCHIVE_DEFAULT_CADENCE,
    retentionDays: ARCHIVE_DEFAULT_RETENTION_DAYS,
    scope: ARCHIVE_POLICY_SCOPE,
    confirmedBy: null,
    confirmedAt: null,
    policyVersion: 0,
    updatedAt: null,
  }
}

function mapPolicy(row: PolicyRow): ArchivePolicy {
  return {
    spaceId: row.space_id,
    enabled: row.enabled === 1,
    timeZone: row.time_zone,
    localTime: row.local_time,
    cadence: row.cadence,
    retentionDays: row.retention_days,
    scope: row.scope,
    confirmedBy: row.confirmed_by,
    confirmedAt: row.confirmed_at,
    policyVersion: row.policy_version,
    updatedAt: row.updated_at,
  }
}

/** Read policy without creating tables or rows. Default is always disabled. */
export function readArchivePolicy(catalog: WorkbenchCatalog, spaceId: string = catalog.spaceId): ArchivePolicy {
  assertSpace(catalog, spaceId)
  if (!tableExists(catalog, 'archive_policy')) return defaultPolicy(spaceId)
  const row = catalog.get<PolicyRow>('SELECT * FROM archive_policy WHERE space_id = ?', spaceId)
  return row ? mapPolicy(row) : defaultPolicy(spaceId)
}

export function enableArchivePolicy(catalog: WorkbenchCatalog, input: EnableArchivePolicyInput): ArchivePolicyResult {
  try {
    assertSpace(catalog, input?.spaceId ?? catalog.spaceId)
    const timeZone = input.timeZone
    assertArchiveTimeZone(timeZone)
    const localTime = input.localTime ?? ARCHIVE_DEFAULT_LOCAL_TIME
    parseLocalTime(localTime)
    const cadence = input.cadence ?? ARCHIVE_DEFAULT_CADENCE
    if (cadence !== 'daily') throw new ArchiveError('ARCHIVE_CADENCE_UNSUPPORTED', '只支持每日一次检查')
    const retentionDays = input.retentionDays ?? ARCHIVE_DEFAULT_RETENTION_DAYS
    assertRetentionDays(retentionDays)
    if (input.scope !== ARCHIVE_POLICY_SCOPE) {
      throw new ArchiveError('ARCHIVE_SCOPE_UNSUPPORTED', '只允许仅归档范围，不提供永久删除')
    }
    if (input.capabilities !== undefined) {
      const required: Array<keyof ArchiveCapabilities> = ['nativeArchive', 'nativeRestore', 'nativeReadback', 'officialTrigger', 'permissions']
      if (required.some((key) => input.capabilities?.[key] !== true)) {
        throw new ArchiveError('ARCHIVE_CAPABILITY_MISSING', '官方归档、恢复、回读、定时触发或权限能力未全部核实，只能手动预览')
      }
    }
    const confirmation = input.confirmation
    if (confirmation === undefined || confirmation === null || confirmation.confirmed !== true) {
      throw new ArchiveError('ARCHIVE_POLICY_CONFIRMATION_REQUIRED', '开启归档策略需要用户明确确认')
    }
    const confirmedBy = typeof confirmation.confirmedBy === 'string' ? confirmation.confirmedBy.trim() : ''
    if (confirmedBy === '' || confirmedBy.length > 120) {
      throw new ArchiveError('ARCHIVE_POLICY_CONFIRMATION_REQUIRED', '开启归档策略需要确认人')
    }
    const currentPolicy = readArchivePolicy(catalog)
    if (consumedConfirmations.has(confirmation)
      || (confirmation.policyVersion !== undefined && confirmation.policyVersion !== currentPolicy.policyVersion)) {
      throw new ArchiveError('ARCHIVE_POLICY_CONFIRMATION_MISMATCH', '该确认已使用或对应的策略版本已变化，请重新确认')
    }
    const matches = confirmation.spaceId === catalog.spaceId
      && confirmation.timeZone === timeZone
      && confirmation.localTime === localTime
      && confirmation.cadence === cadence
      && confirmation.retentionDays === retentionDays
      && confirmation.scope === ARCHIVE_POLICY_SCOPE
    if (!matches) {
      throw new ArchiveError('ARCHIVE_POLICY_CONFIRMATION_MISMATCH', '确认内容与拟启用的空间、时区、周期、天数或仅归档范围不一致')
    }
    ensureArchiveSchema(catalog)
    const policy = catalog.transaction(() => {
      const now = catalog.nowIso()
      const existing = catalog.get<PolicyRow>('SELECT * FROM archive_policy WHERE space_id = ?', catalog.spaceId)
      const version = (existing?.policy_version ?? 0) + 1
      catalog.run(
        `INSERT INTO archive_policy(space_id, enabled, time_zone, local_time, cadence, retention_days, scope,
           confirmed_by, confirmed_at, policy_version, updated_at)
         VALUES (?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(space_id) DO UPDATE SET
           enabled = 1, time_zone = excluded.time_zone, local_time = excluded.local_time,
           cadence = excluded.cadence, retention_days = excluded.retention_days, scope = excluded.scope,
           confirmed_by = excluded.confirmed_by, confirmed_at = excluded.confirmed_at,
           policy_version = excluded.policy_version, updated_at = excluded.updated_at`,
        catalog.spaceId, timeZone, localTime, cadence, retentionDays, ARCHIVE_POLICY_SCOPE,
        confirmedBy, now, version, now,
      )
      return readArchivePolicy(catalog)
    })
    consumedConfirmations.add(confirmation)
    return { ok: true, policy }
  } catch (error) {
    if (error instanceof ArchiveError) return { ok: false, code: error.code, message: error.message }
    throw error
  }
}

export function disableArchivePolicy(
  catalog: WorkbenchCatalog,
  input: { readonly spaceId?: string } = {},
): ArchivePolicyResult {
  try {
    assertSpace(catalog, input.spaceId ?? catalog.spaceId)
    if (!tableExists(catalog, 'archive_policy')) return { ok: true, policy: defaultPolicy(catalog.spaceId) }
    const policy = catalog.transaction(() => {
      const row = catalog.get<PolicyRow>('SELECT * FROM archive_policy WHERE space_id = ?', catalog.spaceId)
      if (!row) return defaultPolicy(catalog.spaceId)
      if (row.enabled === 0) return mapPolicy(row)
      const now = catalog.nowIso()
      catalog.run(
        'UPDATE archive_policy SET enabled = 0, policy_version = policy_version + 1, updated_at = ? WHERE space_id = ?',
        now, catalog.spaceId,
      )
      return readArchivePolicy(catalog)
    })
    return { ok: true, policy }
  } catch (error) {
    if (error instanceof ArchiveError) return { ok: false, code: error.code, message: error.message }
    throw error
  }
}
