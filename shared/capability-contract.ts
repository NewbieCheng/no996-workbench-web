import { z } from 'zod'

export const CAPABILITY_CATALOG_ROUTE = '/local/v1/capabilities/catalog' as const

export const CapabilityCategorySchema = z.enum(['text', 'image', 'analysis', 'readonly'])
export type CapabilityCategory = z.infer<typeof CapabilityCategorySchema>

export const CapabilityAvailabilitySchema = z.enum(['ready', 'needs_setup', 'preview_only'])
export type CapabilityAvailability = z.infer<typeof CapabilityAvailabilitySchema>

export const CapabilityItemSchema = z
  .object({
    id: z.string().min(1).max(120),
    pageId: z.string().min(1).max(60),
    action: z.string().min(1).max(60),
    version: z.number().int().min(1),
    title: z.string().min(1).max(80),
    category: CapabilityCategorySchema,
    availability: CapabilityAvailabilitySchema,
    reason: z.string().min(1).max(240),
    slotKey: z.string().min(1).max(60),
  })
  .strict()
export type CapabilityItem = z.infer<typeof CapabilityItemSchema>

export const CapabilityCatalogSchema = z
  .object({
    generatedAt: z.string().datetime(),
    textReady: z.boolean(),
    imageReady: z.boolean(),
    teamObservedReady: z.boolean(),
    items: z.array(CapabilityItemSchema),
  })
  .strict()
export type CapabilityCatalog = z.infer<typeof CapabilityCatalogSchema>
