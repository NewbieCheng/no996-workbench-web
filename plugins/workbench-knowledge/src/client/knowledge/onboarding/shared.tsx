/**
 * Shared icon set and compact location / copy / stat pieces used across the
 * knowledge onboarding views. Presentation only.
 */
import type { ReactNode } from 'react'
import {
  Button,
  Pressable,
  StatsStrip,
} from '../../../../../../shared/workbench-ui/client/ui'
import type { CopyFeedback } from '../onboarding-model'
import { numText } from '../onboarding-model'

/* --------------------------------- icons -------------------------------- */

function SvgIcon({ size = 16, className, children }: { size?: number; className?: string; children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >{children}</svg>
  )
}

export function IconChevronLeft({ size = 15 }: { size?: number }) {
  return <SvgIcon size={size}><path d="M15 6l-6 6 6 6" /></SvgIcon>
}

export function IconChevronDown({ size = 14 }: { size?: number }) {
  return <SvgIcon size={size}><path d="M6 9l6 6 6-6" /></SvgIcon>
}

export function IconFolder({ size = 16 }: { size?: number }) {
  return (
    <SvgIcon size={size}>
      <path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2v8.3a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
    </SvgIcon>
  )
}

export function IconCopy({ size = 15 }: { size?: number }) {
  return (
    <SvgIcon size={size}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V6a2 2 0 0 1 2-2h9" />
    </SvgIcon>
  )
}

export function IconCheck({ size = 15 }: { size?: number }) {
  return <SvgIcon size={size}><path d="M5 12.5l4.2 4.2L19 7" /></SvgIcon>
}

export function IconCheckCircle({ size = 32 }: { size?: number }) {
  return (
    <SvgIcon size={size}>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.3l2.8 2.8L16 9.6" />
    </SvgIcon>
  )
}

export function IconShield({ size = 15 }: { size?: number }) {
  return (
    <SvgIcon size={size}>
      <path d="M12 3.5l7 2.6v5.3c0 4.2-2.9 7.2-7 9.1-4.1-1.9-7-4.9-7-9.1V6.1z" />
      <path d="M9 12l2.2 2.2 4-4.2" />
    </SvgIcon>
  )
}

export function IconRefresh({ size = 15 }: { size?: number }) {
  return (
    <SvgIcon size={size}>
      <path d="M20 12a8 8 0 1 1-2.4-5.7" />
      <path d="M20 4.5v4.2h-4.2" />
    </SvgIcon>
  )
}

export function IconChat({ size = 16 }: { size?: number }) {
  return (
    <SvgIcon size={size}>
      <path d="M20 11.5a7.5 7.5 0 0 1-10.9 6.7L4 19.5l1.3-4.4A7.5 7.5 0 1 1 20 11.5z" />
    </SvgIcon>
  )
}

export function IconAlert({ size = 15 }: { size?: number }) {
  return (
    <SvgIcon size={size}>
      <path d="M12 4.2l8.2 14.6H3.8z" />
      <path d="M12 9.6v4.2" />
      <path d="M12 16.3v.1" />
    </SvgIcon>
  )
}

export function BookGlyph({ size = 30 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 6.6C10.6 5.4 8.5 4.9 5 4.9v12.7c3.5 0 5.6.5 7 1.7 1.4-1.2 3.5-1.7 7-1.7V4.9c-3.5 0-5.6.5-7 1.7Z" />
      <path d="M12 6.6v12.7" />
      <path d="M7.8 8.7c1 0 1.8.1 2.5.4M7.8 11.5c1 0 1.8.1 2.5.4M13.7 9.1c.7-.3 1.5-.4 2.5-.4M13.7 11.9c.7-.3 1.5-.4 2.5-.4" />
    </svg>
  )
}

/* ----------------------------- shared pieces ----------------------------- */

export function CopyPathButton({
  copyKey,
  text,
  copyState,
  onCopy,
}: {
  copyKey: string
  text: string
  copyState: CopyFeedback
  onCopy: (key: string, text: string) => void
}) {
  const active = copyState && copyState.key === copyKey ? copyState : null
  return (
    <Button
      variant="ghost"
      size="sm"
      className="nkb-ob-copybtn"
      icon={active ? (active.ok ? <IconCheck size={14} /> : <IconAlert size={14} />) : <IconCopy size={14} />}
      onClick={() => onCopy(copyKey, text)}
      aria-label={active ? (active.ok ? '已复制到剪贴板' : '复制失败，请手动复制路径') : '复制知识库位置'}
      data-nkb-ob-copy={copyKey}
    >{active ? (active.ok ? '已复制' : '复制失败') : '复制'}</Button>
  )
}

/**
 * One compact, self-contained location bar: the folder, its full path and the
 * actions that belong to it (copy / change) live in the same bordered row.
 * Clicking the path area opens the same "change location" flow as the button.
 */
export function LocationBar({
  root,
  copyKey,
  copyState,
  onCopy,
  onPickLocation,
  onEditLocation,
  picking = false,
  disabled = false,
  changeLabel = '更换',
}: {
  root: string
  copyKey: string
  copyState: CopyFeedback
  onCopy: (key: string, text: string) => void
  onPickLocation?: () => void
  onEditLocation?: () => void
  picking?: boolean
  disabled?: boolean
  changeLabel?: string
}) {
  const change = onPickLocation || onEditLocation
  return (
    <div className={`nkb-ob-location ${disabled || picking ? 'is-busy' : ''}`.trim()} data-nkb-ob-location="">
      <Pressable
        type="button"
        className="nkb-ob-location__main"
        onClick={onPickLocation || onEditLocation}
        disabled={!change || disabled || picking}
        title={change ? (onPickLocation ? '点击打开系统文件夹选择' : '点击手动填写路径') : root || undefined}
        data-nkb-ob-location-open=""
      >
        <span className="nkb-ob-location__icon" aria-hidden="true"><IconFolder size={15} /></span>
        <span className="nkb-ob-location__path" title={root || undefined}>{root || '尚未选择文件夹'}</span>
      </Pressable>
      <span className="nkb-ob-location__actions">
        {root ? (
          <CopyPathButton copyKey={copyKey} text={root} copyState={copyState} onCopy={onCopy} />
        ) : null}
        {onPickLocation ? (
          <Button
            variant="outline"
            size="sm"
            icon={<IconFolder size={14} />}
            onClick={onPickLocation}
            loading={picking}
            disabled={disabled || picking}
            data-nkb-ob-location-pick=""
          >{changeLabel}</Button>
        ) : onEditLocation ? (
          <Button
            variant="outline"
            size="sm"
            onClick={onEditLocation}
            disabled={disabled || picking}
            data-nkb-ob-location-edit=""
          >{changeLabel}</Button>
        ) : null}
      </span>
    </div>
  )
}

export function StatStripFor({ info }: { info: any }) {
  const stats = info?.stats && typeof info.stats === 'object' ? info.stats : {}
  return (
    <StatsStrip
      items={[
        { key: 'totalFiles', value: numText(stats.totalFiles), label: '发现文件' },
        { key: 'indexable', value: numText(stats.indexable), label: '可索引' },
        { key: 'excluded', value: numText(stats.excluded), label: '排除' },
      ]}
    />
  )
}
