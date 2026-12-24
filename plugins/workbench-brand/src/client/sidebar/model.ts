/**
 * Pure, read-only view models for the additive sidebar panels
 * (agents / tools / projects). Nothing here writes, executes, or fabricates
 * data: every field is a whitelisted projection of a real same-origin
 * response. Kept free of JSX so local Node tests can import it directly.
 */
import type { NativeMember, NativeTask, SessionSummaryLite } from '../stage3/api.ts'

export type PanelDataStatus = 'loading' | 'ready' | 'partial' | 'error'

export class SidebarDataError extends Error {
  readonly code: string
  readonly status: number
  constructor(message: string, code = 'REQUEST_FAILED', status = 0) {
    super(message)
    this.name = 'SidebarDataError'
    this.code = code
    this.status = status
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function textOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null
}

function finiteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function bool(value: unknown): boolean {
  return value === true
}

function triState(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null
}

/* ------------------------------ generic text ------------------------------ */

export function describeDataError(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim().length > 0) return error.message
  return fallback
}

export function isAbortError(error: unknown): boolean {
  if (error instanceof DOMException && error.name === 'AbortError') return true
  return error instanceof Error && error.name === 'AbortError'
}

export function formatTimestamp(value: unknown): string {
  let date: Date | null = null
  if (typeof value === 'number' && Number.isFinite(value)) date = new Date(value)
  else if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = new Date(value)
    if (!Number.isNaN(parsed.getTime())) date = parsed
  }
  if (date === null || Number.isNaN(date.getTime())) return ''
  const pad = (part: number) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function triStateLabel(value: boolean | null, yes: string, no: string): string {
  return value === true ? yes : value === false ? no : '未知'
}

/* -------------------------- capabilities (tools) -------------------------- */

export interface CapabilityItemView {
  id: string
  title: string
  category: string
  availability: string
  reason: string
  slotKey: string
}

export interface CapabilityCatalogView {
  generatedAt: string
  textReady: boolean
  imageReady: boolean
  teamObservedReady: boolean
  items: CapabilityItemView[]
}

const CATEGORY_LABELS: Readonly<Record<string, string>> = {
  text: '文本',
  image: '图片',
  analysis: '分析',
  readonly: '只读',
}

const AVAILABILITY_LABELS: Readonly<Record<string, string>> = {
  ready: '可用',
  needs_setup: '待配置',
  preview_only: '仅预览（未接线）',
}

export function categoryLabel(value: string): string {
  return CATEGORY_LABELS[value] ?? value ?? '未知分类'
}

export function availabilityLabel(value: string): string {
  return AVAILABILITY_LABELS[value] ?? value ?? '未知状态'
}

export function normalizeCapabilityCatalog(raw: unknown): CapabilityCatalogView {
  if (!isRecord(raw) || !Array.isArray(raw.items)) {
    throw new SidebarDataError('能力目录响应格式无法识别', 'BAD_RESPONSE')
  }
  if (typeof raw.textReady !== 'boolean' || typeof raw.imageReady !== 'boolean' || typeof raw.teamObservedReady !== 'boolean') {
    throw new SidebarDataError('能力目录缺少就绪状态字段', 'BAD_RESPONSE')
  }
  const items: CapabilityItemView[] = []
  for (const entry of raw.items) {
    if (!isRecord(entry)) continue
    const id = text(entry.id)
    const title = text(entry.title)
    if (!id || !title) continue
    items.push({
      id,
      title,
      category: text(entry.category, 'unknown'),
      availability: text(entry.availability, 'unknown'),
      reason: text(entry.reason),
      slotKey: text(entry.slotKey),
    })
  }
  return {
    generatedAt: text(raw.generatedAt),
    textReady: raw.textReady,
    imageReady: raw.imageReady,
    teamObservedReady: raw.teamObservedReady,
    items,
  }
}

