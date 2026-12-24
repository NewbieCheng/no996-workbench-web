/**
 * Same-origin API configuration shared by the brand-side Knowledge and Memory
 * clients. Every base path must stay under its owning Host prefix.
 */
export const STUDIO_KNOWLEDGE_API_PREFIX = '/api/workbench-knowledge'
export const STUDIO_MEMORY_API_PREFIX = '/api/workbench-memory'

export type StudioApiRequest = (method: string, path: string, body?: unknown) => Promise<unknown>

export interface StudioHttpClientOptions {
  /** Injected transport used by tests or callers that need custom scheduling. */
  request?: StudioApiRequest
  /** Same-origin base path; defaults to the owning Host prefix. */
  basePath?: string
  /** Optional timeout for the default fetch transport (milliseconds). */
  timeoutMs?: number
  /** Optional cancellation signal for the default fetch transport. */
  signal?: AbortSignal
}

export type StudioKnowledgeClientOptions = StudioHttpClientOptions
export type StudioMemoryClientOptions = StudioHttpClientOptions
