/**
 * Pure permission / planning / progress helpers for the knowledge onboarding
 * flow. No React, DOM or Host imports so the model can be checked offline.
 */
import type { Tone } from '../../../../../shared/workbench-ui/client/ui'

/* --------------------------------- types -------------------------------- */

export type Stage = 'welcome' | 'inspect' | 'confirm' | 'progress' | 'done'
export type InspectPhase = 'choose' | 'scanning' | 'restricted'
export type Intent = 'init' | 'connect' | 'change'
export type InitMode = 'standard' | 'index'
export type CopyFeedback = { key: string; ok: boolean } | null
export type RunParams = { dataRoot: string; mode: InitMode; readOnly: boolean; includeExamples?: boolean }
export type ProgressFail = { message: string; action?: string } | null

/**
 * Demo examples may only be seeded into a brand-new standard library the
 * user chose to initialise. Connecting an existing folder, read-only use
 * and index-only mode never show the toggle and never send the flag.
 */
export function examplesEligible(intent: string, mode: InitMode, readOnly: boolean): boolean {
  return intent === 'init' && mode === 'standard' && !readOnly
}

export type PermissionLabel = { label: string; tone: Tone; summary: string }

/* ------------------------------ permissions ------------------------------ */

export const PERMISSION_LABEL: Record<string, string> = {
  readwrite: '可读写',
  readonly: '只读',
  locked: '已锁定',
  denied: '无权限',
  missing: '目录尚未创建',
}

export function permissionLabel(permission: string): string {
  return PERMISSION_LABEL[permission] || (permission ? permission : '未知')
}

export function permissionTone(permission: string): Tone {
  if (permission === 'readwrite') return 'ok'
  if (permission === 'readonly' || permission === 'locked') return 'warn'
  if (permission === 'denied') return 'danger'
  return 'neutral'
}

export function isRestrictedPermission(permission: string): boolean {
  return permission === 'readonly' || permission === 'locked' || permission === 'denied'
}

/* -------------------------------- paths ---------------------------------- */

