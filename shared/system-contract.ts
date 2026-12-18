import { z } from 'zod'

export const SystemPluginSchema = z
  .object({
    id: z.string().min(1).max(120),
    name: z.string().min(1).max(120),
    kind: z.enum(['memory', 'subscription', 'team', 'stream', 'runtime', 'tool']),
    source: z.enum(['builtin', 'workbench-profile', 'third-party']),
    version: z.string().min(1).max(80).nullable(),
    installed: z.boolean().nullable(),
    enabled: z.boolean().nullable(),
    connected: z.boolean().nullable(),
    statusLabel: z.string().min(1).max(80),
    detail: z.string().max(500),
    readOnly: z.boolean(),
  })
  .strict()
export type SystemPlugin = z.infer<typeof SystemPluginSchema>

export const SystemOverviewSchema = z
  .object({
    product: z.literal('不加班 AI 工作台'),
    architecture: z.literal('local-workbench'),
    sdkVersion: z.string().nullable(),
    nodeVersion: z.string(),
    subscription: z
      .object({
        provider: z.enum(['openai-codex', 'doubao-cli']),
        configuredModel: z.string().nullable(),
        configState: z.enum(['ready', 'missing', 'invalid']),
        webPlugin: z.object({
          installed: z.boolean(),
          declared: z.boolean(),
          version: z.string().nullable(),
        }),
        sdkPlugin: z.object({
          installed: z.boolean(),
          declared: z.boolean(),
          version: z.string().nullable(),
        }),
        note: z.string().max(300),
      })
      .strict(),
    plugins: z.array(SystemPluginSchema),
    observedAt: z.string().datetime(),
  })
  .strict()
export type SystemOverview = z.infer<typeof SystemOverviewSchema>
