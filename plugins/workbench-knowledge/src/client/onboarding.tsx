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
import { useEffect, useRef, useState } from 'react'
import { Checkbox, writeClipboard } from '@deepseek-ai/dsh-client-ui-primitives'
import {
  Banner,
  Button,
  Chip,
  Input,
  Pressable,
} from '../../../../shared/workbench-ui/client/ui'
import {
  createApiClient,
  describeWorkbenchError,
  errorCodeOf,
  isAbortError,
  isApiError,
} from '../../../../shared/workbench-ui/client/api'
import {
  STAGE_KEYS,
  defaultModeFor,
  deriveOnboardingViewStage,
  deriveProgressFail,
  examplesEligible,
  inspectionReadOnly,
  isRestrictedPermission,
  isRootLocked,
  modeLabel,
  permissionLabel,
  permissionTone,
  rootOf,
  welcomePermissionOf,
  type CopyFeedback,
  type InitMode,
  type InspectPhase,
  type Intent,
  type RunParams,
  type Stage,
} from './knowledge/onboarding-model'
import {
  IconCheck,
  IconChevronLeft,
  IconFolder,
  IconShield,
  LocationBar,
  StatStripFor,
} from './knowledge/onboarding/shared'
import { DoneView } from './knowledge/onboarding/views/done'
import { ProgressView } from './knowledge/onboarding/views/progress'
import { RestrictedView } from './knowledge/onboarding/views/restricted'
import { ScanningView } from './knowledge/onboarding/views/scanning'
import { WelcomeView } from './knowledge/onboarding/views/welcome'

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

/* -------------------------------- confirm ------------------------------- */

function ConfirmView({
  info,
  mode,
  readOnly,
  showExamples = false,
  includeExamples = false,
  submitting,
  submitError,
  copiedNotice,
  copyState,
  onModeChange,
  onBack,
  onSubmit,
  onCopy,
  onIncludeExamplesChange,
  pickingLocation,
  onPickLocation,
}: {
  info: any
  mode: InitMode
  readOnly: boolean
  showExamples?: boolean
  includeExamples?: boolean
  submitting: boolean
  submitError: string | null
  copiedNotice: string | null
  copyState: CopyFeedback
  onIncludeExamplesChange?: (next: boolean) => void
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

      {showExamples ? (
        <section className="nkb-ob-section" data-nkb-ob-examples="">
          <span className="nkb-check">
            <Checkbox
              checked={includeExamples}
              onChange={(next) => onIncludeExamplesChange?.(next)}
              label="创建示例项目和资料（9 个项目、6 个技能示例）"
              disabled={submitting}
            />
          </span>
          <p className="nkb-ob-hint">在所选的新文件夹中预置一组可立即浏览的演示项目、资料与技能说明；已有内容不会被改动，之后可以正常编辑或删除。</p>
        </section>
      ) : null}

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
  const [includeExamples, setIncludeExamples] = useState(true)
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
    setIncludeExamples(true)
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
      if (params.includeExamples) body.includeExamples = true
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
    const withExamples = examplesEligible(intent, runMode, readOnly) && includeExamples
    const dataRoot = typeof inspect.root === 'string' && inspect.root.trim() ? inspect.root.trim() : pathInput.trim()
    if (!dataRoot) {
      setRunError('缺少知识库目录路径，请返回重新选择目录。')
      return
    }
    void startRun({ dataRoot, mode: runMode, readOnly, includeExamples: withExamples })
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
  const progressFail = deriveProgressFail(stage, job, pollError, runError)
  const viewStage = deriveOnboardingViewStage(stage, inspectPhase, progressFail)
  const welcomePermission = welcomePermissionOf(rootPath, meta)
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
              showExamples={examplesEligible(intent, mode, permission)}
              includeExamples={includeExamples}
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
              onIncludeExamplesChange={(next) => setIncludeExamples(next)}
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
