/**
 * Pure UI-mode view helpers for the knowledge panel.
 *
 * The mode is a local interface preference only: it changes which labels and
 * technical sections are rendered, never what data is readable or writable.
 * No React, no DOM and no Host dependency so the contract can be unit-tested.
 */
import type { UiMode } from '../../../../shared/workbench-ui/client/ui-mode'

export type KnowledgeTabId = 'home' | 'library' | 'projects' | 'skills' | 'recent'

/**
 * Ordinary first entry (no explicit intent / document / project): the user
 * edition opens on the project hall, the developer edition on the overview.
 * Explicit navigation always wins over this default.
 */
export function knowledgeDefaultTab(mode: UiMode): KnowledgeTabId {
  return mode === 'developer' ? 'home' : 'projects'
}

/** Both modes keep the same five knowledge tabs; only some labels changed. */
export const KNOWLEDGE_TAB_DEFS: readonly { id: KnowledgeTabId; label: string }[] = [
  { id: 'home', label: '总控台' },
  { id: 'library', label: '资料库' },
  { id: 'projects', label: '业务项目' },
  { id: 'skills', label: '技能库' },
  { id: 'recent', label: '最近更新' },
]

export type KnowledgeHeaderStatus = {
  label: string
  tone: 'ok' | 'warn'
  watcher: string
}

/**
 * Header status label per mode. User mode keeps only a plain sync state; the
 * developer mode keeps the detailed watcher wording from previous versions.
 */
export function knowledgeHeaderStatus(meta: any, mode: UiMode): KnowledgeHeaderStatus {
  const watcher = typeof meta?.watcher === 'string' && meta.watcher ? meta.watcher : 'off'
  const missing = Boolean(meta?.missingRoot)
  const active = !missing && watcher !== 'off'
  const readOnly = Boolean(meta?.readOnly || meta?.lockConflict)
  const tone: 'ok' | 'warn' = active ? 'ok' : 'warn'
  if (mode === 'developer') {
    const label = readOnly
      ? '只读'
      : missing
        ? '根目录离线'
        : watcher === 'fs.watch'
          ? '自动同步 · 文件监听'
          : watcher === 'poll'
            ? '自动同步 · 轮询'
            : '自动同步已停止'
    return { label, tone, watcher }
  }
  const label = readOnly ? '只读' : missing ? '暂时离线' : active ? '已同步' : '同步已暂停'
  return { label, tone, watcher }
}

/**
 * Home-tab visibility: user mode hides the technical explanation/boards
 * sections and compacts project cards; developer mode shows everything.
 */
export function knowledgeHomeView(mode: UiMode): {
  showGuideNote: boolean
  showBoards: boolean
  compactProjects: boolean
} {
  const developer = mode === 'developer'
  return {
    showGuideNote: developer,
    showBoards: developer,
    compactProjects: !developer,
  }
}

export function knowledgeConnectionState(meta: any): {
  label: string
  tone: 'ok' | 'warn'
  rootText: string
} {
  const rootText = typeof meta?.root === 'string' && meta.root.trim() ? meta.root : '未连接'
  const connected = Boolean(meta?.configured) && rootText !== '未连接'
  if (!connected) return { label: '未连接', tone: 'warn', rootText }
  if (meta?.missingRoot) return { label: '暂时离线', tone: 'warn', rootText }
  return { label: '已连接', tone: 'ok', rootText }
}

export function knowledgePermissionState(meta: any): {
  key: 'readwrite' | 'readonly' | 'locked' | 'offline' | 'unknown'
  label: string
} {
  if (!meta) return { key: 'unknown', label: '状态未知' }
  if (meta.missingRoot) return { key: 'offline', label: '离线（目录不可用）' }
  if (meta.lockConflict) {
    const pid = meta.lockConflict && typeof meta.lockConflict === 'object' && meta.lockConflict.pid
      ? `（PID ${meta.lockConflict.pid}）`
      : ''
    return { key: 'locked', label: `只读 · 被其他实例锁定${pid}` }
  }
  if (meta.readOnly) return { key: 'readonly', label: '只读（不修改原目录）' }
  return { key: 'readwrite', label: '可读写' }
}

export function knowledgeRootSourceLabel(source: unknown): string {
  if (typeof source !== 'string' || !source) return '未记录'
  if (source === 'settings') return '面板设置（settings）'
  if (source === 'config') return '工作台配置（config）'
  if (source === 'workbench') return '工作台默认（workbench）'
  if (source === 'env' || source.startsWith('env:')) {
    return source === 'env' ? '环境变量（env）' : `环境变量（${source}）`
  }
  return source
}
