import { z } from 'zod'
import { UuidSchema } from './workbench-contract.ts'

export const ConversationSummarySchema = z
  .object({
    conversationId: UuidSchema,
    title: z.string().min(1).max(120),
    createdAt: z.string().datetime().nullable(),
    updatedAt: z.string().datetime().nullable(),
    archived: z.boolean(),
    metadataVersion: z.number().int().positive(),
    model: z.string().max(200).nullable(),
    projectId: z.string().max(200).nullable(),
    shareMode: z.enum(['off', 'project', 'session']),
    activeRunId: UuidSchema.nullable(),
  })
  .strict()
export type ConversationSummary = z.infer<typeof ConversationSummarySchema>

export const ConversationListRequestSchema = z
  .object({ includeArchived: z.boolean().optional() })
  .strict()
export type ConversationListRequest = z.infer<typeof ConversationListRequestSchema>

export const ConversationListResponseSchema = z
  .object({
    currentConversationId: UuidSchema.nullable(),
    items: z.array(ConversationSummarySchema),
  })
  .strict()
export type ConversationListResponse = z.infer<typeof ConversationListResponseSchema>

export const ConversationSelectRequestSchema = z
  .object({
    requestId: UuidSchema,
    expectedVersion: z.number().int().positive(),
  })
  .strict()
export type ConversationSelectRequest = z.infer<typeof ConversationSelectRequestSchema>

export const ConversationRenameRequestSchema = z
  .object({
    requestId: UuidSchema,
    expectedVersion: z.number().int().positive(),
    title: z.string().trim().min(1).max(120),
  })
  .strict()
export type ConversationRenameRequest = z.infer<typeof ConversationRenameRequestSchema>

export const ConversationArchiveRequestSchema = z
  .object({
    requestId: UuidSchema,
    expectedVersion: z.number().int().positive(),
    archived: z.boolean(),
  })
  .strict()
export type ConversationArchiveRequest = z.infer<typeof ConversationArchiveRequestSchema>

export const ConversationMutationResponseSchema = z
  .object({
    currentConversationId: UuidSchema.nullable(),
    item: ConversationSummarySchema,
  })
  .strict()
export type ConversationMutationResponse = z.infer<typeof ConversationMutationResponseSchema>

/** Read-only committed transcript lookup for explicit memory proposals. */
export const ConversationTranscriptRequestSchema = z
  .object({
    conversationId: UuidSchema,
    runId: UuidSchema,
    role: z.enum(['user', 'assistant']),
  })
  .strict()
export type ConversationTranscriptRequest = z.infer<typeof ConversationTranscriptRequestSchema>

export const ConversationTranscriptResponseSchema = z
  .object({
    conversationId: UuidSchema,
    runId: UuidSchema,
    role: z.enum(['user', 'assistant']),
    text: z.string(),
    available: z.boolean(),
  })
  .strict()
export type ConversationTranscriptResponse = z.infer<typeof ConversationTranscriptResponseSchema>
