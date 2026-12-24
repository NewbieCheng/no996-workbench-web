import { z } from 'zod'
import {
  BRAIN_STATE_VERSION,
  BrainActivitySchema,
  BrainDeleteConfirmResultSchema,
  BrainDocumentIdSchema,
  BrainDocumentSchema,
  BrainEntitySchema,
  BrainHashSchema,
  BrainProposalSchema,
  BrainSettingsSchema,
  BrainTemplateSchema,
  BrainTimestampSchema,
} from '../../shared/brain-contract.ts'
import type { BrainSettings } from '../../shared/brain-contract.ts'

export const DeleteTicketRecordSchema = z
  .object({
    ticketHash: BrainHashSchema,
    documentId: BrainDocumentIdSchema,
    revision: z.number().int().positive(),
    hash: BrainHashSchema,
    expiresAt: BrainTimestampSchema,
    consumedAt: BrainTimestampSchema.nullable(),
  })
  .strict()
export type DeleteTicketRecord = z.infer<typeof DeleteTicketRecordSchema>

export const ConsumedTicketRecordSchema = z
  .object({
    documentId: BrainDocumentIdSchema,
    consumedAt: BrainTimestampSchema,
    receipt: BrainDeleteConfirmResultSchema,
  })
  .strict()

export const IdempotencyRecordSchema = z
  .object({
    operation: z.string().min(1).max(60),
    requestHash: BrainHashSchema,
    result: z.unknown(),
    at: BrainTimestampSchema,
  })
  .strict()
export type IdempotencyRecord = z.infer<typeof IdempotencyRecordSchema>

export const TombstoneRecordSchema = z
  .object({
    id: BrainDocumentIdSchema,
    deletedAt: BrainTimestampSchema,
    lastRevision: z.number().int().positive(),
    lastHash: BrainHashSchema,
  })
  .strict()
export type TombstoneRecord = z.infer<typeof TombstoneRecordSchema>

export const TombstoneFileSchema = z
  .object({
    version: z.literal(1),
    id: BrainDocumentIdSchema,
    deletedAt: BrainTimestampSchema,
    lastRevision: z.number().int().positive(),
    lastHash: BrainHashSchema,
  })
  .strict()

export const PersistedBrainStateSchema = z
  .object({
    version: z.literal(BRAIN_STATE_VERSION),
    vaultId: z.string().regex(/^vault_[A-Za-z0-9-]{8,64}$/),
    ownerPrincipalId: z.string().min(1).max(128),
    createdAt: BrainTimestampSchema,
    updatedAt: BrainTimestampSchema,
    snapshotRevision: z.number().int().nonnegative(),
    documents: z.record(z.string(), BrainDocumentSchema),
    revisions: z.record(z.string(), z.array(BrainDocumentSchema).min(1)),
    customTemplates: z.array(BrainTemplateSchema),
    entities: z.record(z.string(), BrainEntitySchema),
    proposals: z.record(z.string(), BrainProposalSchema),
    activities: z.array(BrainActivitySchema),
    activitySeq: z.number().int().nonnegative(),
    settings: BrainSettingsSchema,
    deleteTickets: z.array(DeleteTicketRecordSchema),
    consumedTickets: z.record(z.string(), ConsumedTicketRecordSchema),
    tombstones: z.record(z.string(), TombstoneRecordSchema),
    idempotency: z.record(z.string(), IdempotencyRecordSchema),
  })
  .strict()
export type PersistedBrainState = z.infer<typeof PersistedBrainStateSchema>

export function defaultSettings(now: string): BrainSettings {
  return {
    autoSuggest: false,
    autoCapture: false,
    idleReview: false,
    defaultProjectId: null,
    defaultPrivacy: 'internal',
    maxRecallItems: 5,
    revision: 0,
    updatedAt: now,
  }
}

export function createInitialState(params: {
  vaultId: string
  ownerPrincipalId: string
  now: string
}): PersistedBrainState {
  return {
    version: BRAIN_STATE_VERSION,
    vaultId: params.vaultId,
    ownerPrincipalId: params.ownerPrincipalId,
    createdAt: params.now,
    updatedAt: params.now,
    snapshotRevision: 0,
    documents: {},
    revisions: {},
    customTemplates: [],
    entities: {},
    proposals: {},
    activities: [],
    activitySeq: 0,
    settings: defaultSettings(params.now),
    deleteTickets: [],
    consumedTickets: {},
    tombstones: {},
    idempotency: {},
  }
}
