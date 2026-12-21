/**
 * Knowledge onboarding (KB v2): welcome → directory choose → inspect scan →
 * permission handling / confirm → real job progress → done.
 *
 * Self-contained: talks to the same-origin `/api/workbench-knowledge` routes
 * through the shared API client and renders with shared workbench-ui
 * components and `.wb-ui` semantic tokens only. No host/global state is
 * touched; every async request is aborted and every poll timer is cleared when
 * the flow unmounts or moves on.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { writeClipboard } from '@deepseek-ai/dsh-client-ui-primitives'
import {
  Banner,
  Button,
  Chip,
  Input,
  Pressable,
  SkeletonRows,
  StatsStrip,
  type Tone,
} from '../../../../shared/workbench-ui/client/ui'
import {
  createApiClient,
  describeWorkbenchError,
  errorCodeOf,
  isAbortError,
  isApiError,
} from '../../../../shared/workbench-ui/client/api'

/* ------------------------------- contract ------------------------------- */

export type KnowledgeOnboardingProps = {
  meta: any
  initialIntent?: 'welcome' | 'init' | 'connect'
  pickDirectory?: () => Promise<string | null>
  onFinished?: (meta: any) => void | Promise<void>
  onOpenConversation?: () => void
  compact?: boolean
}

/* ------------------------------- transport ------------------------------- */

const api = createApiClient('/api/workbench-knowledge', {
  networkMessage: '无法连接到知识库服务，请确认当前 DSH Host 仍在运行。',
  readFailedMessage: '读取知识库响应失败，请稍后重试。',
  forbiddenMessage: '当前身份无权访问该知识库路径。',
  notFoundMessage: '知识库接口未挂载（404）。',
})

const POLL_MS = 650
const INSPECT_TIMEOUT_MS = 30000
const RUN_TIMEOUT_MS = 30000
const COPY_TIMEOUT_MS = 180000
const JOB_TIMEOUT_MS = 15000

/* --------------------------------- types -------------------------------- */

type Stage = 'welcome' | 'inspect' | 'confirm' | 'progress' | 'done'
type InspectPhase = 'choose' | 'scanning' | 'restricted'
type Intent = 'init' | 'connect' | 'change'
type InitMode = 'standard' | 'index'
type CopyFeedback = { key: string; ok: boolean } | null
type RunParams = { dataRoot: string; mode: InitMode; readOnly: boolean }
type ProgressFail = { message: string; action?: string } | null

/* --------------------------------- utils -------------------------------- */

const PERMISSION_LABEL: Record<string, string> = {
  readwrite: '可读写',
  readonly: '只读',
  locked: '已锁定',
  denied: '无权限',
  missing: '目录尚未创建',
}

function permissionLabel(permission: string): string {
  return PERMISSION_LABEL[permission] || (permission ? permission : '未知')
}

function permissionTone(permission: string): Tone {
  if (permission === 'readwrite') return 'ok'
  if (permission === 'readonly' || permission === 'locked') return 'warn'
  if (permission === 'denied') return 'danger'
  return 'neutral'
}

function isRestrictedPermission(permission: string): boolean {
  return permission === 'readonly' || permission === 'locked' || permission === 'denied'
}