export function capabilityCounts(catalog: CapabilityCatalogView): {
  total: number
  ready: number
  needsSetup: number
  previewOnly: number
  other: number
} {
  let ready = 0
  let needsSetup = 0
  let previewOnly = 0
  let other = 0
  for (const item of catalog.items) {
    if (item.availability === 'ready') ready += 1
    else if (item.availability === 'needs_setup') needsSetup += 1
    else if (item.availability === 'preview_only') previewOnly += 1
    else other += 1
  }
  return { total: catalog.items.length, ready, needsSetup, previewOnly, other }
}

/* ------------------------- system overview (tools) ------------------------- */

export interface SystemPluginView {
  id: string
  name: string
  kind: string
  version: string | null
  installed: boolean | null
  enabled: boolean | null
  connected: boolean | null
  statusLabel: string
  detail: string
  readOnly: boolean
}

export interface SystemOverviewView {
  product: string
  architecture: string
  dshVersion: string | null
  nodeVersion: string
  subscriptionNote: string
  plugins: SystemPluginView[]
  observedAt: string
}

export function normalizeSystemOverview(raw: unknown): SystemOverviewView {
  if (!isRecord(raw) || !Array.isArray(raw.plugins)) {
    throw new SidebarDataError('系统概览响应格式无法识别', 'BAD_RESPONSE')
  }
  const subscription = isRecord(raw.subscription) ? raw.subscription : {}
  const plugins: SystemPluginView[] = []
  for (const entry of raw.plugins) {
    if (!isRecord(entry)) continue
    const id = text(entry.id)
    const name = text(entry.name)
    if (!id || !name) continue
    plugins.push({
      id,
      name,
      kind: text(entry.kind, 'unknown'),
      version: textOrNull(entry.version),
      installed: triState(entry.installed),
      enabled: triState(entry.enabled),
      connected: triState(entry.connected),
      statusLabel: text(entry.statusLabel),
      detail: text(entry.detail),
      readOnly: bool(entry.readOnly),
    })
  }
  return {
    product: text(raw.product),
    architecture: text(raw.architecture),
    dshVersion: textOrNull(raw.dshVersion),
    nodeVersion: text(raw.nodeVersion),
    subscriptionNote: text(subscription.note),
    plugins,
    observedAt: text(raw.observedAt),
  }
}

/* ------------------------ knowledge projects (projects) -------------------- */

export interface KnowledgeDeliveryView {
  name: string
  rel: string
  exists: boolean
  updatedAt: string | null
}

export interface KnowledgeProjectView {
  id: string
  name: string
  category: string
  owner: string
  goal: string
  next: string
  delivery: KnowledgeDeliveryView | null
  draftCount: number
}

export interface KnowledgeProjectsView {
  projects: KnowledgeProjectView[]
  revision: number | null
}

export function normalizeKnowledgeProjects(raw: unknown): KnowledgeProjectsView {
  if (!isRecord(raw) || !Array.isArray(raw.projects)) {
    throw new SidebarDataError('项目资料响应格式无法识别', 'BAD_RESPONSE')
  }
  const projects: KnowledgeProjectView[] = []
  for (const entry of raw.projects) {
    if (!isRecord(entry)) continue
    const id = text(entry.id)
    if (!id) continue
    let delivery: KnowledgeDeliveryView | null = null
    if (isRecord(entry.delivery)) {
      const rel = text(entry.delivery.rel)
      const name = text(entry.delivery.name) || rel
      if (name) {
        delivery = {
          name,
          rel,
          exists: entry.delivery.exists === true,
          updatedAt: textOrNull(entry.delivery.updatedAt),
        }
      }
    }
    projects.push({
      id,
      name: text(entry.name) || id,
      category: text(entry.category),
      owner: text(entry.owner),
      goal: text(entry.goal),
      next: text(entry.next),
      delivery,
      draftCount: Array.isArray(entry.drafts) ? entry.drafts.length : 0,
    })
  }
  return { projects, revision: finiteNumber(raw.revision) }
}

export function knowledgeErrorHint(error: unknown): string {
  if (error instanceof SidebarDataError && error.status === 404) {
    return '知识库插件可能已在本空间停用，或项目资料路由尚未接线。本页不会用示例项目代替真实数据。'
  }
  return '知识库当前无法提供项目摘要。本页不会用示例项目代替真实数据。'
}

