export class StudioKnowledgeRefsError extends Error {
  code: string
  rel?: string

  constructor(message: string, code: string, rel?: string) {
    super(message)
    this.name = 'StudioKnowledgeRefsError'
    this.code = code
    if (rel !== undefined) this.rel = rel
  }
}