function rootOf(meta: any): string {
  if (!meta || typeof meta !== 'object') return ''
  for (const key of ['root', 'dataRoot', 'libraryRoot']) {
    const value = meta[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  if (meta.library && typeof meta.library.root === 'string' && meta.library.root.trim()) return meta.library.root.trim()
  return ''
}

function baseName(path: string): string {
  const cleaned = String(path || '').trim().replace(/[\\/]+$/, '')
  if (!cleaned) return ''
  if (/^[A-Za-z]:$/.test(cleaned)) return cleaned
  const parts = cleaned.split(/[\\/]/)
  return parts[parts.length - 1] || cleaned
}

function isRootLocked(meta: any): boolean {
  if (!meta || typeof meta !== 'object') return false
  if (meta.rootLocked === true) return true
  if (meta.settingsEditable === false) return true
  const source = meta.rootSource == null ? '' : String(meta.rootSource)
  return source === 'config' || source.startsWith('env')
}

function fallbackMetaPermission(meta: any): { label: string; tone: Tone; summary: string } {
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

function defaultModeFor(info: any, readOnly: boolean): InitMode {
  if (readOnly) return 'index'
  const recommended = String(info?.recommendedMode ?? '')
  if (recommended === 'index' || recommended === 'readonly') return 'index'
  if (recommended === 'standard' || recommended === 'attach' || recommended === 'copy') return 'standard'
  return info?.plan?.mode === 'index' ? 'index' : 'standard'
}

function modeLabel(mode: string): string {
  return mode === 'index' ? '保留原有结构' : '标准知识库'
}

function numText(value: unknown): string {
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : '—'
}

function logTime(at: unknown): string {
  if (typeof at !== 'string' || !at) return ''
  const date = new Date(at)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function humanAction(action: unknown): string | undefined {
  if (typeof action !== 'string') return undefined
  const text = action.trim()
  if (!text) return undefined
  return /[\u4e00-\u9fff]/.test(text) || /\s/.test(text) ? text : undefined
}

function restrictedBanner(permission: string): string {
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

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false
  try {
    if (typeof writeClipboard === 'function') {
      const ok = await writeClipboard(text)
      if (ok) return true
    }
  } catch { /* fall through to the async Clipboard API */ }
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function') {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch { /* ignore */ }
  return false
}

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

function IconChevronLeft({ size = 15 }: { size?: number }) {
  return <SvgIcon size={size}><path d="M15 6l-6 6 6 6" /></SvgIcon>
}

function IconChevronDown({ size = 14 }: { size?: number }) {
  return <SvgIcon size={size}><path d="M6 9l6 6 6-6" /></SvgIcon>
}

function IconFolder({ size = 16 }: { size?: number }) {
  return (
    <SvgIcon size={size}>
      <path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2v8.3a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
    </SvgIcon>
  )
}

function IconCopy({ size = 15 }: { size?: number }) {
  return (
    <SvgIcon size={size}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V6a2 2 0 0 1 2-2h9" />
    </SvgIcon>
  )
}

function IconCheck({ size = 15 }: { size?: number }) {
  return <SvgIcon size={size}><path d="M5 12.5l4.2 4.2L19 7" /></SvgIcon>
}

function IconCheckCircle({ size = 32 }: { size?: number }) {
  return (
    <SvgIcon size={size}>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.3l2.8 2.8L16 9.6" />
    </SvgIcon>
  )
}

function IconShield({ size = 15 }: { size?: number }) {
  return (
    <SvgIcon size={size}>
      <path d="M12 3.5l7 2.6v5.3c0 4.2-2.9 7.2-7 9.1-4.1-1.9-7-4.9-7-9.1V6.1z" />
      <path d="M9 12l2.2 2.2 4-4.2" />
    </SvgIcon>
  )
}

function IconRefresh({ size = 15 }: { size?: number }) {
  return (
    <SvgIcon size={size}>
      <path d="M20 12a8 8 0 1 1-2.4-5.7" />
      <path d="M20 4.5v4.2h-4.2" />
    </SvgIcon>
  )
}

function IconChat({ size = 16 }: { size?: number }) {
  return (
    <SvgIcon size={size}>
      <path d="M20 11.5a7.5 7.5 0 0 1-10.9 6.7L4 19.5l1.3-4.4A7.5 7.5 0 1 1 20 11.5z" />
    </SvgIcon>
  )
}

function IconAlert({ size = 15 }: { size?: number }) {
  return (
    <SvgIcon size={size}>
      <path d="M12 4.2l8.2 14.6H3.8z" />
      <path d="M12 9.6v4.2" />
      <path d="M12 16.3v.1" />
    </SvgIcon>
  )
}

function BookGlyph({ size = 30 }: { size?: number }) {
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

function CopyPathButton({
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
function LocationBar({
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

function StatStripFor({ info }: { info: any }) {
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

/* ------------------------------- welcome -------------------------------- */

function WelcomeView({
  root,
  permission,
  rootLocked,
  copyState,
  onCopy,
  onInit,
  onConnect,
  onChangeRoot,
}: {
  root: string
  permission: { label: string; tone: Tone; summary: string }
  rootLocked: boolean
  copyState: CopyFeedback
  onCopy: (key: string, text: string) => void
  onInit: () => void
  onConnect: () => void
  onChangeRoot: () => void
}) {
  const noRoot = !root
  return (
    <div className="nkb-ob-welcome" data-nkb-ob-welcome="">
      <div className="nkb-ob-welcome__glyph"><BookGlyph size={30} /></div>
      <h1 className="nkb-ob-welcome__title">欢迎使用知识库</h1>
      <p className="nkb-ob-welcome__lead">选一个本地文件夹作为知识库。普通 Markdown 笔记文件夹可以直接使用，不必先整理成标准目录。</p>
      <div className="nkb-ob-welcome__actions">
        <Button variant="primary" size="lg" onClick={onInit} data-nkb-action="setup-root" data-nkb-ob-init="">选择文件夹作为知识库</Button>
        <Button variant="outline" size="lg" onClick={onConnect} data-nkb-connect-root="">连接已有知识库</Button>
      </div>
      <div className="nkb-ob-welcome__meta">
        <div className="nkb-ob-meta-row">
          <span className="nkb-ob-meta-label">当前位置</span>
          <span className={`nkb-ob-path ${noRoot ? 'is-empty' : ''}`.trim()} title={root || undefined}>{root || '尚未设置知识库位置'}</span>
          {root ? <CopyPathButton copyKey="welcome-root" text={root} copyState={copyState} onCopy={onCopy} /> : null}
        </div>
        <div className="nkb-ob-meta-row">
          <span className="nkb-ob-meta-label">权限状态</span>
          {noRoot
            ? <Chip tone="neutral">未选择位置</Chip>
            : <Chip tone={permission.tone}>{permission.label}</Chip>}
          {!noRoot && permission.summary ? <span className="nkb-ob-meta-hint">{permission.summary}</span> : null}
          <Button
            variant="ghost"
            size="sm"
            className="nkb-ob-meta-change"
            onClick={onChangeRoot}
            disabled={rootLocked}
            title={rootLocked ? '当前位置由工作台启动配置或环境变量指定，不能在此更改。' : undefined}
            data-nkb-change-root=""
          >{root ? '更改位置' : '选择位置'}</Button>
        </div>
        {rootLocked ? <p className="nkb-ob-hint">当前知识库位置由工作台或环境变量指定，不能在此更改。</p> : null}
      </div>
    </div>
  )
}

/* -------------------------------- choose -------------------------------- */

function ChooseView({
  intent,
  pathInput,
  inputError,
  inspectError,
  picking,
  rootLocked,
  currentRoot,
  hasPicker,
  onBack,
  onPick,
  onPathChange,
  onSubmit,
  onUseCurrent,
}: {
  intent: Intent
  pathInput: string
  inputError: string | null
  inspectError: string | null
  picking: boolean
  rootLocked: boolean
  currentRoot: string
  hasPicker: boolean
  onBack: () => void
  onPick: () => void
  onPathChange: (value: string) => void
  onSubmit: () => void
  onUseCurrent: () => void
}) {
  return (
    <div className="nkb-ob-choose" data-nkb-ob-choose="">
      <div className="nkb-ob-headrow">
        <header className="nkb-ob-head">
          <h1 className="nkb-ob-title">{intent === 'connect' ? '连接已有知识库' : '选择知识库位置'}</h1>
          <p className="nkb-ob-lead">选一个已有文件夹作为知识库，里面是普通的 Markdown 笔记也可以。下一步只读检查并确认，确认前不会写入任何内容。</p>
        </header>
        <Button className="nkb-ob-back" variant="ghost" size="sm" icon={<IconChevronLeft size={15} />} onClick={onBack} data-nkb-ob-back="">返回</Button>
      </div>
      <div className="nkb-ob-choose__body">
        <div className="nkb-ob-picker">
          <Input
            label="知识库文件夹"
            value={pathInput}
            onChange={(event) => onPathChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                onSubmit()
              }
            }}
            placeholder="例如 D:/笔记，或点右侧选择文件夹"
            icon={<IconFolder size={16} />}
            containerClassName="nkb-ob-picker__input"
            autoComplete="off"
            spellCheck={false}
            disabled={picking}
            data-nkb-root-input=""
          />
          <div className="nkb-ob-picker__actions">
            {hasPicker ? (
              <Button
                variant="outline"
                icon={<IconFolder size={15} />}
                onClick={onPick}
                loading={picking}
                disabled={picking}
                data-nkb-pick-dir=""
              >选择文件夹</Button>
            ) : null}
            <Button variant="primary" onClick={onSubmit} disabled={picking} data-nkb-preview-btn="">检查并继续</Button>
          </div>
        </div>
        <p className="nkb-ob-hint nkb-ob-picker__hint">
          {hasPicker
            ? '点「选择文件夹」打开系统文件夹窗口，选好后会自动检查；也可以在左侧直接填写或粘贴路径，按回车继续。'
            : '填写本机文件夹路径后按回车或点「检查并继续」。'}
          {rootLocked ? ' 当前位置由工作台或环境变量指定，可直接检查该目录。' : ''}
        </p>
        {inputError ? <Banner tone="error" role="alert" data-nkb-ob-input-error="">{inputError}</Banner> : null}
        {inspectError ? <Banner tone="error" role="alert" data-nkb-ob-inspect-error="">{inspectError}</Banner> : null}
        {currentRoot && pathInput.trim() !== currentRoot ? (
          <div className="nkb-ob-actions">
            <Button variant="ghost" size="sm" onClick={onUseCurrent} disabled={picking} data-nkb-ob-use-current="">填入当前库位置</Button>
          </div>
        ) : null}
      </div>
    </div>
  )
}

/* ------------------------------- scanning ------------------------------- */

function ScanningView({ dataRoot }: { dataRoot: string }) {
  return (
    <div className="nkb-ob-scanning" data-nkb-ob-scanning="" role="status" aria-live="polite">
      <div className="nkb-ob-scanning__head">
        <span className="wb-spinner nkb-ob-spinner" aria-hidden="true" />
        <div className="nkb-ob-head">
          <h1 className="nkb-ob-title">正在检查目录</h1>
          <p className="nkb-ob-lead">正在只读扫描目录结构、文件类型与可用权限，不会写入任何内容。</p>
        </div>
      </div>
      <p className="nkb-ob-path">{dataRoot}</p>
      <SkeletonRows rows={3} label="正在扫描目录…" />
    </div>
  )
}

/* ------------------------------ restricted ------------------------------ */

function RestrictedView({
  info,
  copyTarget,
  copyError,
  copySuggested,
  copying,
  copyState,
  onCopyTargetChange,
  onCopy,
  onSubmitCopy,
  onUseSuggested,
  onReselect,
  onReadOnlyUse,
}: {
  info: any
  copyTarget: string
  copyError: string | null
  copySuggested: string | null
  copying: boolean
  copyState: CopyFeedback
  onCopyTargetChange: (value: string) => void
  onCopy: (key: string, text: string) => void
  onSubmitCopy: () => void
  onUseSuggested: () => void
  onReselect: () => void
  onReadOnlyUse: () => void
}) {
  const permission = String(info?.permission ?? '')
  const root = typeof info?.root === 'string' ? info.root : ''
  const kindLabel = typeof info?.kindLabel === 'string' ? info.kindLabel : ''
  const summary = info?.permissions && typeof info.permissions.summary === 'string' ? info.permissions.summary : ''
  const canReadOnly = permission === 'readonly'
  const suggestion = typeof info?.copyTarget === 'string' ? info.copyTarget : ''
  const bannerTone: 'warn' | 'error' = permission === 'denied' ? 'error' : 'warn'
  return (
    <div className="nkb-ob-restricted" data-nkb-ob-restricted={permission}>
      <header className="nkb-ob-head">
        <h1 className="nkb-ob-title">该目录不能直接写入</h1>
        <p className="nkb-ob-lead">检查已完成。原位置暂时无法写入，请选择下面的方式继续；不会修改、移动或删除原目录中的任何文件。</p>
      </header>
      <LocationBar
        root={root}
        copyKey="restricted-root"
        copyState={copyState}
        onCopy={onCopy}
        onEditLocation={onReselect}
        disabled={copying}
        changeLabel="重新选择"
      />
      <div className="nkb-ob-chips">
        <Chip tone={permissionTone(permission)}>{permissionLabel(permission)}</Chip>
        {kindLabel ? <Chip>{kindLabel}</Chip> : null}
      </div>
      <Banner tone={bannerTone} role="alert" data-nkb-permission-warning="">{restrictedBanner(permission)}</Banner>
      {summary ? <p className="nkb-ob-hint">{summary}</p> : null}
      <StatStripFor info={info} />
      <section className="nkb-ob-section nkb-ob-copy" aria-label="复制并导入">
        <h2 className="nkb-ob-section-title">复制并导入到新位置</h2>
        <p className="nkb-ob-hint">复制会读取当前目录并写入一份副本到新位置，再在新位置初始化知识库；不会修改原目录中的文件。</p>
        <Input
          label="目标目录（可确认或修改）"
          value={copyTarget}
          onChange={(event) => onCopyTargetChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              onSubmitCopy()
            }
          }}
          placeholder="可写的目标目录绝对路径"
          hint={suggestion
            ? '已填入检查建议的目标位置，可在此修改。'
            : '检查结果未给出建议目标，请手动填写可写的目标目录绝对路径。'}
          disabled={copying}
          autoComplete="off"
          spellCheck={false}
          data-nkb-copy-target=""
        />
        {copySuggested ? (
          <div className="nkb-ob-suggest" role="status">
            <span className="nkb-ob-suggest__text">建议目标：<span className="nkb-ob-mono">{copySuggested}</span></span>
            <Button variant="ghost" size="sm" onClick={onUseSuggested} disabled={copying} data-nkb-ob-use-suggested="">使用建议路径</Button>
          </div>
        ) : null}
        {copyError ? <Banner tone="error" role="alert" data-nkb-copy-error="">{copyError}</Banner> : null}
        <div className="nkb-ob-actions">
          <Button
            variant="primary"
            icon={<IconCopy size={15} />}
            onClick={onSubmitCopy}
            loading={copying}
            disabled={copying}
            data-nkb-copy-import=""
          >复制并导入</Button>
          {canReadOnly ? (
            <Button variant="outline" onClick={onReadOnlyUse} disabled={copying} data-nkb-use-readonly="">只读使用</Button>
          ) : null}
          <Button variant="ghost" onClick={onReselect} disabled={copying} data-nkb-reselect="">重新选择目录</Button>
        </div>
        {canReadOnly ? (
          <p className="nkb-ob-hint">只读使用：索引与配置保存在工作台数据目录，不向原目录写入任何内容，仍可检索并在对话中调用。</p>
        ) : null}
      </section>
    </div>
  )
}

/* -------------------------------- confirm ------------------------------- */

function ConfirmView({
  info,
  mode,
  readOnly,
  submitting,
  submitError,
  copiedNotice,
  copyState,
  onModeChange,
  onBack,
  onSubmit,
  onCopy,
  pickingLocation,
  onPickLocation,
}: {
  info: any
  mode: InitMode
  readOnly: boolean
  submitting: boolean
  submitError: string | null
  copiedNotice: string | null
  copyState: CopyFeedback
  onModeChange: (next: InitMode) => void
  onBack: () => void
  onSubmit: () => void
  onCopy: (key: string, text: string) => void
  pickingLocation: boolean
  onPickLocation?: () => void
}) {
  const root = typeof info?.root === 'string' ? info.root : ''
  const permission = String(info?.permission ?? '')
  const kind = String(info?.kind ?? '')
  const plainFolder = kind === 'markdown' || kind === 'mixed'
  const kindLabel = typeof info?.kindLabel === 'string' && info.kindLabel ? info.kindLabel : '—'
  const summary = info?.permissions && typeof info.permissions.summary === 'string' ? info.permissions.summary : ''
  const fileTypes: any[] = Array.isArray(info?.fileTypes) ? info.fileTypes : []
  const excludedRules: any[] = Array.isArray(info?.excludedRules) ? info.excludedRules : []
  const plan = info?.plan && typeof info.plan === 'object' ? info.plan : null
  const planMode = plan && typeof plan.mode === 'string' ? plan.mode : ''
  const createDirs: string[] | null = plan && Array.isArray(plan.createDirs)
    ? plan.createDirs.filter((dir: any) => typeof dir === 'string' && dir)
    : null
  const createConfig: string[] | null = plan && Array.isArray(plan.createConfig)
    ? plan.createConfig.filter((entry: any) => typeof entry === 'string' && entry)
    : null
  const willIndex = plan && typeof plan.willIndex === 'number' && Number.isFinite(plan.willIndex) ? plan.willIndex : null
  const hasPlan = Boolean(createDirs || createConfig || willIndex !== null)
  const planMismatch = Boolean(planMode && planMode !== mode)
  const mainLabel = readOnly ? '以只读方式建立索引' : mode === 'index' ? '建立索引' : '开始初始化'
  const title = readOnly ? '确认只读使用' : '确认初始化知识库'

  return (
    <div className="nkb-ob-confirm" data-nkb-ob-confirm="">
      <div className="nkb-ob-headrow">
        <header className="nkb-ob-head">
          <h1 className="nkb-ob-title">{title}</h1>
          <p className="nkb-ob-lead">请确认以下检查结果与初始化方式。确认后才会开始写入配置或建立索引。</p>
        </header>
        <Button className="nkb-ob-back" variant="ghost" size="sm" icon={<IconChevronLeft size={15} />} onClick={onBack} disabled={submitting} data-nkb-ob-back="">返回</Button>
      </div>

      {copiedNotice ? <Banner tone="ok" role="status" data-nkb-ob-copied-notice="">{copiedNotice}</Banner> : null}

      <div className="nkb-ob-confirm__grid">
        <div className="nkb-ob-confirm__col">
      <section className="nkb-ob-section">
        <h2 className="nkb-ob-section-title">知识库位置与权限</h2>
        <dl className="nkb-ob-facts">
          <div className="nkb-ob-fact nkb-ob-fact--location">
            <dt>位置</dt>
            <dd>
              <LocationBar
                root={root}
                copyKey="confirm-root"
                copyState={copyState}
                onCopy={onCopy}
                onPickLocation={onPickLocation}
                picking={pickingLocation}
                disabled={submitting}
              />
            </dd>
          </div>
          <div className="nkb-ob-fact">
            <dt>权限</dt>
            <dd>
              <Chip tone={readOnly ? 'warn' : permissionTone(permission)}>{readOnly ? '只读使用' : permissionLabel(permission)}</Chip>
              {summary ? <span className="nkb-ob-fact__hint">{summary}</span> : null}
            </dd>
          </div>
          <div className="nkb-ob-fact">
            <dt>识别类型</dt>
            <dd>
              <span>{kindLabel}</span>
              {plainFolder ? <span className="nkb-ob-fact__hint">无需整理成标准目录，保留原有文件夹结构即可</span> : null}
            </dd>
          </div>
        </dl>
      </section>

      <StatStripFor info={info} />

      {fileTypes.length > 0 ? (
        <section className="nkb-ob-section">
          <h2 className="nkb-ob-section-title">支持的文件类型</h2>
          <div className="nkb-ob-chips">
            {fileTypes.map((fileType: any, index: number) => {
              const ext = typeof fileType?.ext === 'string' && fileType.ext ? fileType.ext : ''
              if (!ext) return null
              const count = typeof fileType?.count === 'number' && Number.isFinite(fileType.count) ? fileType.count : null
              const indexable = typeof fileType?.indexable === 'boolean' ? fileType.indexable : null
              return (
                <Chip
                  key={`${ext}-${index}`}
                  tone={indexable === true ? 'accent' : 'neutral'}
                  title={indexable === true ? '会建立检索索引' : indexable === false ? '不建立索引' : undefined}
                >{ext}{count !== null ? ` · ${count}` : ''}</Chip>
              )
            })}
          </div>
          <p className="nkb-ob-hint">带强调色的类型会建立检索索引；其余类型不会进入索引。</p>
        </section>
      ) : null}
        </div>

        <div className="nkb-ob-confirm__col">
      <section className="nkb-ob-section">
        <div className="nkb-ob-section-head">
          <h2 className="nkb-ob-section-title">初始化方式</h2>
          {readOnly ? <Chip tone="warn">只读时仅支持保留原有结构</Chip> : null}
        </div>
        <div className="nkb-ob-modes" role="radiogroup" aria-label="初始化方式">
          {!readOnly ? (
            <Pressable
              role="radio"
              aria-checked={mode === 'standard'}
              className={`nkb-ob-mode ${mode === 'standard' ? 'is-active' : ''}`.trim()}
              onClick={() => onModeChange('standard')}
              disabled={submitting}
              data-nkb-init-mode="standard"
            >
              <span className="nkb-ob-mode__radio" aria-hidden="true">{mode === 'standard' ? <IconCheck size={12} /> : null}</span>
              <span className="nkb-ob-mode__body">
                <span className="nkb-ob-mode__title">标准知识库</span>
                <span className="nkb-ob-mode__desc">创建缺失的标准目录（共 11 个：00-总控台 至 10-历史归档），已有目录与文件保持原样。</span>
              </span>
            </Pressable>
          ) : null}
          <Pressable
            role="radio"
            aria-checked={mode === 'index'}
            className={`nkb-ob-mode ${mode === 'index' ? 'is-active' : ''}`.trim()}
            onClick={() => onModeChange('index')}
            disabled={submitting}
            data-nkb-init-mode="index"
          >
            <span className="nkb-ob-mode__radio" aria-hidden="true">{mode === 'index' ? <IconCheck size={12} /> : null}</span>
            <span className="nkb-ob-mode__body">
              <span className="nkb-ob-mode__title">保留原有结构</span>
              <span className="nkb-ob-mode__desc">{readOnly
                ? '不创建或改动任何目录，只在现有结构上建立索引；索引与配置保存在工作台数据目录。'
                : '只建立索引与配置文件，不创建 11 个标准目录，不改动已有目录结构，保留当前文件夹原貌。'}</span>
            </span>
          </Pressable>
        </div>
      </section>

      {hasPlan || excludedRules.length > 0 ? (
        <section className="nkb-ob-section">
          <div className="nkb-ob-section-head">
            <h2 className="nkb-ob-section-title">预计变更</h2>
            {planMode ? <Chip tone={planMode === mode ? 'accent' : 'neutral'}>方案：{modeLabel(planMode)}</Chip> : null}
          </div>
          {hasPlan ? (
            <dl className="nkb-ob-facts nkb-ob-facts--plan">
              {createDirs ? (
                <div className="nkb-ob-fact">
                  <dt>新增目录</dt>
                  <dd>
                    {createDirs.length > 0 ? (
                      <>
                        <span>{createDirs.length} 个</span>
                        <details className="nkb-ob-details">
                          <summary>查看将新增的目录</summary>
                          <div className="nkb-ob-chips nkb-ob-chips--tight">
                            {createDirs.map((name) => <Chip key={name} className="nkb-ob-chip-mono">{name}</Chip>)}
                          </div>
                        </details>
                      </>
                    ) : <span className="nkb-ob-muted">无需新增目录</span>}
                  </dd>
                </div>
              ) : null}
              {createConfig ? (
                <div className="nkb-ob-fact">
                  <dt>新增配置</dt>
                  <dd>
                    {createConfig.length > 0 ? (
                      <span className="nkb-ob-chips nkb-ob-chips--tight">
                        {createConfig.map((name) => <Chip key={name} className="nkb-ob-chip-mono">{name}</Chip>)}
                      </span>
                    ) : <span className="nkb-ob-muted">无需新增配置</span>}
                  </dd>
                </div>
              ) : null}
              {willIndex !== null ? (
                <div className="nkb-ob-fact">
                  <dt>预计索引</dt>
                  <dd>{willIndex} 篇文档</dd>
                </div>
              ) : null}
            </dl>
          ) : null}
          {planMismatch ? (
            <p className="nkb-ob-hint">以上预计项来自检查结果中的「{modeLabel(planMode)}」方案；切换为「{modeLabel(mode)}」后，实际新增内容以运行结果为准。</p>
          ) : null}
          {excludedRules.length > 0 ? (
            <details className="nkb-ob-details nkb-ob-details--rules" data-nkb-ob-excluded-rules="">
              <summary>排除规则（{excludedRules.length} 条）</summary>
              <ul className="nkb-ob-rulelist">
                {excludedRules.map((rule: any, index: number) => {
                  const ruleText = typeof rule?.rule === 'string' ? rule.rule : ''
                  const reason = typeof rule?.reason === 'string' ? rule.reason : ''
                  const count = typeof rule?.count === 'number' && Number.isFinite(rule.count) ? rule.count : null
                  if (!ruleText && !reason) return null
                  return (
                    <li key={index} className="nkb-ob-rule">
                      <span className="nkb-ob-rule__main">
                        {ruleText ? <span className="nkb-ob-mono">{ruleText}</span> : null}
                        {reason ? <span className="nkb-ob-rule__reason">{reason}</span> : null}
                      </span>
                      {count !== null ? <span className="nkb-ob-rule__count">跳过 {count} 个</span> : null}
                    </li>
                  )
                })}
              </ul>
            </details>
          ) : null}
        </section>
      ) : null}

      <div className="nkb-ob-safety" role="note" data-nkb-ob-safety="">
        <span className="nkb-ob-safety__line"><IconShield size={15} /> 不会修改、移动或删除已有文档。</span>
        <span className="nkb-ob-safety__sub">{readOnly
          ? '只读使用只读取原目录，索引与配置写入工作台数据目录，原目录不会发生任何写入。'
          : mode === 'index'
            ? '保留原有结构：只新增索引与配置文件，不创建标准目录、不改动现有文件夹。'
            : '标准知识库：只补齐缺失的目录与配置文件，已存在的目录和文件保持原样。'}</span>
      </div>

      {submitError ? <Banner tone="error" role="alert" data-nkb-ob-run-error="">{submitError}</Banner> : null}

      <div className="nkb-ob-confirm__actions">
        <Button
          variant="primary"
          size="lg"
          onClick={onSubmit}
          loading={submitting}
          disabled={submitting}
          icon={submitting ? undefined : <IconCheck size={16} />}
          data-nkb-confirm-btn=""
        >{mainLabel}</Button>
        <span className="nkb-ob-hint">{readOnly ? '只建立索引，不写入原目录。' : '确认后才会开始写入缺失的目录、配置或索引。'}</span>
      </div>
        </div>
      </div>
    </div>
  )
}

/* -------------------------------- progress ------------------------------ */

const STAGE_KEYS = ['permission', 'config', 'index', 'verify'] as const
type StageKey = typeof STAGE_KEYS[number]
const STAGE_LABEL: Record<string, string> = {
  permission: '检查权限',
  config: '准备配置',
  index: '建立索引',
  verify: '校验结果',
  done: '完成',
  error: '出错',
}
const STAGE_STEPS: { key: StageKey; label: string }[] = [
  { key: 'permission', label: '检查权限' },
  { key: 'config', label: '准备配置' },
  { key: 'index', label: '建立索引' },
  { key: 'verify', label: '校验结果' },
]

function ProgressView({
  job,
  lastStage,
  readOnly,
  mode,
  logsOpen,
  onToggleLogs,
  fail,
  retrying,
  canRetry,
  onRetry,
  onBack,
}: {
  job: any
  lastStage: string
  readOnly: boolean
  mode: InitMode
  logsOpen: boolean
  onToggleLogs: () => void
  fail: ProgressFail
  retrying: boolean
  canRetry: boolean
  onRetry: () => void
  onBack: () => void
}) {
  const rawStage = typeof job?.stage === 'string' ? job.stage : ''
  const effectiveStage = (STAGE_KEYS as readonly string[]).includes(rawStage) ? rawStage : lastStage
  const currentIdx = (STAGE_KEYS as readonly string[]).indexOf(effectiveStage)
  const isDoneJob = job?.state === 'done' && !fail
  const isError = Boolean(fail) || job?.state === 'error'
  const total = typeof job?.total === 'number' && Number.isFinite(job.total) ? job.total : null
  const processed = typeof job?.processed === 'number' && Number.isFinite(job.processed) ? job.processed : null
  const hasTotal = total !== null && total > 0
  const processedSafe = processed !== null ? processed : 0
  const percent = hasTotal && total !== null
    ? Math.max(0, Math.min(100, Math.round((processedSafe / total) * 100)))
    : null
  const logs: any[] = Array.isArray(job?.logs) ? job.logs : []
  const jobState = fail ? 'error' : typeof job?.state === 'string' ? job.state : 'pending'
  const jobStage = rawStage || lastStage || ''
  const heading = fail
    ? (readOnly ? '只读索引未完成' : '初始化未完成')
    : readOnly ? '正在以只读方式建立索引' : mode === 'index' ? '正在建立索引' : '正在初始化知识库'
  const lead = fail
    ? '任务没有完成。可以重试同一方案，或返回修改后重新开始。'
    : typeof job?.label === 'string' && job.label
      ? job.label
      : '正在处理，请保持页面打开。'

  return (
    <div
      className="nkb-ob-progress"
      data-nkb-progress=""
      data-nkb-job-state={jobState}
      data-nkb-job-stage={jobStage}
      data-nkb-ob-progress-state={fail ? 'error' : 'running'}
    >
      <header className="nkb-ob-head">
        <h1 className="nkb-ob-title">{heading}</h1>
        <p className="nkb-ob-lead">{lead}</p>
      </header>

      <ol className="nkb-ob-steps" aria-label="初始化阶段">
        {STAGE_STEPS.map((step, index) => {
          let stateClass = ''
          if (isDoneJob || index < currentIdx) stateClass = 'is-done'
          else if (index === currentIdx) stateClass = isError ? 'is-error' : 'is-active'
          return (
            <li
              key={step.key}
              className={`nkb-ob-step ${stateClass}`.trim()}
              aria-current={index === currentIdx ? 'step' : undefined}
              data-nkb-ob-step={step.key}
            >
              <span className="nkb-ob-step__dot" aria-hidden="true">{isDoneJob || index < currentIdx ? <IconCheck size={11} /> : index + 1}</span>
              <span className="nkb-ob-step__label">{step.label}</span>
            </li>
          )
        })}
      </ol>

      {fail ? (
        <Banner tone="error" role="alert" data-nkb-job-error="">
          {fail.action ? `${fail.message} 建议：${fail.action}` : fail.message}
        </Banner>
      ) : (
        <div className="nkb-ob-progress__meter">
          <div
            className={`nkb-ob-progress__bar ${hasTotal ? '' : 'is-indeterminate'}`.trim()}
            role="progressbar"
            aria-label="索引进度"
            aria-valuemin={0}
            aria-valuemax={hasTotal ? 100 : undefined}
            aria-valuenow={hasTotal && percent !== null ? percent : undefined}
          >
            <span className="nkb-ob-progress__fill" style={hasTotal && percent !== null ? { width: `${percent}%` } : undefined} />
          </div>
          <p className="nkb-ob-progress__count" aria-live="polite">
            {!job
              ? '正在启动任务…'
              : hasTotal && percent !== null
                ? `已处理 ${processedSafe} / ${total} 个文件 · ${percent}%`
                : processed !== null
                  ? `已处理 ${processedSafe} 个文件`
                  : '正在准备索引任务…'}
          </p>
        </div>
      )}

      {logs.length > 0 || !fail ? (
        <div className="nkb-ob-logs">
          <div className="nkb-ob-logs__head">
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggleLogs}
              aria-expanded={logsOpen}
              aria-controls="nkb-ob-job-logs"
              data-nkb-job-log=""
              icon={(
                <span className={`nkb-ob-logs__chev ${logsOpen ? 'is-open' : ''}`.trim()} aria-hidden="true">
                  <IconChevronDown size={14} />
                </span>
              )}
            >{logsOpen ? '收起日志' : `查看日志（${logs.length}）`}</Button>
          </div>
          {logsOpen ? (
            <div id="nkb-ob-job-logs" className="nkb-ob-logs__list" data-nkb-job-logs="" aria-label="任务日志">
              {logs.length === 0 ? <p className="nkb-ob-hint">暂无日志。</p> : logs.map((entry: any, index: number) => {
                const level = entry?.level === 'error' ? 'error' : entry?.level === 'warn' ? 'warn' : 'info'
                const message = typeof entry === 'string'
                  ? entry
                  : typeof entry?.message === 'string' ? entry.message : ''
                const at = typeof entry?.at === 'string' ? logTime(entry.at) : ''
                const stageName = typeof entry?.stage === 'string'
                  ? STAGE_LABEL[entry.stage] || entry.stage
                  : ''
                return (
                  <div key={index} className={`nkb-ob-log nkb-ob-log--${level}`} data-nkb-job-log-entry="">
                    {(at || stageName) ? (
                      <span className="nkb-ob-log__meta">{at}{stageName ? ` [${stageName}]` : ''}</span>
                    ) : null}
                    <span className="nkb-ob-log__msg">{message}</span>
                  </div>
                )
              })}
            </div>
          ) : null}
        </div>
      ) : null}

      {fail ? (
        <div className="nkb-ob-actions">
          <Button
            variant="primary"
            icon={<IconRefresh size={15} />}
            onClick={onRetry}
            loading={retrying}
            disabled={!canRetry || retrying}
            data-nkb-job-retry=""
          >重试</Button>
          <Button variant="ghost" onClick={onBack} disabled={retrying} data-nkb-back-confirm="">返回修改</Button>
        </div>
      ) : null}
    </div>
  )
}

/* ---------------------------------- done -------------------------------- */

function DoneView({
  info,
  fallbackRoot,
  readOnlyFallback,
  warning,
  actionError,
  acting,
  copyState,
  onCopy,
  onEnter,
  onChat,
  onOpenConversation,
}: {
  info: any
  fallbackRoot: string
  readOnlyFallback: boolean
  warning: string | null
  actionError: string | null
  acting: 'enter' | 'chat' | null
  copyState: CopyFeedback
  onCopy: (key: string, text: string) => void
  onEnter: () => void
  onChat: () => void
  onOpenConversation?: () => void
}) {
  const data = info && typeof info === 'object' ? info : {}
  const root = rootOf(data) || fallbackRoot || ''
  const rawName = typeof data.name === 'string' && data.name.trim() ? data.name.trim() : ''
  const name = rawName || baseName(root) || '当前知识库'
  const docsCount = typeof data.docsCount === 'number' && Number.isFinite(data.docsCount) ? data.docsCount : null
  const readOnly = data.readOnly === true || data.mode === 'readonly' || data.lockConflict === true || readOnlyFallback
  const indexing = data.indexing === true
  const statusText = indexing ? '正在索引' : readOnly ? '只读可用' : '索引已就绪'
  const statusTone: Tone = indexing ? 'accent' : readOnly ? 'warn' : 'ok'
  return (
    <div className="nkb-ob-done" data-nkb-onboarding-done="">
      <div className="nkb-ob-done__glyph" aria-hidden="true"><IconCheckCircle size={32} /></div>
      <h1 className="nkb-ob-done__title">知识库已就绪</h1>
      <p className="nkb-ob-done__lead">「{name}」{readOnly ? '已建立只读索引，可以检索并在对话中调用。' : '已完成初始化，可以检索并在对话中调用。'}</p>
      <dl className="nkb-ob-facts nkb-ob-facts--done">
        <div className="nkb-ob-fact">
          <dt>知识库名称</dt>
          <dd>{name}</dd>
        </div>
        <div className="nkb-ob-fact">
          <dt>已索引文档</dt>
          <dd className="nkb-ob-num">{docsCount !== null ? `${docsCount} 篇` : '—'}</dd>
        </div>
        <div className="nkb-ob-fact">
          <dt>索引状态</dt>
          <dd><Chip tone={statusTone}>{statusText}</Chip></dd>
        </div>
        <div className="nkb-ob-fact nkb-ob-fact--location">
          <dt>知识库位置</dt>
          <dd>
            <LocationBar root={root} copyKey="done-root" copyState={copyState} onCopy={onCopy} />
          </dd>
        </div>
      </dl>
      {readOnly ? (
        <Banner tone="warn" role="status" className="nkb-ob-done__note" data-nkb-ob-readonly-note="">
          当前为只读模式：可以检索并在对话中调用知识库内容，但不会修改、移动或删除原目录中的文件，也不会向原目录写入任何内容。
        </Banner>
      ) : null}
      {warning ? <Banner tone="warn" role="status">{warning}</Banner> : null}
      {actionError ? <Banner tone="error" role="alert">{actionError}</Banner> : null}
      <div className="nkb-ob-done__actions">
        <Button
          variant="primary"
          size="lg"
          onClick={onEnter}
          loading={acting === 'enter'}
          disabled={acting !== null}
          data-nkb-enter-library=""
        >进入知识库</Button>
        {onOpenConversation ? (
          <Button
            variant="outline"
            size="lg"
            icon={<IconChat size={16} />}
            onClick={onChat}
            loading={acting === 'chat'}
            disabled={acting !== null}
            data-nkb-enable-conversation=""
          >在对话中启用</Button>
        ) : null}
      </div>
    </div>
  )
}

/* ------------------------------- component ------------------------------ */

export function KnowledgeOnboarding(props: KnowledgeOnboardingProps): JSX.Element {
  const { meta, initialIntent, pickDirectory, onFinished, onOpenConversation, compact = false } = props
  const rootPath = rootOf(meta)

  const [stage, setStage] = useState<Stage>(() => (
    initialIntent === 'connect' || initialIntent === 'init' ? 'inspect' : 'welcome'
  ))
  const [intent, setIntent] = useState<Intent>(() => (initialIntent === 'connect' ? 'connect' : 'init'))
  const [inspectPhase, setInspectPhase] = useState<InspectPhase>('choose')
  const [pathInput, setPathInput] = useState<string>(() => (
    initialIntent === 'connect' || initialIntent === 'init' ? rootPath : ''
  ))
  const [inputError, setInputError] = useState<string | null>(null)
  const [picking, setPicking] = useState(false)
  const [inspect, setInspect] = useState<any | null>(null)
  const [inspectError, setInspectError] = useState<string | null>(null)
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null)

  const [copyTarget, setCopyTarget] = useState('')
  const [copyError, setCopyError] = useState<string | null>(null)
  const [copySuggested, setCopySuggested] = useState<string | null>(null)
  const [copying, setCopying] = useState(false)

  const [readOnlyUse, setReadOnlyUse] = useState(false)
  const [mode, setMode] = useState<InitMode>('standard')
  const [runStarting, setRunStarting] = useState(false)
  const [runError, setRunError] = useState<string | null>(null)

  const [jobId, setJobId] = useState<string | null>(null)
  const [job, setJob] = useState<any | null>(null)
  const [lastStage, setLastStage] = useState('')
  const [runNonce, setRunNonce] = useState(0)
  const [logsOpen, setLogsOpen] = useState(false)
  const [pollError, setPollError] = useState<string | null>(null)

  const [finalMeta, setFinalMeta] = useState<any | null>(null)
  const [doneWarning, setDoneWarning] = useState<string | null>(null)
  const [acting, setActing] = useState<'enter' | 'chat' | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const [copyState, setCopyState] = useState<CopyFeedback>(null)

  const aliveRef = useRef(true)
  const seqRef = useRef(0)
  const inspectCtrlRef = useRef<AbortController | null>(null)
  const copyCtrlRef = useRef<AbortController | null>(null)
  const runCtrlRef = useRef<AbortController | null>(null)
  const runBusyRef = useRef(false)
  const runParamsRef = useRef<RunParams | null>(null)
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  /* ------------------------------ clipboard ----------------------------- */

  const handleCopy = async (key: string, text: string) => {
    const ok = await copyTextToClipboard(text)
    if (!aliveRef.current) return
    setCopyState({ key, ok })
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    copyTimerRef.current = setTimeout(() => {
      if (aliveRef.current) setCopyState(null)
    }, 1800)
  }

  /* ------------------------------ inspect flow -------------------------- */

  const resetTransient = () => {
    setInputError(null)
    setInspectError(null)
    setCopiedNotice(null)
    setCopyError(null)
    setCopySuggested(null)
    setCopyTarget('')
    setRunError(null)
    setReadOnlyUse(false)
  }

  const runInspect = async (dataRoot: string, opts: { from?: 'choose' | 'copy'; copiedNotice?: string } = {}) => {
    const from = opts.from ?? 'choose'
    seqRef.current += 1
    const seq = seqRef.current
    try { inspectCtrlRef.current?.abort() } catch { /* ignore */ }
    const ctrl = new AbortController()
    inspectCtrlRef.current = ctrl
    setPathInput(dataRoot)
    setInputError(null)
    setInspectError(null)
    setRunError(null)
    setReadOnlyUse(false)
    setInspectPhase('scanning')
    setStage('inspect')
    if (from === 'copy') {
      setCopiedNotice(opts.copiedNotice ?? null)
    } else {
      setCopiedNotice(null)
      setCopyError(null)
      setCopySuggested(null)
      setCopyTarget('')
    }
    try {
      const result = await api('/bootstrap/inspect', {
        method: 'POST',
        body: { dataRoot },
        signal: ctrl.signal,
        timeoutMs: INSPECT_TIMEOUT_MS,
      })
      if (!aliveRef.current || seq !== seqRef.current) return
      const info: any = result && typeof result === 'object' ? result : {}
      setInspect(info)
      setReadOnlyUse(false)
      const permission = String(info.permission ?? '')
      if (isRestrictedPermission(permission)) {
        setInspectPhase('restricted')
        setMode('index')
        setCopyTarget(typeof info.copyTarget === 'string' ? info.copyTarget : '')
        setCopyError(null)
        setCopySuggested(null)
      } else {
        setMode(defaultModeFor(info, false))
        setInspectPhase('choose')
        setStage('confirm')
      }
    } catch (error) {
      if (!aliveRef.current || seq !== seqRef.current || isAbortError(error)) return
      const message = describeWorkbenchError(error, '检查目录失败，请稍后重试。')
      setInspectError(from === 'copy' ? `复制已完成，但检查新位置失败：${message}` : message)
      setCopiedNotice(null)
      setInspectPhase('choose')
      setStage('inspect')
    }
  }

  const enterChoose = (nextIntent: Intent) => {
    seqRef.current += 1
    try { inspectCtrlRef.current?.abort() } catch { /* ignore */ }
    setIntent(nextIntent)
    setInspect(null)
    resetTransient()
    setMode('standard')
    setInspectPhase('choose')
    setPathInput(rootPath)
    setStage('inspect')
  }

  const backToWelcome = () => {
    seqRef.current += 1
    try { inspectCtrlRef.current?.abort() } catch { /* ignore */ }
    resetTransient()
    setInspectPhase('choose')
    setStage('welcome')
  }

  const handlePick = async () => {
    if (typeof pickDirectory !== 'function' || picking) return
    setPicking(true)
    setInputError(null)
    setInspectError(null)
    try {
      const picked = await pickDirectory()
      if (!aliveRef.current) return
      if (picked === null || picked === undefined) return
      const value = String(picked).trim()
      if (!value) return
      setPathInput(value)
      setPicking(false)
      await runInspect(value, { from: 'choose' })
    } catch (error) {
      if (!aliveRef.current || isAbortError(error)) return
      setInspectError(describeWorkbenchError(error, '无法打开目录选择器，请手动输入目录路径。'))
    } finally {
      if (aliveRef.current) setPicking(false)
    }
  }

  const handleManualInspect = () => {
    if (picking) return
    const value = pathInput.trim()
    if (!value) {
      setInputError('请填写目录路径。')
      return
    }
    setInputError(null)
    void runInspect(value, { from: 'choose' })
  }

  // Re-pick directly from the confirmation screen. The chosen folder is
  // inspected read-only and returns to confirm; without a native picker this
  // falls back to the editable path form instead of doing nothing.
  const handlePickFromConfirm = async () => {
    if (picking || runStarting) return
    if (typeof pickDirectory !== 'function') {
      enterChoose('change')
      return
    }
    setPicking(true)
    setRunError(null)
    try {
      const picked = await pickDirectory()
      if (!aliveRef.current) return
      if (picked === null || picked === undefined) return
      const value = String(picked).trim()
      if (!value) return
      await runInspect(value, { from: 'choose' })
    } catch (error) {
      if (!aliveRef.current || isAbortError(error)) return
      setRunError(describeWorkbenchError(error, '无法打开目录选择器，请返回手动填写目录路径。'))
    } finally {
      if (aliveRef.current) setPicking(false)
    }
  }

  /* ------------------------------ copy import --------------------------- */

  const submitCopyImport = async () => {
    if (copying || !inspect) return
    const source = typeof inspect.root === 'string' ? inspect.root : ''
    if (!source) {
      setCopyError('缺少原目录路径，请重新选择目录。')
      return
    }
    const target = copyTarget.trim()
    if (!target) {
      setCopyError('请填写目标目录路径。')
      return
    }
    if (target === source) {
      setCopyError('目标目录不能与原目录相同，请填写一个新的位置。')
      return
    }
    setCopying(true)
    setCopyError(null)
    setCopySuggested(null)
    try { copyCtrlRef.current?.abort() } catch { /* ignore */ }
    const ctrl = new AbortController()
    copyCtrlRef.current = ctrl
    try {
      const result = await api('/library/copy-import', {
        method: 'POST',
        body: { source, target },
        signal: ctrl.signal,
        timeoutMs: COPY_TIMEOUT_MS,
      })
      if (!aliveRef.current) return
      const copiedCount = typeof result?.copiedFiles === 'number' && Number.isFinite(result.copiedFiles)
        ? result.copiedFiles
        : null
      const nextTarget = typeof result?.target === 'string' && result.target.trim() ? result.target.trim() : target
      const notice = copiedCount !== null
        ? `已复制 ${copiedCount} 个文件到新位置，原目录未被修改。`
        : '已复制到新位置，原目录未被修改。'
      await runInspect(nextTarget, { from: 'copy', copiedNotice: notice })
    } catch (error) {
      if (!aliveRef.current || isAbortError(error)) return
      const message = describeWorkbenchError(error, '复制导入失败，请稍后重试。')
      setCopyError(message)
      if (errorCodeOf(error) === 'TARGET_EXISTS') {
        try {
          const fresh = await api('/bootstrap/inspect', {
            method: 'POST',
            body: { dataRoot: source },
            timeoutMs: INSPECT_TIMEOUT_MS,
          })
          if (!aliveRef.current) return
          const suggestion = fresh && typeof fresh.copyTarget === 'string' && fresh.copyTarget.trim()
            ? fresh.copyTarget.trim()
            : ''
          if (suggestion && suggestion !== target) {
            setCopySuggested(suggestion)
            setCopyTarget(suggestion)
            setCopyError(`${message} 已填入建议目标，可确认或修改后重试。`)
          } else if (suggestion) {
            setCopySuggested(suggestion)
            setCopyError(`${message} 建议目标为 ${suggestion}，请修改目标路径后重试。`)
          } else {
            setCopyError(`${message} 暂未获取到新的建议目标，请手动修改目标路径后重试。`)
          }
        } catch {
          if (aliveRef.current) setCopyError(`${message} 暂未获取到新的建议目标，请手动修改目标路径后重试。`)
        }
      }
    } finally {
      if (aliveRef.current) setCopying(false)
    }
  }

  const reselectDirectory = () => {
    if (copying) return
    setInspect(null)
    setCopyError(null)
    setCopySuggested(null)
    setCopyTarget('')
    setCopiedNotice(null)
    setInspectError(null)
    setInputError(null)
    setInspectPhase('choose')
    setStage('inspect')
  }

  const useReadOnly = () => {
    if (!inspect) return
    setReadOnlyUse(true)
    setMode('index')
    setRunError(null)
    setStage('confirm')
  }

  const backFromConfirm = () => {
    if (runStarting) return
    setRunError(null)
    const permission = String(inspect?.permission ?? '')
    if (inspect && isRestrictedPermission(permission)) {
      setInspectPhase('restricted')
      setStage('inspect')
      if (typeof inspect.copyTarget === 'string' && inspect.copyTarget && !copyTarget) setCopyTarget(inspect.copyTarget)
    } else {
      setInspectPhase('choose')
      setStage('inspect')
    }
  }

  /* -------------------------------- run flow ---------------------------- */

  const startRun = async (params: RunParams) => {
    if (runBusyRef.current) return
    runBusyRef.current = true
    setRunStarting(true)
    setRunError(null)
    setPollError(null)
    setDoneWarning(null)
    setActionError(null)
    setFinalMeta(null)
    setJob(null)
    setJobId(null)
    setLastStage('')
    setLogsOpen(false)
    runParamsRef.current = params
    try { runCtrlRef.current?.abort() } catch { /* ignore */ }
    const ctrl = new AbortController()
    runCtrlRef.current = ctrl
    try {
      const body: any = { dataRoot: params.dataRoot, mode: params.mode }
      if (params.readOnly) body.readOnly = true
      const result = await api('/bootstrap/run', {
        method: 'POST',
        body,
        signal: ctrl.signal,
        timeoutMs: RUN_TIMEOUT_MS,
      })
      if (!aliveRef.current) return
      const id = result && typeof result.jobId === 'string' && result.jobId.trim() ? result.jobId.trim() : ''
      if (!id) {
        setRunError('服务未返回任务编号，请稍后重试。')
        return
      }
      setRunNonce((value) => value + 1)
      setJobId(id)
      setStage('progress')
    } catch (error) {
      if (!aliveRef.current || isAbortError(error)) return
      setRunError(describeWorkbenchError(error, '无法开始任务，请稍后重试。'))
    } finally {
      runBusyRef.current = false
      if (aliveRef.current) setRunStarting(false)
    }
  }

  const submitRun = () => {
    if (!inspect || runStarting) return
    const permission = String(inspect.permission ?? '')
    const readOnly = readOnlyUse || permission === 'readonly'
    const runMode: InitMode = readOnly ? 'index' : mode
    const dataRoot = typeof inspect.root === 'string' && inspect.root.trim() ? inspect.root.trim() : pathInput.trim()
    if (!dataRoot) {
      setRunError('缺少知识库目录路径，请返回重新选择目录。')
      return
    }
    void startRun({ dataRoot, mode: runMode, readOnly })
  }

  const retryRun = () => {
    const params = runParamsRef.current
    if (!params || runStarting) return
    void startRun(params)
  }

  const backToConfirmFromProgress = () => {
    if (runStarting) return
    setStage('confirm')
    setJob(null)
    setJobId(null)
    setPollError(null)
    setRunError(null)
    setLastStage('')
    setLogsOpen(false)
  }

  /* -------------------------------- effects ----------------------------- */

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      seqRef.current += 1
      try { inspectCtrlRef.current?.abort() } catch { /* ignore */ }
      try { copyCtrlRef.current?.abort() } catch { /* ignore */ }
      try { runCtrlRef.current?.abort() } catch { /* ignore */ }
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (stage !== 'progress' || !jobId) return undefined
    let cancelled = false
    let settled = false
    let failures = 0
    let timer: ReturnType<typeof setTimeout> | null = null
    const ctrl = new AbortController()

    const finishWith = async (resultMeta: any) => {
      if (cancelled || settled) return
      settled = true
      let resolved: any = resultMeta && typeof resultMeta === 'object' ? resultMeta : null
      let warning: string | null = null
      if (!resolved) {
        try {
          const fetched = await api('/meta', { signal: ctrl.signal, timeoutMs: JOB_TIMEOUT_MS })
          if (cancelled) return
          resolved = fetched && typeof fetched === 'object' ? fetched : {}
        } catch (error) {
          if (cancelled || isAbortError(error)) return
          warning = `未能读取最终知识库信息：${describeWorkbenchError(error)}`
          resolved = props.meta && typeof props.meta === 'object' ? props.meta : {}
        }
      }
      if (cancelled) return
      setDoneWarning(warning)
      setFinalMeta(resolved)
      setStage('done')
    }

    const poll = async () => {
      if (cancelled || settled) return
      try {
        const next = await api(`/bootstrap/job?id=${encodeURIComponent(jobId)}`, {
          signal: ctrl.signal,
          timeoutMs: JOB_TIMEOUT_MS,
        })
        if (cancelled || settled) return
        failures = 0
        const snapshot = next && typeof next === 'object' ? next : null
        setJob(snapshot)
        const nextStage = String(snapshot?.stage ?? '')
        if ((STAGE_KEYS as readonly string[]).includes(nextStage)) setLastStage(nextStage)
        if (snapshot?.state === 'error') {
          settled = true
          return
        }
        if (snapshot?.state === 'done') {
          await finishWith(snapshot?.result ?? null)
          return
        }
        timer = setTimeout(() => { void poll() }, POLL_MS)
      } catch (error) {
        if (cancelled || settled || isAbortError(error)) return
        failures += 1
        const status = isApiError(error) ? error.status : 0
        if (status === 404 || status === 410 || status === 403 || failures >= 3) {
          settled = true
          setPollError(describeWorkbenchError(error, '读取任务进度失败，请稍后重试。'))
          return
        }
        timer = setTimeout(() => { void poll() }, POLL_MS * 2)
      }
    }

    void poll()
    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
      try { ctrl.abort() } catch { /* ignore */ }
    }
    // The poll loop is keyed by the concrete job; props.meta is only a fallback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, jobId, runNonce])

  /* ------------------------------ finish actions ------------------------ */

  const finish = async (target: 'enter' | 'chat') => {
    if (acting) return
    setActionError(null)
    setActing(target)
    const resultMeta = finalMeta ?? meta ?? {}
    try {
      if (target === 'chat') onOpenConversation?.()
      await onFinished?.(resultMeta)
    } catch (error) {
      if (aliveRef.current) {
        setActionError(error instanceof Error && error.message ? error.message : '操作未完成，请稍后重试。')
      }
    } finally {
      if (aliveRef.current) setActing(null)
    }
  }

  /* --------------------------------- render ----------------------------- */

  const permission = readOnlyUse || String(inspect?.permission ?? '') === 'readonly'
  const jobFailed = stage === 'progress' && job?.state === 'error'
  const progressFail: ProgressFail = stage !== 'progress'
    ? null
    : jobFailed
      ? {
          message: typeof job?.error?.message === 'string' && job.error.message
            ? job.error.message
            : '任务执行失败，请重试。',
          action: humanAction(job?.error?.action),
        }
      : pollError
        ? { message: pollError }
        : runError
          ? { message: runError }
          : null

  let viewStage: 'welcome' | 'choose' | 'scanning' | 'confirm' | 'progress' | 'done' | 'error' = 'welcome'
  if (stage === 'welcome') viewStage = 'welcome'
  else if (stage === 'inspect') viewStage = inspectPhase === 'scanning' ? 'scanning' : 'choose'
  else if (stage === 'confirm') viewStage = 'confirm'
  else if (stage === 'progress') viewStage = progressFail ? 'error' : 'progress'
  else if (stage === 'done') viewStage = 'done'

  const welcomePermission = rootPath
    ? fallbackMetaPermission(meta)
    : { label: '未选择位置', tone: 'neutral' as Tone, summary: '' }
  const restricted = stage === 'inspect' && inspectPhase === 'restricted'
  const noPicker = typeof pickDirectory !== 'function'
  const currentRun = runParamsRef.current

  return (
    <div
      className={`wb-ui nkb-ob ${compact ? 'nkb-ob--compact' : ''} ${viewStage === 'welcome' || viewStage === 'done' ? 'nkb-ob--center' : ''}`.trim()}
      data-nkb-onboarding={viewStage}
      data-nkb-ob-stage={viewStage}
      data-nkb-ob-view={restricted ? 'restricted' : undefined}
      data-nkb-ob-compact={compact ? '' : undefined}
    >
      <div className="nkb-ob__scroll">
        <div className={`nkb-ob__inner ${viewStage === 'welcome' || viewStage === 'done' ? 'nkb-ob__inner--center' : ''}`.trim()}>
          {stage === 'welcome' ? (
            <WelcomeView
              root={rootPath}
              permission={welcomePermission}
              rootLocked={isRootLocked(meta)}
              copyState={copyState}
              onCopy={(key, text) => { void handleCopy(key, text) }}
              onInit={() => enterChoose('init')}
              onConnect={() => enterChoose('connect')}
              onChangeRoot={() => enterChoose('change')}
            />
          ) : null}

          {stage === 'inspect' && inspectPhase === 'choose' && !restricted ? (
            <ChooseView
              intent={intent}
              pathInput={pathInput}
              inputError={inputError}
              inspectError={inspectError}
              picking={picking}
              rootLocked={isRootLocked(meta)}
              currentRoot={rootPath}
              hasPicker={!noPicker}
              onBack={backToWelcome}
              onPick={() => { void handlePick() }}
              onPathChange={(value) => {
                setPathInput(value)
                if (inputError) setInputError(null)
                if (inspectError) setInspectError(null)
              }}
              onSubmit={handleManualInspect}
              onUseCurrent={() => {
                setPathInput(rootPath)
                setInputError(null)
                setInspectError(null)
              }}
            />
          ) : null}

          {stage === 'inspect' && inspectPhase === 'scanning' ? (
            <ScanningView dataRoot={pathInput} />
          ) : null}

          {restricted ? (
            <RestrictedView
              info={inspect}
              copyTarget={copyTarget}
              copyError={copyError}
              copySuggested={copySuggested}
              copying={copying}
              copyState={copyState}
              onCopyTargetChange={(value) => {
                setCopyTarget(value)
                if (copyError) setCopyError(null)
              }}
              onCopy={(key, text) => { void handleCopy(key, text) }}
              onSubmitCopy={() => { void submitCopyImport() }}
              onUseSuggested={() => {
                if (copySuggested) {
                  setCopyTarget(copySuggested)
                  setCopyError(null)
                }
              }}
              onReselect={reselectDirectory}
              onReadOnlyUse={useReadOnly}
            />
          ) : null}

          {stage === 'confirm' && inspect ? (
            <ConfirmView
              info={inspect}
              mode={mode}
              readOnly={permission}
              submitting={runStarting}
              submitError={runError}
              copiedNotice={copiedNotice}
              copyState={copyState}
              onModeChange={(next) => {
                if (!permission) setMode(next)
              }}
              onBack={backFromConfirm}
              onSubmit={submitRun}
              onCopy={(key, text) => { void handleCopy(key, text) }}
              pickingLocation={picking}
              onPickLocation={isRootLocked(meta) ? undefined : () => { void handlePickFromConfirm() }}
            />
          ) : null}

          {stage === 'progress' ? (
            <ProgressView
              job={job}
              lastStage={lastStage}
              readOnly={Boolean(currentRun?.readOnly || readOnlyUse)}
              mode={currentRun?.mode ?? mode}
              logsOpen={logsOpen}
              onToggleLogs={() => setLogsOpen((open) => !open)}
              fail={progressFail}
              retrying={runStarting}
              canRetry={Boolean(runParamsRef.current)}
              onRetry={retryRun}
              onBack={backToConfirmFromProgress}
            />
          ) : null}

          {stage === 'done' ? (
            <DoneView
              info={finalMeta}
              fallbackRoot={typeof inspect?.root === 'string' ? inspect.root : rootPath}
              readOnlyFallback={Boolean(readOnlyUse || inspectionReadOnly(inspect))}
              warning={doneWarning}
              actionError={actionError}
              acting={acting}
              copyState={copyState}
              onCopy={(key, text) => { void handleCopy(key, text) }}
              onEnter={() => { void finish('enter') }}
              onChat={() => { void finish('chat') }}
              onOpenConversation={onOpenConversation}
            />
          ) : null}
        </div>
      </div>
    </div>
  )
}

function inspectionReadOnly(info: any): boolean {
  return String(info?.permission ?? '') === 'readonly'
}
