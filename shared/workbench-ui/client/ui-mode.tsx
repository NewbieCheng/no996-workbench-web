/**
 * Per-plugin interface mode: 用户模式（默认）只保留日常入口；开发者模式展开
 * 条目管理、数据根、运行状态与审计信息。模式只是本机 UI 偏好，不参与鉴权，
 * 也不会修改或上传记忆、知识库内容。
 */
import { useState } from 'react'
import { Chip, Segmented } from './ui.tsx'

export type UiMode = 'user' | 'developer'

export const DEFAULT_UI_MODE: UiMode = 'user'

export const UI_MODE_OPTIONS = [
  { value: 'user', label: '用户模式' },
  { value: 'developer', label: '开发者模式' },
] as const

const MODE_DESCRIPTIONS: Record<UiMode, string> = {
  user: '只显示日常使用需要的入口。用分类查看、确认记忆，或用标签页浏览知识和项目；设置收在右上角齿轮里。',
  developer: '展开完整条目管理、数据根、引擎与同步状态、绑定、原始审计等高级信息，便于排查和深度配置。',
}

export function parseUiMode(value: unknown): UiMode {
  return value === 'developer' ? 'developer' : 'user'
}

export function uiModeStorageKey(plugin: string): string {
  return `no996.workbench.ui-mode.${plugin}.v1`
}

function browserStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null
    return window.localStorage
  } catch {
    return null
  }
}

export function readUiMode(key: string, store: Pick<Storage, 'getItem'> | null = browserStorage()): UiMode {
  try {
    return parseUiMode(store?.getItem(key))
  } catch {
    return DEFAULT_UI_MODE
  }
}

export function writeUiMode(key: string, mode: UiMode, store: Pick<Storage, 'setItem'> | null = browserStorage()): void {
  try {
    store?.setItem(key, parseUiMode(mode))
  } catch {
    // 存储不可用时保持当前会话内的模式，不影响业务数据。
  }
}

export function useUiMode(key: string): readonly [UiMode, (next: UiMode) => void] {
  const [mode, setMode] = useState<UiMode>(() => readUiMode(key))
  const update = (next: UiMode) => {
    const normalized = parseUiMode(next)
    setMode(normalized)
    writeUiMode(key, normalized)
  }
  return [mode, update] as const
}

export function UiModeSwitch({
  mode,
  onChange,
  pluginLabel,
  idPrefix = 'wb',
}: {
  mode: UiMode
  onChange: (mode: UiMode) => void
  pluginLabel: string
  idPrefix?: string
}) {
  const titleId = `${idPrefix}-ui-mode-title`
  return (
    <section className="wb-mode-card" data-wb-mode-switch="" data-wb-ui-mode={mode} aria-labelledby={titleId}>
      <div className="wb-mode-card__copy">
        <div className="wb-mode-card__title-row">
          <h2 className="wb-section-title" id={titleId}>使用模式</h2>
          <Chip tone={mode === 'developer' ? 'warn' : 'ok'}>{mode === 'developer' ? '高级视图' : '默认'}</Chip>
        </div>
        <p className="wb-mode-card__description">{MODE_DESCRIPTIONS[mode]}</p>
      </div>
      <div className="wb-mode-card__controls">
        <Segmented
          value={mode}
          options={UI_MODE_OPTIONS.map((option) => ({
            ...option,
            data: { 'data-wb-mode-option': option.value },
          }))}
          onChange={(next) => onChange(parseUiMode(next))}
          ariaLabel="使用模式"
          size="sm"
        />
        <span className="wb-mode-card__note">只改变界面显示，不会修改或上传{pluginLabel}数据。</span>
      </div>
    </section>
  )
}