export function rootOf(meta: any): string {
  if (!meta || typeof meta !== 'object') return ''
  for (const key of ['root', 'dataRoot', 'libraryRoot']) {
    const value = meta[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  if (meta.library && typeof meta.library.root === 'string' && meta.library.root.trim()) return meta.library.root.trim()
  return ''
}

export function baseName(path: string): string {
  const cleaned = String(path || '').trim().replace(/[\\/]+$/, '')
  if (!cleaned) return ''
  if (/^[A-Za-z]:$/.test(cleaned)) return cleaned
  const parts = cleaned.split(/[\\/]/)
  return parts[parts.length - 1] || cleaned
}

export function isRootLocked(meta: any): boolean {
  if (!meta || typeof meta !== 'object') return false
  if (meta.rootLocked === true) return true
  if (meta.settingsEditable === false) return true
  const source = meta.rootSource == null ? '' : String(meta.rootSource)
  return source === 'config' || source.startsWith('env')
}

export function fallbackMetaPermission(meta: any): PermissionLabel {
  const summary = typeof meta?.permissionSummary === 'string' ? meta.permissionSummary : ''
  if (typeof meta?.permission === 'string' && PERMISSION_LABEL[meta.permission]) {
    return { label: permissionLabel(meta.permission), tone: permissionTone(meta.permission), summary }
  }
  if (meta?.lockConflict === true) return { label: '已锁定', tone: 'warn', summary }
  if (meta?.readOnly === true || meta?.mode === 'readonly') return { label: '只读', tone: 'warn', summary }
  if (meta?.readOnly === false || meta?.mode === 'readwrite') return { label: '可读写', tone: 'ok', summary }
  if (typeof meta?.permissionSummary === 'string' && meta.permissionSummary.trim()) {
    return { label: '权限受限', tone: 'warn', summary }
  }
  return { label: '状态未知', tone: 'neutral', summary }
}

export function welcomePermissionOf(rootPath: string, meta: any): PermissionLabel {
  return rootPath
    ? fallbackMetaPermission(meta)
    : { label: '未选择位置', tone: 'neutral', summary: '' }
}

/* ------------------------------ init planning ---------------------------- */

export function defaultModeFor(info: any, readOnly: boolean): InitMode {
  if (readOnly) return 'index'
  const recommended = String(info?.recommendedMode ?? '')
  if (recommended === 'index' || recommended === 'readonly') return 'index'
  if (recommended === 'standard' || recommended === 'attach' || recommended === 'copy') return 'standard'
  return info?.plan?.mode === 'index' ? 'index' : 'standard'
}

export function modeLabel(mode: string): string {
  return mode === 'index' ? '保留原有结构' : '标准知识库'
}

/* -------------------------------- display -------------------------------- */

export function numText(value: unknown): string {
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : '—'
}

export function logTime(at: unknown): string {
  if (typeof at !== 'string' || !at) return ''
  const date = new Date(at)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

export function humanAction(action: unknown): string | undefined {
  if (typeof action !== 'string') return undefined
  const text = action.trim()
  if (!text) return undefined
  return /[\u4e00-\u9fff]/.test(text) || /\s/.test(text) ? text : undefined
}

export function restrictedBanner(permission: string): string {
  if (permission === 'readonly') {
    return '该目录为只读，不能写入原位置。可以「只读使用」（索引与配置保存在工作台数据目录，不写入原目录），或「复制并导入」到新位置后再初始化。'
  }
  if (permission === 'locked') {
    return '该目录正被另一个工作台实例占用（已锁定），暂时不能写入原位置。可以「复制并导入」到新位置后再初始化，或重新选择目录。'
  }
  if (permission === 'denied') {
    return '当前身份无权写入该目录，不能写入原位置。请重新选择目录，或将可读取的内容「复制并导入」到有权限的新位置。'
  }
  return '该目录暂时无法写入原位置。可以「复制并导入」到新位置后再初始化，或重新选择目录。'
}

export function inspectionReadOnly(info: any): boolean {
  return String(info?.permission ?? '') === 'readonly'
}

/* ------------------------------ progress stages -------------------------- */

export const STAGE_KEYS = ['permission', 'config', 'index', 'verify'] as const
export type StageKey = typeof STAGE_KEYS[number]

export const STAGE_LABEL: Record<string, string> = {
  permission: '检查权限',
  config: '准备配置',
  index: '建立索引',
  verify: '校验结果',
  done: '完成',
  error: '出错',
}

export const STAGE_STEPS: { key: StageKey; label: string }[] = [
  { key: 'permission', label: '检查权限' },
  { key: 'config', label: '准备配置' },
  { key: 'index', label: '建立索引' },
  { key: 'verify', label: '校验结果' },
]

export function isStageKey(value: unknown): value is StageKey {
  return typeof value === 'string' && (STAGE_KEYS as readonly string[]).includes(value)
}

export type OnboardingViewStage = 'welcome' | 'choose' | 'scanning' | 'confirm' | 'progress' | 'done' | 'error'

export function deriveOnboardingViewStage(stage: Stage, inspectPhase: InspectPhase, progressFail: ProgressFail): OnboardingViewStage {
  if (stage === 'welcome') return 'welcome'
  if (stage === 'inspect') return inspectPhase === 'scanning' ? 'scanning' : 'choose'
  if (stage === 'confirm') return 'confirm'
  if (stage === 'progress') return progressFail ? 'error' : 'progress'
  return 'done'
}

export function deriveProgressFail(stage: Stage, job: any, pollError: string | null, runError: string | null): ProgressFail {
  if (stage !== 'progress') return null
  if (job?.state === 'error') {
    return {
      message: typeof job?.error?.message === 'string' && job.error.message
        ? job.error.message
        : '任务执行失败，请重试。',
      action: humanAction(job?.error?.action),
    }
  }
  if (pollError) return { message: pollError }
  if (runError) return { message: runError }
  return null
}
