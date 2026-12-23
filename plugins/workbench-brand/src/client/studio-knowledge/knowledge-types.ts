export interface StudioKnowledgePluginInfo {
  id: string
  version: string
  name: string
  [key: string]: unknown
}

export interface StudioKnowledgeTopDir {
  name: string
  desc?: string
  children?: string[]
  status?: string
  [key: string]: unknown
}

export interface StudioKnowledgeMeta {
  plugin?: StudioKnowledgePluginInfo
  configured: boolean
  root: string | null
  rootSource?: string | null
  rootError?: string | null
  settingsEditable?: boolean
  initialized: boolean
  libraryId: string | null
  revision: number
  docsCount: number
  skillsCount: number
  projectsCount: number
  lastScanAt: string | null
  lastScanError?: string | null
  lastChangeAt: string | null
  watcher?: string
  missingRoot?: boolean
  readOnly?: boolean
  lockConflict?: unknown
  template?: StudioKnowledgeTopDir[]
  projectSubdirs?: string[]
  [key: string]: unknown
}

export interface StudioKnowledgeProject {
  id: string
  name: string
  category?: string
  rel: string
  owner?: string
  createdAt?: string
  goal?: string
  next?: string
  delivery?: unknown
  drafts?: unknown[]
  [key: string]: unknown
}

export interface StudioKnowledgeProjectsResponse {
  projects: StudioKnowledgeProject[]
  revision: number
  [key: string]: unknown
}

export interface StudioKnowledgeTreeNode {
  name: string
  rel: string
  type: 'dir' | 'file' | string
  children?: StudioKnowledgeTreeNode[]
  kind?: 'document' | 'file' | string
  editable?: boolean
  size?: number | null
  updatedAt?: string | null
  skill?: string | null
  [key: string]: unknown
}

export interface StudioKnowledgeTreeResponse {
  children: StudioKnowledgeTreeNode[]
  initialized: boolean
  [key: string]: unknown
}

export interface StudioKnowledgeSearchItem {
  rel: string
  title: string
  excerpt: string
  matchedIn: 'content' | 'name' | string
  updatedAt: string | null
  score: number
  [key: string]: unknown
}

export interface StudioKnowledgeSearchResponse {
  results: StudioKnowledgeSearchItem[]
  [key: string]: unknown
}

export interface StudioKnowledgeSearchOptions {
  limit?: number
  includeArchive?: boolean
}

export interface StudioKnowledgeDocumentRead {
  rel: string
  content?: string
  editable?: boolean
  hash?: string
  revision?: number
  size?: number
  mtimeMs?: number
  kind?: string
  binary?: boolean
  tooLarge?: boolean
  libraryId?: string | null
  [key: string]: unknown
}

export interface StudioKnowledgeWriteReceipt {
  rel: string
  hash: string
  revision: number
  size?: number
  mtimeMs?: number
  [key: string]: unknown
}

export interface StudioKnowledgeCreateDocumentInput {
  dir?: string
  name: string
  content?: string
}

export interface StudioKnowledgeSaveDocumentInput {
  rel: string
  content: string
  expectedHash: string
}

export interface StudioKnowledgeSaveArchiveInput {
  mode: 'create' | 'update'
  dir?: string
  name?: string
  rel?: string
  content: string
  expectedHash?: string
}

export interface StudioKnowledgeVerifiedDocument {
  rel: string
  hash: string
  revision: number
  libraryId: string
  content: string
}

export interface StudioKnowledgeMoveDocumentInput {
  rel: string
  toDir?: string
  newName?: string
  expectedHash: string
}

export interface StudioKnowledgeMoveReceipt {
  rel: string
  previousRel: string
  revision: number
  [key: string]: unknown
}

export interface StudioKnowledgeFolderCreateInput {
  /** Root-relative existing parent folder; empty/omitted means the library root. */
  parent?: string
  name: string
}

export interface StudioKnowledgeFolderCreateReceipt {
  rel: string
  name: string
  parent: string
  created: boolean
  revision: number
  [key: string]: unknown
}

export interface StudioKnowledgePersonaItem {
  rel: string
  title: string
  hash: string
  revision: number
  updatedAt?: string | null
  kind: 'persona' | 'persona-template'
  excerpt: string
  /** Present for templates so a new local draft can copy them without mutating the source. */
  content?: string
}

export interface StudioKnowledgeTemplateInitState {
  done: boolean
  version: number | null
  at: string | null
  dir: string
}

export interface StudioKnowledgePersonaCatalog {
  available: boolean
  initialized: boolean
  libraryId: string | null
  revision: number
  readOnly: boolean
  lockConflict: unknown
  templateDir: string
  templateVersion: number
  templateInit: StudioKnowledgeTemplateInitState
  roles: StudioKnowledgePersonaItem[]
  templates: StudioKnowledgePersonaItem[]
  reason: string | null
  [key: string]: unknown
}

export interface StudioKnowledgePersonaTemplateInitResult {
  ok: boolean
  alreadyInitialized: boolean
  created: string[]
  existing: string[]
  dir: string
  version: number
  libraryId: string | null
  revision: number
  [key: string]: unknown
}

export interface StudioKnowledgeClient {
  meta(): Promise<StudioKnowledgeMeta>
  projects(): Promise<StudioKnowledgeProjectsResponse>
  tree(): Promise<StudioKnowledgeTreeResponse>
  search(query: string, scope?: StudioKnowledgeSearchOptions): Promise<StudioKnowledgeSearchResponse>
  readDocument(rel: string): Promise<StudioKnowledgeDocumentRead>
  createDocument(input: StudioKnowledgeCreateDocumentInput): Promise<StudioKnowledgeWriteReceipt>
  saveDocument(input: StudioKnowledgeSaveDocumentInput): Promise<StudioKnowledgeWriteReceipt>
  saveArchiveDocument(input: StudioKnowledgeSaveArchiveInput): Promise<StudioKnowledgeVerifiedDocument>
  moveDocument(input: StudioKnowledgeMoveDocumentInput): Promise<StudioKnowledgeMoveReceipt>
  createFolder(input: StudioKnowledgeFolderCreateInput): Promise<StudioKnowledgeFolderCreateReceipt>
  personaCatalog(): Promise<StudioKnowledgePersonaCatalog>
  initPersonaTemplates(): Promise<StudioKnowledgePersonaTemplateInitResult>
}
