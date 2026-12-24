/**
 * Brand-side same-origin clients for the existing Knowledge Host
 * (`/api/workbench-knowledge`) and Memory/MyBrain Host (`/api/workbench-memory`).
 *
 * Public compatibility entry. Configuration, typed errors, transport,
 * contracts, validation/read-back verification and the two client factories
 * live under `./studio-knowledge/`. Every path is same-origin and must stay
 * under its owning API prefix; there are no stored credentials, browser
 * persistence, or implicit human-review decisions.
 */
export {
  STUDIO_KNOWLEDGE_API_PREFIX,
  STUDIO_MEMORY_API_PREFIX,
} from './studio-knowledge/config.ts'
export type {
  StudioApiRequest,
  StudioHttpClientOptions,
  StudioKnowledgeClientOptions,
  StudioMemoryClientOptions,
} from './studio-knowledge/config.ts'
export {
  StudioKnowledgeError,
  StudioMemoryError,
} from './studio-knowledge/errors.ts'
export type {
  StudioKnowledgeClient,
  StudioKnowledgeCreateDocumentInput,
  StudioKnowledgeDocumentRead,
  StudioKnowledgeMeta,
  StudioKnowledgeMoveDocumentInput,
  StudioKnowledgeMoveReceipt,
  StudioKnowledgePluginInfo,
  StudioKnowledgeProject,
  StudioKnowledgeProjectsResponse,
  StudioKnowledgeSaveArchiveInput,
  StudioKnowledgeSaveDocumentInput,
  StudioKnowledgeSearchItem,
  StudioKnowledgeSearchOptions,
  StudioKnowledgeSearchResponse,
  StudioKnowledgeTopDir,
  StudioKnowledgeTreeNode,
  StudioKnowledgeTreeResponse,
  StudioKnowledgeVerifiedDocument,
  StudioKnowledgeWriteReceipt,
} from './studio-knowledge/knowledge-types.ts'
export { createStudioKnowledgeClient } from './studio-knowledge/knowledge-client.ts'
export type {
  MemoryAutoOverview,
  StudioAutoOverviewOptions,
  StudioMemoryClient,
  StudioPersonaProposalInput,
} from './studio-knowledge/memory-types.ts'
export {
  buildPersonaProposalInput,
  createStudioMemoryClient,
} from './studio-knowledge/memory-client.ts'
