import { CatalogError, openCatalog, type WorkbenchCatalog } from './catalog.ts'
import { ORIGINAL_OWNERS, businessPaths } from './paths.ts'
import { createProjectService, type ProjectService } from './projects.ts'

export class WorkbenchV2Error extends Error {
  readonly code: string
  readonly status: number
  readonly action: string
  constructor(code: string, message: string, status = 400, action = 'review') {
    super(message)
    this.name = 'WorkbenchV2Error'
    this.code = code
    this.status = status
    this.action = action
  }
}

export interface WorkbenchV2Options {
  readonly businessRoot: string
  readonly spaceId: string
  readonly now?: () => Date
  readonly idFactory?: () => string
}

export interface V2Status {
  readonly format: 'no996-workbench-v2'
  readonly layout: 'v2'
  readonly spaceId: string
  readonly catalog: { readonly format: string; readonly schemaVersion: number; readonly spaceId: string }
  readonly categories: readonly string[]
  readonly owners: typeof ORIGINAL_OWNERS
}

export class WorkbenchV2Service {
  readonly catalog: WorkbenchCatalog
  readonly projects: ProjectService
  readonly spaceId: string
  readonly now: () => Date
  readonly idFactory: () => string
  private closed = false

  constructor(options: WorkbenchV2Options) {
    this.spaceId = options.spaceId
    this.now = options.now ?? (() => new Date())
    this.idFactory = options.idFactory ?? (() => globalThis.crypto.randomUUID())
    try {
      this.catalog = openCatalog({
        businessRoot: options.businessRoot,
        spaceId: options.spaceId,
        now: this.now,
      })
      this.projects = createProjectService({
        catalog: this.catalog,
        spaceId: this.spaceId,
        now: this.now,
        idFactory: this.idFactory,
      })
    } catch (error) {
      if (error instanceof CatalogError) {
        throw new WorkbenchV2Error(error.code, error.message, 503, 'repair')
      }
      throw error
    }
  }

  status(): V2Status {
    const meta = this.catalog.meta()
    const paths = businessPaths(this.catalog.paths.root)
    return {
      format: 'no996-workbench-v2',
      layout: 'v2',
      spaceId: this.spaceId,
      catalog: { format: meta.format, schemaVersion: meta.schemaVersion, spaceId: meta.spaceId },
      categories: Object.keys(paths).filter((key) => !['root', 'catalogFile', 'spaceMarkerFile'].includes(key)).sort(),
      owners: ORIGINAL_OWNERS,
    }
  }

  close(): void {
    if (this.closed) return
    this.closed = true
    this.catalog.close()
  }
}

export function createWorkbenchV2Service(options: WorkbenchV2Options): WorkbenchV2Service {
  return new WorkbenchV2Service(options)
}