/* -------------------------- stage-3 templates / state ---------------------- */

export interface RoleBrief {
  id: string
  name: string
  presetId: string | null
  lead: boolean
  reviewer: boolean
}

export interface TemplateBrief {
  id: string
  name: string
  tagline: string
  description: string
  roles: RoleBrief[]
}

export interface TemplatesView {
  templates: TemplateBrief[]
  defaultTemplateId: string
}

export interface Stage3StateView {
  adoptedTemplateId: string | null
  updatedAt: string | null
  presetIds: string[]
  version: number | null
}

export function normalizeTemplates(raw: unknown): TemplatesView {
  if (!isRecord(raw) || !Array.isArray(raw.templates)) {
    throw new SidebarDataError('组织模板响应格式无法识别', 'BAD_RESPONSE')
  }
  const templates: TemplateBrief[] = []
  for (const entry of raw.templates) {
    if (!isRecord(entry)) continue
    const id = text(entry.id)
    if (!id) continue
    const roles: RoleBrief[] = []
    if (Array.isArray(entry.roles)) {
      for (const role of entry.roles) {
        if (!isRecord(role)) continue
        const roleId = text(role.id)
        if (!roleId) continue
        roles.push({
          id: roleId,
          name: text(role.name) || roleId,
          presetId: textOrNull(role.presetId),
          lead: bool(role.lead),
          reviewer: bool(role.reviewer),
        })
      }
    }
    templates.push({
      id,
      name: text(entry.name) || id,
      tagline: text(entry.tagline),
      description: text(entry.description),
      roles,
    })
  }
  return { templates, defaultTemplateId: text(raw.defaultTemplateId) }
}

export function normalizeStage3State(raw: unknown): Stage3StateView {
  if (!isRecord(raw)) {
    throw new SidebarDataError('组织采用状态响应格式无法识别', 'BAD_RESPONSE')
  }
  const presetIds = Array.isArray(raw.presetIds) ? raw.presetIds.filter((value): value is string => typeof value === 'string') : []
  return {
    adoptedTemplateId: textOrNull(raw.adoptedTemplateId),
    updatedAt: textOrNull(raw.updatedAt),
    presetIds,
    version: finiteNumber(raw.version),
  }
}

export function totalRoleCount(templates: readonly TemplateBrief[]): number {
  return templates.reduce((sum, template) => sum + template.roles.length, 0)
}

/** Exact presetId match only; never guesses a role from a member's display name. */
export function findPresetRole(
  templates: readonly TemplateBrief[],
  presetId: string | null | undefined,
): { templateName: string; roleName: string } | null {
  if (typeof presetId !== 'string' || presetId.length === 0) return null
  for (const template of templates) {
    const role = template.roles.find((candidate) => candidate.presetId === presetId)
    if (role) return { templateName: template.name, roleName: role.name }
  }
  return null
}

const TASK_STATUS_LABELS: Readonly<Record<string, string>> = {
  pending: '待办',
  in_progress: '进行中',
  completed: '已完成',
  ready: '就绪',
  blocked: '已阻塞',
  failed: '失败',
  cancelled: '已取消',
}

export function taskStatusLabel(status: string | null | undefined): string {
  if (typeof status !== 'string' || status.length === 0) return '状态未知'
  return TASK_STATUS_LABELS[status] ?? status
}

export function sessionOptionLabel(session: Pick<SessionSummaryLite, 'id' | 'title' | 'displayTitle' | 'running'>): string {
  const title = session.displayTitle || session.title || ''
  const shortId = session.id.length > 12 ? `${session.id.slice(0, 12)}…` : session.id
  const base = title ? `${title}（${shortId}）` : shortId
  return session.running ? `${base} · 运行中` : base
}

export function memberDisplayName(member: Pick<NativeMember, 'id' | 'name' | 'label'>): string {
  return member.label || member.name || member.id
}

export function taskDisplayTitle(task: Pick<NativeTask, 'id' | 'subject'>): string {
  return task.subject || `任务 ${task.id}`
}
