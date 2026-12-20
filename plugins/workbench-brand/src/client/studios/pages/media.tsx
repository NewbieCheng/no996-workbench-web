/**
 * Media studio pages: 配音工坊 (voice), 数字人 (digital-human), 采集与素材
 * (extension / materials).
 *
 * These are isolated embeddable pages that accept `StudioPageProps` (see
 * `../types.ts`) and reuse `StudioFrame` + the shared studio stylesheet. No
 * real audio synthesis, digital-human rendering, upload/download, scraping or
 * material service is called: the pages show explicit "未连接" states, keep
 * every draft in memory, and never render fake players, waveforms, progress,
 * faces, previews, downloads or uploads.
 *
 * Optional host inputs:
 *   - `voices`: host-verified voice options for 配音工坊 (absent = 无可用音色).
 *   - `avatars`: host-verified likeness options for 数字人 (absent = 无可用形象).
 *   - `onConfirmSelection`: receives only explicitly selected material refs.
 *     Without it, 采集与素材 records the local selection only and says so.
 */
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { StudioFrame } from '../StudioFrame.tsx'
import { getStudioPage } from '../pages.ts'
import type { StudioPageProps, StudioReference } from '../types.ts'
import {
  AVATAR_NOTE_MAX_LENGTH,
  AVATAR_RATIO_MAX_LENGTH,
  AVATAR_REMARK_MAX_LENGTH,
  AVATAR_SEGMENT_HARD_LIMIT,
  AVATAR_SEGMENT_MAX_LENGTH,
  AVATAR_SEGMENTS_MAX,
  AVATAR_RATIOS,
  VOICE_NOTE_MAX_LENGTH,
  VOICE_RATES,
  VOICE_REMARK_MAX_LENGTH,
  VOICE_SCRIPT_HARD_LIMIT,
  VOICE_SCRIPT_MAX_LENGTH,
  VOICE_SPLIT_OPTIONS,
  createAvatarSegment,
  filterMaterialEntries,
  hydrateAvatarDraft,
  hydrateMaterialsDraft,
  hydrateVoiceDraft,
  materialRefKey,
  mediaScopeKey,
  moveAvatarSegment,
  normalizeMaterialRefs,
  normalizeVerifiedOptions,
  pruneMaterialSelection,
  readMediaDraftRaw,
  resolveSelectedMaterials,
  sameSelectionKeys,
  toggleMaterialSelection,
  validateAvatarDraft,
  validateVoiceScript,
  voiceScriptStats,
  writeMediaDraftRaw,
  type AvatarDraftState,
  type AvatarValidationIssue,
  type MaterialsDraftState,
  type MediaVerifiedOption,
  type VoiceDraftState,
} from './media-model.ts'
import { useMediaStyle } from './media-style.ts'

export { MEDIA_STUDIOS_CSS } from './media-style.ts'
export type { AvatarDraftState, AvatarSegment, MaterialsDraftState, MediaVerifiedOption, VoiceDraftState } from './media-model.ts'

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

function projectLabelOf(context?: StudioPageProps['context']): string {
  const name = context?.projectName?.trim()
  if (name) return name
  return context?.projectId ? '已关联项目' : '未选择项目'
}

function focusElementById(id: string): void {
  if (typeof document === 'undefined') return
  const element = document.getElementById(id)
  if (element instanceof HTMLElement) element.focus()
}

function notifyHost(
  actions: StudioPageProps['actions'],
  message: string,
  tone: 'info' | 'success' | 'error',
): void {
  try {
    actions?.notify?.(message, tone)
  } catch {
    // Host toast failures must never break the studio page.
  }
}

const MEMORY_CHIPS = (
  <div className="no996-studio__chips" data-media-chips="">
    <span className="no996-studio__chip no996-studio__chip--warn">仅内存草稿</span>
    <span className="no996-studio__chip">刷新或关闭后丢失</span>
    <span className="no996-studio__chip">未保存到正式数据</span>
  </div>
)

interface DismissibleState {
  readonly kind: 'idle' | 'checked' | 'error'
  readonly message: string
}

const IDLE_STATE: DismissibleState = { kind: 'idle', message: '' }

/* ------------------------------------------------------------------ */
/* 配音工坊 (voice)                                                    */
/* ------------------------------------------------------------------ */

export interface VoiceStudioProps extends StudioPageProps {
  /** Host-verified voice options; absent or empty means 无可用音色. */
  readonly voices?: readonly MediaVerifiedOption[]
}

const VOICE_CONNECTION = {
  connected: false,
  label: '未连接音频合成服务',
  detail:
    '未获得已授权的音频合成能力：不提供试听、波形、进度、下载或保存；稿件、音色说明与参数只保存在本页内存，刷新或关闭后丢失。',
} as const

interface VoiceStudioSessionProps extends VoiceStudioProps {
  readonly scopeKey: string
}

export function VoiceStudio(props: VoiceStudioProps) {
  const scopeKey = mediaScopeKey('voice', props.context)
  return <VoiceStudioSession key={scopeKey} scopeKey={scopeKey} {...props} />
}

function VoiceStudioSession({
  scopeKey,
  context,
  actions,
  injectStyle = true,
  voices: voicesProp,
}: VoiceStudioSessionProps) {
  useMediaStyle(injectStyle)
  const pageDef = getStudioPage('voice')
  const uid = useId()
  const scriptId = `${uid}-script`
  const scriptHintId = `${uid}-script-hint`
  const scriptErrorId = `${uid}-script-error`
  const voiceLabelId = `${uid}-voice-label`
  const voiceNoteId = `${uid}-voice-note`
  const rateId = `${uid}-rate`
  const splitId = `${uid}-split`
  const remarkId = `${uid}-remark`
  const paramsId = `${uid}-params`
  const submitReasonId = `${uid}-submit-reason`

  const voices = useMemo(() => normalizeVerifiedOptions(voicesProp), [voicesProp])
  const [local, setLocal] = useState<VoiceDraftState>(() =>
    hydrateVoiceDraft(readMediaDraftRaw(scopeKey), voices),
  )
  const localRef = useRef(local)
  localRef.current = local

  const mutateLocal = useCallback(
    (updater: (previous: VoiceDraftState) => VoiceDraftState): VoiceDraftState => {
      const next = updater(localRef.current)
      const cloned: VoiceDraftState = {
        script: typeof next.script === 'string' ? next.script.slice(0, VOICE_SCRIPT_HARD_LIMIT) : '',
        voiceId: typeof next.voiceId === 'string' ? next.voiceId : '',
        voiceNote:
          typeof next.voiceNote === 'string' ? next.voiceNote.slice(0, VOICE_NOTE_MAX_LENGTH) : '',
        rate: typeof next.rate === 'string' ? next.rate : '1',
        split: typeof next.split === 'string' ? next.split : 'paragraph',
        remark: typeof next.remark === 'string' ? next.remark.slice(0, VOICE_REMARK_MAX_LENGTH) : '',
      }
      localRef.current = cloned
      setLocal(cloned)
      writeMediaDraftRaw(scopeKey, cloned)
      return cloned
    },
    [scopeKey],
  )

  useEffect(() => {
    return () => {
      writeMediaDraftRaw(scopeKey, localRef.current)
    }
  }, [scopeKey])

  const [paramsOpen, setParamsOpen] = useState(false)
  const [errors, setErrors] = useState<{ readonly script?: string }>({})
  const [formAlert, setFormAlert] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [checkResult, setCheckResult] = useState<DismissibleState>(IDLE_STATE)

  const scriptRef = useRef<HTMLTextAreaElement | null>(null)
  const primaryRef = useRef<HTMLButtonElement | null>(null)
  const paramsToggleRef = useRef<HTMLButtonElement | null>(null)

  // If the host revokes/removes the selected voice, drop only that choice.
  useEffect(() => {
    const current = localRef.current
    if (current.voiceId && !voices.some((voice) => voice.id === current.voiceId)) {
      mutateLocal((previous) =>
        previous.voiceId === current.voiceId ? { ...previous, voiceId: '' } : previous,
      )
      setNotice('所选音色已不在可用列表中，已取消选择；稿件、手写说明与其它参数已保留。')
    }
  }, [voices, mutateLocal])

  const selectedVoice = voices.find((voice) => voice.id === local.voiceId) ?? null
  const stats = voiceScriptStats(local.script)
  const overLimit = stats.chars > VOICE_SCRIPT_MAX_LENGTH
  const scriptError = overLimit
    ? `稿件共 ${stats.chars} 字，超过 ${VOICE_SCRIPT_MAX_LENGTH} 字上限，请精简后再检查；稿件内容已保留。`
    : (errors.script ?? null)
  const scriptInvalid = Boolean(scriptError)

  const clearCheck = (): void => {
    setFormAlert(null)
    setCheckResult((previous) => (previous.kind === 'idle' ? previous : IDLE_STATE))
  }

  const updateScript = (value: string): void => {
    setErrors((previous) => (previous.script ? {} : previous))
    clearCheck()
    mutateLocal((previous) => ({ ...previous, script: value }))
  }

  const updateVoiceId = (voiceId: string): void => {
    clearCheck()
    setNotice(null)
    mutateLocal((previous) => ({ ...previous, voiceId }))
  }

  const handleCheck = (): void => {
    const script = localRef.current.script
    const error = validateVoiceScript(script)
    if (error) {
      setErrors({ script: error })
      setFormAlert(error)
      setCheckResult({ kind: 'error', message: error })
      scriptRef.current?.focus()
      return
    }
    setErrors({})
    setFormAlert(null)
    const currentStats = voiceScriptStats(script)
    const voice = voices.find((item) => item.id === localRef.current.voiceId) ?? null
    setCheckResult({
      kind: 'checked',
      message: `本地检查通过：稿件 ${currentStats.chars} 字、约 ${currentStats.paragraphs} 段${voice ? `；已选音色「${voice.label}」仅作本页引用` : '；未选择可用音色'}；语速 ${localRef.current.rate}× 仅作草稿参数。未连接音频合成服务，未提交、未合成、未试听。`,
    })
  }

  const dismissCheck = (): void => {
    setCheckResult(IDLE_STATE)
    setNotice(null)
    primaryRef.current?.focus()
  }

  const handleRootKeyDown = (event: ReactKeyboardEvent<HTMLElement>): void => {
    if (event.key !== 'Escape' || event.defaultPrevented) return
    if (paramsOpen) {
      event.preventDefault()
      setParamsOpen(false)
      paramsToggleRef.current?.focus()
      return
    }
    if (checkResult.kind !== 'idle' || formAlert || notice) {
      event.preventDefault()
      setCheckResult(IDLE_STATE)
      setFormAlert(null)
      setErrors({})
      setNotice(null)
      primaryRef.current?.focus()
    }
  }

  return (
    <StudioFrame
      page={pageDef}
      connection={VOICE_CONNECTION}
      projectLabel={projectLabelOf(context)}
      projectId={context?.projectId ?? ''}
      spaceId={context?.spaceId ?? ''}
      onBack={actions?.onBack}
      onKeyDown={handleRootKeyDown}
      injectStyle={injectStyle}
    >
      <div className="no996-studio__layout" data-media-layout="voice">
        <section className="no996-studio__card" aria-labelledby={`${uid}-paper-title`} data-media-card="voice-paper">
          <div className="no996-studio__cardHead">
            <h2 id={`${uid}-paper-title`}>稿纸</h2>
            <p>把要配音的文字写在这里，支持换行分段。稿件只保存在本页内存，刷新或关闭后丢失，不会上传或提交到任何服务。</p>
          </div>
          <div className="no996-studio__field">
            <div className="no996-studio__labelRow">
              <label className="no996-studio__label" htmlFor={scriptId}>
                配音稿件
                <span className="no996-studio__req">必填</span>
              </label>
              <span
                className={`no996-media__counter${overLimit ? ' is-over' : ''}`}
                data-media-voice-counter=""
              >
                {stats.chars} / {VOICE_SCRIPT_MAX_LENGTH} 字
              </span>
            </div>
            <textarea
              ref={scriptRef}
              id={scriptId}
              className="no996-studio__textarea no996-media__paper"
              data-media-voice-script=""
              value={local.script}
              rows={12}
              maxLength={VOICE_SCRIPT_HARD_LIMIT}
              placeholder="例如：各位好，今天想和你分享一件小事……"
              aria-invalid={scriptInvalid ? 'true' : undefined}
              aria-describedby={scriptError ? `${scriptHintId} ${scriptErrorId}` : scriptHintId}
              onChange={(event) => updateScript(event.target.value)}
            />
            <p id={scriptHintId} className="no996-studio__hint">
              超过 {VOICE_SCRIPT_MAX_LENGTH} 字时会提示精简，但不会清空你已经写下的内容。稿件只在本页使用。
            </p>
            {scriptError ? (
              <p id={scriptErrorId} className="no996-studio__fieldError" role="alert" data-media-voice-script-error="">
                {scriptError}
              </p>
            ) : null}
          </div>
          {MEMORY_CHIPS}
        </section>

        <div className="no996-media__column">
          <section className="no996-studio__card" aria-labelledby={`${uid}-voice-title`} data-media-card="voice-options">
            <div className="no996-studio__cardHead">
              <h2 id={`${uid}-voice-title`}>音色与语速</h2>
              <p>只列出宿主明确提供的可用音色；没有可用音色时只提供手写音色说明（仅本地备注，不会提交或绑定真实音色）。</p>
            </div>

            <div className="no996-studio__field" role="radiogroup" aria-labelledby={voiceLabelId} data-media-voice-group="">
              <span className="no996-studio__label" id={voiceLabelId}>
                音色
                <span className="no996-studio__optional">可选 · 仅宿主提供的可核对音色</span>
              </span>
              {voices.length > 0 ? (
                <ul className="no996-media__options" data-media-voices="">
                  {voices.map((voice) => (
                    <li key={voice.id}>
                      <label className="no996-media__option">
                        <input
                          type="radio"
                          className="no996-media__optionCheck"
                          name={`${uid}-voice-choice`}
                          value={voice.id}
                          checked={local.voiceId === voice.id}
                          data-media-voice-option={voice.id}
                          onChange={() => updateVoiceId(voice.id)}
                        />
                        <span className="no996-media__optionBody">
                          <strong>{voice.label}</strong>
                          <span className="no996-media__tagRow">
                            <span className="no996-media__tag">来源：{voice.source ?? '宿主未标注'}</span>
                            <span className="no996-media__tag">ID：{voice.id}</span>
                            {voice.hint ? (
                              <span className="no996-media__tag">说明：{voice.hint}</span>
                            ) : null}
                          </span>
                        </span>
                      </label>
                    </li>
                  ))}
                  <li>
                    <label className="no996-media__option">
                      <input
                        type="radio"
                        className="no996-media__optionCheck"
                        name={`${uid}-voice-choice`}
                        value=""
                        checked={local.voiceId === ''}
                        data-media-voice-option=""
                        onChange={() => updateVoiceId('')}
                      />
                      <span className="no996-media__optionBody">
                        <strong>不指定可用音色</strong>
                        <small>只保留手写音色说明与本页参数。</small>
                      </span>
                    </label>
                  </li>
                </ul>
              ) : (
                <div className="no996-studio__empty" data-media-voice-empty="">
                  <strong>无可用音色</strong>
                  <p>当前未提供可核对的可用音色。本页不会展示示例音色、不会假装试听；可以在下方手写音色说明（仅本地备注）。</p>
                </div>
              )}
              {selectedVoice ? (
                <div className="no996-studio__refChip" data-media-voice-selected={selectedVoice.id}>
                  <span>
                    已选音色：{selectedVoice.label}
                    {selectedVoice.source ? `（来源：${selectedVoice.source}）` : ''}
                  </span>
                  <button
                    type="button"
                    className="no996-studio__chipBtn"
                    data-media-voice-clear=""
                    onClick={() => updateVoiceId('')}
                  >
                    取消选择
                  </button>
                </div>
              ) : null}
            </div>

            {notice ? (
              <p className="no996-studio__notice" role="status" aria-live="polite" data-media-voice-notice="">
                <span>{notice}</span>
                <button type="button" className="no996-studio__noticeBtn" onClick={() => setNotice(null)}>
                  知道了
                </button>
              </p>
            ) : null}

            <div className="no996-studio__field">
              <label className="no996-studio__label" htmlFor={voiceNoteId}>
                手写音色说明
                <span className="no996-studio__optional">仅本地备注，不提交</span>
              </label>
              <input
                id={voiceNoteId}
                className="no996-studio__input"
                type="text"
                data-media-voice-note=""
                value={local.voiceNote}
                maxLength={VOICE_NOTE_MAX_LENGTH}
                placeholder="例如：温和、偏慢、略带笑意"
                onChange={(event) => {
                  clearCheck()
                  mutateLocal((previous) => ({ ...previous, voiceNote: event.target.value }))
                }}
              />
              <p className="no996-studio__hint">
                只写给你自己看；不会绑定真实音色、不会提交给任何服务，也不会用于合成。
              </p>
            </div>

            <div className="no996-studio__field">
              <label className="no996-studio__label" htmlFor={rateId}>
                语速
                <span className="no996-studio__optional">本地参数（未应用）</span>
              </label>
              <select
                id={rateId}
                className="no996-studio__select"
                data-media-voice-rate=""
                value={local.rate}
                onChange={(event) => {
                  clearCheck()
                  mutateLocal((previous) => ({ ...previous, rate: event.target.value }))
                }}
              >
                {VOICE_RATES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="no996-studio__secondary">
              <button
                ref={paramsToggleRef}
                type="button"
                className="no996-studio__disclosure"
                aria-expanded={paramsOpen}
                aria-controls={paramsId}
                data-media-voice-disclosure=""
                onClick={() => setParamsOpen((open) => !open)}
              >
                <span className="no996-studio__disclosureText">
                  <span>次要参数</span>
                  <small>分段方式与备注（仅本地草稿）</small>
                </span>
                <span className="no996-studio__chev" aria-hidden="true">
                  {paramsOpen ? '−' : '+'}
                </span>
              </button>
              <div
                id={paramsId}
                className="no996-studio__params"
                data-media-voice-params=""
                hidden={!paramsOpen}
              >
                <div className="no996-studio__paramGrid">
                  <div className="no996-studio__field">
                    <label className="no996-studio__label" htmlFor={splitId}>
                      分段方式
                    </label>
                    <select
                      id={splitId}
                      className="no996-studio__select"
                      data-media-voice-split=""
                      value={local.split}
                      onChange={(event) => {
                        clearCheck()
                        mutateLocal((previous) => ({ ...previous, split: event.target.value }))
                      }}
                    >
                      {VOICE_SPLIT_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="no996-studio__field">
                    <label className="no996-studio__label" htmlFor={remarkId}>
                      备注
                    </label>
                    <input
                      id={remarkId}
                      className="no996-studio__input"
                      type="text"
                      data-media-voice-remark=""
                      value={local.remark}
                      maxLength={VOICE_REMARK_MAX_LENGTH}
                      placeholder="写给自己看的备注（不提交）"
                      onChange={(event) => {
                        clearCheck()
                        mutateLocal((previous) => ({ ...previous, remark: event.target.value }))
                      }}
                    />
                  </div>
                </div>
                <p className="no996-studio__hint">
                  分段方式与备注只是本地草稿参数，不会提交给任何音频服务，也不会改动稿件内容。
                </p>
              </div>
            </div>
          </section>

          <section className="no996-studio__card" aria-labelledby={`${uid}-action-title`} data-media-card="voice-action">
            <div className="no996-media__stack">
              <div className="no996-studio__cardHead" style={{ marginBottom: 0 }}>
                <h2 id={`${uid}-action-title`}>本地检查与合成</h2>
                <p>音频合成服务未连接：这里只检查稿件并保留草稿，不显示试听、波形、进度或下载。</p>
              </div>
              <div
                className={`no996-studio__state${
                  checkResult.kind === 'error'
                    ? ' is-unavailable'
                    : checkResult.kind === 'idle'
                      ? ' is-disconnected'
                      : ''
                }`}
                role={checkResult.kind === 'error' ? 'alert' : 'status'}
                aria-live="polite"
                data-media-voice-state={checkResult.kind}
              >
                <span>
                  {checkResult.message ||
                    '未连接音频合成服务：不能合成、试听、下载或保存到项目；稿纸、音色说明与参数只保存在本页内存。'}
                </span>
              </div>
              {checkResult.kind !== 'idle' ? (
                <div className="no996-media__emptyActions">
                  <button
                    type="button"
                    className="no996-studio__btn no996-studio__btn--small no996-studio__btn--ghost"
                    data-media-voice-dismiss=""
                    onClick={dismissCheck}
                  >
                    知道了
                  </button>
                </div>
              ) : null}
              {formAlert ? (
                <p className="no996-studio__alert" role="alert" data-media-voice-form-error="">
                  {formAlert}
                </p>
              ) : null}
              <div className="no996-studio__actions" data-media-voice-actions="">
                <button
                  ref={primaryRef}
                  type="button"
                  className="no996-studio__btn no996-studio__btn--primary"
                  data-media-voice-check=""
                  onClick={handleCheck}
                >
                  检查稿件
                </button>
                <button
                  type="button"
                  className="no996-studio__btn"
                  data-media-voice-submit=""
                  disabled
                  aria-describedby={submitReasonId}
                >
                  合成语音（未连接）
                </button>
              </div>
              <p id={submitReasonId} className="no996-studio__hint" data-media-voice-submit-reason="">
                未连接音频合成服务：不会提交、不会播放试听、不会生成波形或下载文件，也不会保存到项目。
              </p>
            </div>
          </section>
        </div>
      </div>
    </StudioFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 数字人 (digital-human)                                              */
/* ------------------------------------------------------------------ */

export interface DigitalHumanStudioProps extends StudioPageProps {
  /** Host-verified likeness options with usage rights; absent means 无可用形象. */
  readonly avatars?: readonly MediaVerifiedOption[]
}

const AVATAR_CONNECTION = {
  connected: false,
  label: '未连接数字人服务',
  detail:
    '未获得形象授权与渲染通道：不上传人脸或声音、不渲染预览、不生成视频；只整理形象说明与分段稿，草稿仅保存在本页内存，刷新或关闭后丢失。',
} as const

interface DigitalHumanSessionProps extends DigitalHumanStudioProps {
  readonly scopeKey: string
}

export function DigitalHumanStudio(props: DigitalHumanStudioProps) {
  const scopeKey = mediaScopeKey('digital-human', props.context)
  return <DigitalHumanSession key={scopeKey} scopeKey={scopeKey} {...props} />
}

function DigitalHumanSession({
  scopeKey,
  context,
  actions,
  injectStyle = true,
  avatars: avatarsProp,
}: DigitalHumanSessionProps) {
  useMediaStyle(injectStyle)
  const pageDef = getStudioPage('digital-human')
  const uid = useId()
  const avatarGroupLabelId = `${uid}-avatar-label`
  const avatarNoteId = `${uid}-avatar-note`
  const segmentsTitleId = `${uid}-segments-title`
  const issuesId = `${uid}-issues`
  const paramsId = `${uid}-params`
  const ratioId = `${uid}-ratio`
  const remarkId = `${uid}-remark`
  const renderReasonId = `${uid}-render-reason`
  const segmentDomId = (segmentId: string): string => `${uid}-segment-${segmentId}`

  const avatars = useMemo(() => normalizeVerifiedOptions(avatarsProp), [avatarsProp])
  const [local, setLocal] = useState<AvatarDraftState>(() =>
    hydrateAvatarDraft(readMediaDraftRaw(scopeKey), avatars),
  )
  const localRef = useRef(local)
  localRef.current = local

  const mutateLocal = useCallback(
    (updater: (previous: AvatarDraftState) => AvatarDraftState): AvatarDraftState => {
      const next = updater(localRef.current)
      const cloned: AvatarDraftState = {
        avatarId: typeof next.avatarId === 'string' ? next.avatarId : '',
        avatarNote:
          typeof next.avatarNote === 'string' ? next.avatarNote.slice(0, AVATAR_NOTE_MAX_LENGTH) : '',
        segments: next.segments.slice(0, AVATAR_SEGMENTS_MAX).map((segment) => ({
          id: segment.id,
          text: typeof segment.text === 'string' ? segment.text.slice(0, AVATAR_SEGMENT_HARD_LIMIT) : '',
        })),
        ratio: typeof next.ratio === 'string' ? next.ratio.slice(0, AVATAR_RATIO_MAX_LENGTH) : 'portrait',
        remark: typeof next.remark === 'string' ? next.remark.slice(0, AVATAR_REMARK_MAX_LENGTH) : '',
      }
      localRef.current = cloned
      setLocal(cloned)
      writeMediaDraftRaw(scopeKey, cloned)
      return cloned
    },
    [scopeKey],
  )

  useEffect(() => {
    return () => {
      writeMediaDraftRaw(scopeKey, localRef.current)
    }
  }, [scopeKey])

  const [paramsOpen, setParamsOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [issues, setIssues] = useState<AvatarValidationIssue[]>([])
  const [checkResult, setCheckResult] = useState<DismissibleState>(IDLE_STATE)

  const primaryRef = useRef<HTMLButtonElement | null>(null)
  const paramsToggleRef = useRef<HTMLButtonElement | null>(null)
  const addSegmentRef = useRef<HTMLButtonElement | null>(null)
  const pendingFocusRef = useRef<string | null>(null)
  const focusAddRef = useRef(false)

  useEffect(() => {
    if (typeof document === 'undefined') return
    if (pendingFocusRef.current) {
      const target = document.getElementById(segmentDomId(pendingFocusRef.current))
      pendingFocusRef.current = null
      if (target instanceof HTMLElement) {
        target.focus()
        return
      }
    }
    if (focusAddRef.current) {
      focusAddRef.current = false
      addSegmentRef.current?.focus()
    }
  })

  // If the host removes/revokes the chosen likeness, clear only that choice.
  useEffect(() => {
    const current = localRef.current
    if (current.avatarId && !avatars.some((avatar) => avatar.id === current.avatarId)) {
      mutateLocal((previous) =>
        previous.avatarId === current.avatarId ? { ...previous, avatarId: '' } : previous,
      )
      setNotice('所选形象已不在可用列表中，已撤销选择；分段稿与手写说明已保留。')
    }
  }, [avatars, mutateLocal])

  const selectedAvatar = avatars.find((avatar) => avatar.id === local.avatarId) ?? null
  const totalChars = local.segments.reduce((sum, segment) => sum + segment.text.trim().length, 0)
  const issueBySegment = useMemo(() => {
    const map = new Map<string, AvatarValidationIssue>()
    for (const issue of issues) {
      if (issue.segmentId && !map.has(issue.segmentId)) map.set(issue.segmentId, issue)
    }
    return map
  }, [issues])

  const resetCheck = (): void => {
    if (checkResult.kind !== 'idle') setCheckResult(IDLE_STATE)
    if (issues.length > 0) setIssues([])
  }

  const updateAvatarId = (avatarId: string): void => {
    resetCheck()
    setNotice(null)
    mutateLocal((previous) => ({ ...previous, avatarId }))
  }

  const handleAddSegment = (): void => {
    if (localRef.current.segments.length >= AVATAR_SEGMENTS_MAX) {
      setNotice(`最多添加 ${AVATAR_SEGMENTS_MAX} 段口播稿，请先合并或删除不需要的分段。`)
      return
    }
    const segment = createAvatarSegment()
    pendingFocusRef.current = segment.id
    resetCheck()
    setNotice(null)
    mutateLocal((previous) => ({ ...previous, segments: [...previous.segments, segment] }))
  }

  const handleMoveSegment = (index: number, direction: -1 | 1): void => {
    const current = localRef.current.segments
    const target = index + direction
    if (index < 0 || index >= current.length || target < 0 || target >= current.length) return
    const moved = current[index]
    mutateLocal((previous) => ({
      ...previous,
      segments: moveAvatarSegment(previous.segments, index, direction),
    }))
    pendingFocusRef.current = moved.id
    resetCheck()
    setNotice(
      `已将第 ${index + 1} 段${direction < 0 ? '上移' : '下移'}到第 ${target + 1} 段；分段稿仅保存在本页内存。`,
    )
  }

  const handleRemoveSegment = (segmentId: string): void => {
    const current = localRef.current.segments
    const index = current.findIndex((segment) => segment.id === segmentId)
    if (index < 0) return
    const remaining = current.filter((segment) => segment.id !== segmentId)
    const nextFocus = remaining[index] ?? remaining[index - 1] ?? null
    if (nextFocus) pendingFocusRef.current = nextFocus.id
    else focusAddRef.current = true
    resetCheck()
    mutateLocal((previous) => ({
      ...previous,
      segments: previous.segments.filter((segment) => segment.id !== segmentId),
    }))
    setNotice(`已删除第 ${index + 1} 段；其余分段顺序保持不变。`)
  }

  const handleCheck = (): void => {
    const draft = localRef.current
    const found = validateAvatarDraft(draft)
    setIssues(found)
    if (found.length > 0) {
      const message = `检查未通过：发现 ${found.length} 个问题，分段稿已保留；修正后可重新检查。`
      setCheckResult({ kind: 'error', message })
      const firstWithSegment = found.find((issue) => issue.segmentId)
      if (firstWithSegment?.segmentId) {
        focusElementById(segmentDomId(firstWithSegment.segmentId))
      } else if (found.some((issue) => issue.kind === 'empty-list')) {
        addSegmentRef.current?.focus()
      }
      return
    }
    const total = draft.segments.reduce((sum, segment) => sum + segment.text.trim().length, 0)
    const avatar = avatars.find((item) => item.id === draft.avatarId) ?? null
    setCheckResult({
      kind: 'checked',
      message: `本地稿件检查通过：${draft.segments.length} 段，共 ${total} 字${avatar ? `；已选形象「${avatar.label}」仅作本页引用` : '；未选择可用形象'}。未连接数字人渲染服务：未上传、未渲染、未生成视频；分段稿与本页参数已保留。`,
    })
  }

  const dismissCheck = (): void => {
    setCheckResult(IDLE_STATE)
    setNotice(null)
    primaryRef.current?.focus()
  }

  const handleRootKeyDown = (event: ReactKeyboardEvent<HTMLElement>): void => {
    if (event.key !== 'Escape' || event.defaultPrevented) return
    if (paramsOpen) {
      event.preventDefault()
      setParamsOpen(false)
      paramsToggleRef.current?.focus()
      return
    }
    if (checkResult.kind !== 'idle' || notice || issues.length > 0) {
      event.preventDefault()
      setCheckResult(IDLE_STATE)
      setIssues([])
      setNotice(null)
      primaryRef.current?.focus()
    }
  }

  return (
    <StudioFrame
      page={pageDef}
      connection={AVATAR_CONNECTION}
      projectLabel={projectLabelOf(context)}
      projectId={context?.projectId ?? ''}
      spaceId={context?.spaceId ?? ''}
      onBack={actions?.onBack}
      onKeyDown={handleRootKeyDown}
      injectStyle={injectStyle}
    >
      <div className="no996-studio__layout" data-media-layout="digital-human">
        <section className="no996-studio__card" aria-labelledby={`${uid}-avatar-title`} data-media-card="avatar-options">
          <div className="no996-studio__cardHead">
            <h2 id={`${uid}-avatar-title`}>形象选择</h2>
            <p>只列出宿主明确提供的可用形象及其来源/授权说明；未选择可用形象时不上传、不复刻、不渲染。本页不显示示例人脸或预览画面。</p>
          </div>

          <div className="no996-studio__field" role="radiogroup" aria-labelledby={avatarGroupLabelId} data-media-avatar-group="">
            <span className="no996-studio__label" id={avatarGroupLabelId}>
              可用形象
              <span className="no996-studio__optional">可选 · 仅宿主提供的可核对形象</span>
            </span>
            {avatars.length > 0 ? (
              <ul className="no996-media__options" data-media-avatars="">
                {avatars.map((avatar) => (
                  <li key={avatar.id}>
                    <label className="no996-media__option">
                      <input
                        type="radio"
                        className="no996-media__optionCheck"
                        name={`${uid}-avatar-choice`}
                        value={avatar.id}
                        checked={local.avatarId === avatar.id}
                        data-media-avatar-option={avatar.id}
                        onChange={() => updateAvatarId(avatar.id)}
                      />
                      <span className="no996-media__optionBody">
                        <strong>{avatar.label}</strong>
                        <span className="no996-media__tagRow">
                          <span className="no996-media__tag">来源：{avatar.source ?? '宿主未标注'}</span>
                          <span className="no996-media__tag">ID：{avatar.id}</span>
                          {avatar.hint ? (
                            <span className="no996-media__tag">授权/说明：{avatar.hint}</span>
                          ) : null}
                        </span>
                      </span>
                    </label>
                  </li>
                ))}
                <li>
                  <label className="no996-media__option">
                    <input
                      type="radio"
                      className="no996-media__optionCheck"
                      name={`${uid}-avatar-choice`}
                      value=""
                      checked={local.avatarId === ''}
                      data-media-avatar-option=""
                      onChange={() => updateAvatarId('')}
                    />
                    <span className="no996-media__optionBody">
                      <strong>不指定可用形象</strong>
                      <small>只保留手写形象说明，不绑定任何形象。</small>
                    </span>
                  </label>
                </li>
              </ul>
            ) : (
              <div className="no996-studio__empty" data-media-avatar-empty="">
                <strong>无可用形象</strong>
                <p>当前未提供有使用权的可用形象。本页不会上传人脸或声音、不会显示示例人脸/预览；可以在下方手写形象说明（仅本地备注）。</p>
              </div>
            )}
            {selectedAvatar ? (
              <div className="no996-studio__refChip" data-media-avatar-selected={selectedAvatar.id}>
                <span>
                  已选形象：{selectedAvatar.label}
                  {selectedAvatar.source ? `（来源：${selectedAvatar.source}）` : ''}
                </span>
                <button
                  type="button"
                  className="no996-studio__chipBtn"
                  data-media-avatar-clear=""
                  onClick={() => {
                    updateAvatarId('')
                    setNotice('已撤销形象选择；分段稿与手写说明已保留。')
                  }}
                >
                  撤销选择
                </button>
              </div>
            ) : null}
          </div>

          {notice ? (
            <p className="no996-studio__notice" role="status" aria-live="polite" data-media-avatar-notice="">
              <span>{notice}</span>
              <button type="button" className="no996-studio__noticeBtn" onClick={() => setNotice(null)}>
                知道了
              </button>
            </p>
          ) : null}

          <div className="no996-studio__field">
            <label className="no996-studio__label" htmlFor={avatarNoteId}>
              手写形象说明
              <span className="no996-studio__optional">仅本地备注，不提交、不复刻</span>
            </label>
            <input
              id={avatarNoteId}
              className="no996-studio__input"
              type="text"
              data-media-avatar-note=""
              value={local.avatarNote}
              maxLength={AVATAR_NOTE_MAX_LENGTH}
              placeholder="例如：短发、浅色衬衫、坐在桌前平视镜头"
              onChange={(event) => {
                resetCheck()
                mutateLocal((previous) => ({ ...previous, avatarNote: event.target.value }))
              }}
            />
            <p className="no996-studio__hint">
              只写给你自己看；不会作为人脸/声音素材上传，也不会被渲染成形象或视频。
            </p>
          </div>
        </section>

        <div className="no996-media__column">
          <section className="no996-studio__card" aria-labelledby={segmentsTitleId} data-media-card="avatar-segments">
            <div className="no996-studio__cardHead">
              <h2 id={segmentsTitleId}>分段口播稿</h2>
              <p>每段独立编辑，可上移/下移调整顺序。分段稿只保存在本页内存，刷新或关闭后丢失。</p>
            </div>
            {MEMORY_CHIPS}

            <div className="no996-studio__field" style={{ marginTop: 10 }}>
              <div className="no996-studio__labelRow">
                <span className="no996-studio__label">
                  分段稿件
                  <span className="no996-studio__optional">
                    {local.segments.length} 段 · 共 {totalChars} 字 · 单段上限 {AVATAR_SEGMENT_MAX_LENGTH} 字
                  </span>
                </span>
                <button
                  ref={addSegmentRef}
                  type="button"
                  className="no996-studio__btn no996-studio__btn--small"
                  data-media-avatar-add=""
                  disabled={local.segments.length >= AVATAR_SEGMENTS_MAX}
                  onClick={handleAddSegment}
                >
                  添加分段
                </button>
              </div>

              {local.segments.length === 0 ? (
                <div className="no996-studio__empty" data-media-avatar-segments-empty="">
                  <strong>还没有分段稿</strong>
                  <p>点击「添加分段」写下第一段口播内容；在添加之前不会检查或渲染任何内容。</p>
                </div>
              ) : (
                <ol className="no996-media__segments" data-media-avatar-segments="">
                  {local.segments.map((segment, index) => {
                    const issue = issueBySegment.get(segment.id)
                    const overLimit = segment.text.length > AVATAR_SEGMENT_MAX_LENGTH
                    return (
                      <li
                        key={segment.id}
                        className="no996-media__segment"
                        data-media-avatar-segment={segment.id}
                      >
                        <div className="no996-media__segmentHead">
                          <label className="no996-media__segmentTitle" htmlFor={segmentDomId(segment.id)}>
                            分段 {index + 1}
                          </label>
                          <div className="no996-media__segmentActions">
                            <button
                              type="button"
                              className="no996-studio__btn no996-studio__btn--small no996-studio__btn--ghost"
                              data-media-avatar-move-up={segment.id}
                              aria-label={`上移分段 ${index + 1}`}
                              disabled={index === 0}
                              onClick={() => handleMoveSegment(index, -1)}
                            >
                              上移
                            </button>
                            <button
                              type="button"
                              className="no996-studio__btn no996-studio__btn--small no996-studio__btn--ghost"
                              data-media-avatar-move-down={segment.id}
                              aria-label={`下移分段 ${index + 1}`}
                              disabled={index === local.segments.length - 1}
                              onClick={() => handleMoveSegment(index, 1)}
                            >
                              下移
                            </button>
                            <button
                              type="button"
                              className="no996-studio__btn no996-studio__btn--small no996-studio__btn--ghost"
                              data-media-avatar-remove={segment.id}
                              aria-label={`删除分段 ${index + 1}`}
                              onClick={() => handleRemoveSegment(segment.id)}
                            >
                              删除
                            </button>
                          </div>
                        </div>
                        <textarea
                          id={segmentDomId(segment.id)}
                          className="no996-studio__textarea"
                          data-media-avatar-segment-text={segment.id}
                          value={segment.text}
                          rows={3}
                          maxLength={AVATAR_SEGMENT_HARD_LIMIT}
                          placeholder="写下这一段的口播内容…"
                          aria-invalid={issue || overLimit ? 'true' : undefined}
                          aria-describedby={issue ? issuesId : undefined}
                          onChange={(event) => {
                            const value = event.target.value
                            resetCheck()
                            mutateLocal((previous) => ({
                              ...previous,
                              segments: previous.segments.map((entry) =>
                                entry.id === segment.id ? { ...entry, text: value } : entry,
                              ),
                            }))
                          }}
                        />
                        <span
                          className={`no996-media__counter${overLimit ? ' is-over' : ''}`}
                          data-media-avatar-segment-count={segment.id}
                        >
                          {segment.text.length} / {AVATAR_SEGMENT_MAX_LENGTH} 字
                        </span>
                      </li>
                    )
                  })}
                </ol>
              )}
            </div>

            <div className="no996-studio__secondary" style={{ marginTop: 10 }}>
              <button
                ref={paramsToggleRef}
                type="button"
                className="no996-studio__disclosure"
                aria-expanded={paramsOpen}
                aria-controls={paramsId}
                data-media-avatar-disclosure=""
                onClick={() => setParamsOpen((open) => !open)}
              >
                <span className="no996-studio__disclosureText">
                  <span>次要参数</span>
                  <small>画幅与备注（仅本地草稿偏好）</small>
                </span>
                <span className="no996-studio__chev" aria-hidden="true">
                  {paramsOpen ? '−' : '+'}
                </span>
              </button>
              <div
                id={paramsId}
                className="no996-studio__params"
                data-media-avatar-params=""
                hidden={!paramsOpen}
              >
                <div className="no996-studio__paramGrid">
                  <div className="no996-studio__field">
                    <label className="no996-studio__label" htmlFor={ratioId}>
                      画幅
                    </label>
                    <select
                      id={ratioId}
                      className="no996-studio__select"
                      data-media-avatar-ratio=""
                      value={local.ratio}
                      onChange={(event) => {
                        resetCheck()
                        mutateLocal((previous) => ({ ...previous, ratio: event.target.value }))
                      }}
                    >
                      {AVATAR_RATIOS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="no996-studio__field">
                    <label className="no996-studio__label" htmlFor={remarkId}>
                      备注
                    </label>
                    <input
                      id={remarkId}
                      className="no996-studio__input"
                      type="text"
                      data-media-avatar-remark=""
                      value={local.remark}
                      maxLength={AVATAR_REMARK_MAX_LENGTH}
                      placeholder="写给自己看的备注（不提交）"
                      onChange={(event) => {
                        resetCheck()
                        mutateLocal((previous) => ({ ...previous, remark: event.target.value }))
                      }}
                    />
                  </div>
                </div>
                <p className="no996-studio__hint">
                  画幅与备注只是本地草稿偏好，不会上传、渲染或提交给任何数字人服务。
                </p>
              </div>
            </div>
          </section>

          <section className="no996-studio__card" aria-labelledby={`${uid}-action-title`} data-media-card="avatar-action">
            <div className="no996-media__stack">
              <div className="no996-studio__cardHead" style={{ marginBottom: 0 }}>
                <h2 id={`${uid}-action-title`}>稿件检查与渲染</h2>
                <p>数字人渲染服务未连接且未获授权：这里只做本地稿件检查，不显示预览、人脸渲染、进度或视频结果。</p>
              </div>
              <div
                className={`no996-studio__state${
                  checkResult.kind === 'error'
                    ? ' is-unavailable'
                    : checkResult.kind === 'idle'
                      ? ' is-disconnected'
                      : ''
                }`}
                role={checkResult.kind === 'error' ? 'alert' : 'status'}
                aria-live="polite"
                data-media-avatar-state={checkResult.kind}
              >
                <span>
                  {checkResult.message ||
                    '未连接数字人服务：不上传、不渲染、不生成视频；只在本页整理形象说明与分段稿。'}
                </span>
              </div>
              {issues.length > 0 ? (
                <ul id={issuesId} className="no996-media__issueList" data-media-avatar-issues="">
                  {issues.map((issue, index) => (
                    <li key={`${issue.kind}-${issue.segmentId ?? 'all'}-${index}`}>{issue.message}</li>
                  ))}
                </ul>
              ) : null}
              {checkResult.kind !== 'idle' ? (
                <div className="no996-media__emptyActions">
                  <button
                    type="button"
                    className="no996-studio__btn no996-studio__btn--small no996-studio__btn--ghost"
                    data-media-avatar-dismiss=""
                    onClick={dismissCheck}
                  >
                    知道了
                  </button>
                </div>
              ) : null}
              <div className="no996-studio__actions" data-media-avatar-actions="">
                <button
                  ref={primaryRef}
                  type="button"
                  className="no996-studio__btn no996-studio__btn--primary"
                  data-media-avatar-check=""
                  onClick={handleCheck}
                >
                  检查稿件
                </button>
                <button
                  type="button"
                  className="no996-studio__btn"
                  data-media-avatar-render=""
                  disabled
                  aria-describedby={renderReasonId}
                >
                  生成数字人视频（未连接）
                </button>
              </div>
              <p id={renderReasonId} className="no996-studio__hint" data-media-avatar-render-reason="">
                未连接数字人渲染服务，也未获得上传或渲染授权：不会上传人脸或声音、不会显示示例人脸或预览，也不会生成视频或保存到项目。
              </p>
            </div>
          </section>
        </div>
      </div>
    </StudioFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 采集与素材 (extension / materials)                                  */
/* ------------------------------------------------------------------ */

export interface MaterialsStudioProps extends StudioPageProps {
  /**
   * Optional host receiver for the explicit material selection. It receives
   * only the references the user checked (no copies, no unselected entries).
   * Without it, confirming records the selection locally and says so.
   */
  readonly onConfirmSelection?: (selected: readonly StudioReference[]) => void | Promise<void>
}

type MaterialsConfirmKind = 'idle' | 'sending' | 'done' | 'error' | 'unavailable' | 'local-only'

interface MaterialsConfirmState {
  readonly kind: MaterialsConfirmKind
  readonly message: string
}

const IDLE_CONFIRM: MaterialsConfirmState = { kind: 'idle', message: '' }

interface MaterialsSessionProps extends MaterialsStudioProps {
  readonly scopeKey: string
}

export function MaterialsStudio(props: MaterialsStudioProps) {
  const scopeKey = mediaScopeKey('extension', props.context)
  return <MaterialsSession key={scopeKey} scopeKey={scopeKey} {...props} />
}

function MaterialsSession({
  scopeKey,
  context,
  actions,
  injectStyle = true,
  onConfirmSelection,
}: MaterialsSessionProps) {
  useMediaStyle(injectStyle)
  const pageDef = getStudioPage('extension')
  const uid = useId()
  const listTitleId = `${uid}-list-title`
  const searchId = `${uid}-search`
  const selectedTitleId = `${uid}-selected-title`
  const paramsId = `${uid}-params`

  const materials = context?.materials
  const materialSignature = useMemo(() => {
    if (!Array.isArray(materials)) return ''
    return materials
      .map((entry) => {
        if (!entry || typeof entry !== 'object') return '?'
        return [entry.id, entry.version ?? '', entry.label, entry.hint ?? ''].join('\u0001')
      })
      .join('\u0002')
  }, [materials])
  const normalized = useMemo(() => normalizeMaterialRefs(materials), [materialSignature])
  const entries = normalized.entries

  const [local, setLocal] = useState<MaterialsDraftState>(() =>
    hydrateMaterialsDraft(readMediaDraftRaw(scopeKey), entries),
  )
  const localRef = useRef(local)
  localRef.current = local

  const mutateLocal = useCallback(
    (updater: (previous: MaterialsDraftState) => MaterialsDraftState): MaterialsDraftState => {
      const next = updater(localRef.current)
      const cloned: MaterialsDraftState = {
        query: typeof next.query === 'string' ? next.query.slice(0, 100) : '',
        selectedKeys: next.selectedKeys.slice(),
        confirmedKeys: next.confirmedKeys.slice(),
        onlySelected: next.onlySelected === true,
      }
      localRef.current = cloned
      setLocal(cloned)
      writeMediaDraftRaw(scopeKey, cloned)
      return cloned
    },
    [scopeKey],
  )

  const aliveRef = useRef(true)
  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      writeMediaDraftRaw(scopeKey, localRef.current)
    }
  }, [scopeKey])

  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  const focusPrimaryRef = useRef(false)
  const [paramsOpen, setParamsOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [formAlert, setFormAlert] = useState<string | null>(null)
  const [confirmState, setConfirmState] = useState<MaterialsConfirmState>(IDLE_CONFIRM)

  const searchRef = useRef<HTMLInputElement | null>(null)
  const listRef = useRef<HTMLUListElement | null>(null)
  const primaryRef = useRef<HTMLButtonElement | null>(null)
  const paramsToggleRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    if (busy || !focusPrimaryRef.current) return
    focusPrimaryRef.current = false
    primaryRef.current?.focus()
  }, [busy])

  // Host references can disappear (revoked/removed). Prune stale selections
  // without touching the search query or remaining valid selections.
  useEffect(() => {
    const current = localRef.current
    const selected = pruneMaterialSelection(current.selectedKeys, entries)
    const confirmed = pruneMaterialSelection(current.confirmedKeys, entries)
    if (selected.removed === 0 && confirmed.removed === 0) return
    const validKeys = new Set(entries.map((entry) => materialRefKey(entry)))
    const beforeKeys = new Set([...current.selectedKeys, ...current.confirmedKeys])
    let removedCount = 0
    for (const key of beforeKeys) {
      if (!validKeys.has(key)) removedCount += 1
    }
    mutateLocal((previous) => {
      const nextSelected = pruneMaterialSelection(previous.selectedKeys, entries)
      const nextConfirmed = pruneMaterialSelection(previous.confirmedKeys, entries)
      return {
        ...previous,
        selectedKeys: nextSelected.selected,
        confirmedKeys: nextConfirmed.selected,
      }
    })
    setNotice(
      `素材引用已变化：已从选择中移除 ${removedCount} 条失效或已撤销的引用；其它已选素材、搜索词与表单保持不变。`,
    )
    setConfirmState(IDLE_CONFIRM)
    setFormAlert(null)
  }, [entries, mutateLocal])

  const projectLabel = projectLabelOf(context)
  const selectedRefs = resolveSelectedMaterials(entries, local.selectedKeys)
  const confirmedRefs = resolveSelectedMaterials(entries, local.confirmedKeys)
  const hasPendingChanges = !sameSelectionKeys(local.selectedKeys, local.confirmedKeys)
  const searched = filterMaterialEntries(entries, local.query)
  const visible = local.onlySelected
    ? searched.filter((entry) => local.selectedKeys.includes(materialRefKey(entry)))
    : searched

  const clearTransient = (): void => {
    setFormAlert(null)
    if (confirmState.kind !== 'idle' && confirmState.kind !== 'sending') {
      setConfirmState(IDLE_CONFIRM)
    }
  }

  const updateQuery = (query: string): void => {
    clearTransient()
    mutateLocal((previous) => ({ ...previous, query }))
  }

  const updateOnlySelected = (onlySelected: boolean): void => {
    mutateLocal((previous) => ({ ...previous, onlySelected }))
  }

  const handleToggle = (entry: StudioReference, checked: boolean): void => {
    const key = materialRefKey(entry)
    mutateLocal((previous) => {
      const has = previous.selectedKeys.includes(key)
      if (checked === has) return previous
      return { ...previous, selectedKeys: toggleMaterialSelection(previous.selectedKeys, key) }
    })
    setNotice(null)
    clearTransient()
  }

  const handleCancelChanges = (): void => {
    if (busyRef.current) return
    const current = localRef.current
    if (sameSelectionKeys(current.selectedKeys, current.confirmedKeys)) {
      setNotice('没有待取消的选择更改；表单与搜索词保持不变。')
      return
    }
    mutateLocal((previous) => ({ ...previous, selectedKeys: previous.confirmedKeys.slice() }))
    setFormAlert(null)
    setConfirmState(IDLE_CONFIRM)
    setNotice(
      `已取消未确认的选择更改，恢复为上次确认的 ${current.confirmedKeys.length} 条；搜索词与其它表单保持不变。`,
    )
    primaryRef.current?.focus()
  }

  const handleConfirm = async (): Promise<void> => {
    if (busyRef.current) return
    const current = localRef.current
    if (current.selectedKeys.length === 0) {
      const message = '请先勾选至少一条素材引用，再确认。'
      setFormAlert(message)
      setConfirmState({
        kind: 'unavailable',
        message: '未选择任何素材，未带入业务页，也未自动交给模型。',
      })
      const first = listRef.current?.querySelector<HTMLInputElement>('input[type="checkbox"]')
      if (first) first.focus()
      else searchRef.current?.focus()
      return
    }
    // Re-check the selection against the latest host references before confirming.
    const pruned = pruneMaterialSelection(current.selectedKeys, entries)
    if (pruned.removed > 0) {
      mutateLocal((previous) => ({ ...previous, selectedKeys: pruned.selected }))
    }
    const selected = resolveSelectedMaterials(entries, pruned.selected)
    if (selected.length === 0) {
      const message = '所选素材已失效或不可用，请重新选择。'
      setFormAlert(message)
      setConfirmState({ kind: 'unavailable', message: '所选素材已全部失效，未带入任何内容。' })
      return
    }
    setFormAlert(null)
    if (!onConfirmSelection) {
      mutateLocal((previous) => ({ ...previous, confirmedKeys: pruned.selected.slice() }))
      const ids = selected.map((entry) => materialRefKey(entry)).join('、')
      setConfirmState({
        kind: 'local-only',
        message: `仅在本页记录选择：${selected.length} 条（${ids}）。未连接业务页接收接口：未带入任何业务页、未写入正式数据，也未自动交给模型；选择只保存在本页内存，刷新或关闭后丢失。`,
      })
      notifyHost(actions, '当前未连接业务页接口，只在本页记录选择。', 'info')
      return
    }
    busyRef.current = true
    setBusy(true)
    setConfirmState({
      kind: 'sending',
      message: `正在把 ${selected.length} 条显式选择的素材引用交给宿主…`,
    })
    try {
      await onConfirmSelection(selected)
      if (!aliveRef.current) return
      mutateLocal((previous) => ({ ...previous, confirmedKeys: pruned.selected.slice() }))
      setConfirmState({
        kind: 'done',
        message: `已将 ${selected.length} 条显式选择的素材引用交给宿主带入当前业务页（仅返回显式选择，未新增资料副本，也未自动交给模型）。`,
      })
      notifyHost(actions, `已将 ${selected.length} 条显式选择的素材引用交给宿主。`, 'success')
    } catch (error) {
      if (!aliveRef.current) return
      const detail =
        error instanceof Error && error.message.trim()
          ? error.message.trim().slice(0, 160)
          : '宿主未接受本次选择'
      setConfirmState({
        kind: 'error',
        message: `带入失败：${detail}；已选素材与搜索词保留在本页内存，可重试。`,
      })
      notifyHost(actions, '带入素材失败，选择已保留。', 'error')
    } finally {
      busyRef.current = false
      if (aliveRef.current) {
        focusPrimaryRef.current = true
        setBusy(false)
      }
    }
  }

  const handleRootKeyDown = (event: ReactKeyboardEvent<HTMLElement>): void => {
    if (event.key !== 'Escape' || event.defaultPrevented || busy) return
    if (paramsOpen) {
      event.preventDefault()
      setParamsOpen(false)
      paramsToggleRef.current?.focus()
      return
    }
    const current = localRef.current
    if (!sameSelectionKeys(current.selectedKeys, current.confirmedKeys)) {
      event.preventDefault()
      mutateLocal((previous) => ({ ...previous, selectedKeys: previous.confirmedKeys.slice() }))
      setFormAlert(null)
      setConfirmState(IDLE_CONFIRM)
      setNotice(
        `已按 Esc 取消未确认的选择更改，恢复为上次确认的 ${current.confirmedKeys.length} 条；搜索词保持不变。`,
      )
      primaryRef.current?.focus()
      return
    }
    if (confirmState.kind !== 'idle' || notice || formAlert) {
      event.preventDefault()
      setConfirmState(IDLE_CONFIRM)
      setNotice(null)
      setFormAlert(null)
      primaryRef.current?.focus()
    }
  }

  const materialConnection =
    entries.length > 0
      ? {
          connected: false,
          label: '未连接素材服务',
          detail: `当前仅在本地选择宿主提供的 ${entries.length} 条素材引用；不爬取、不下载、不安装扩展、不复制资料，也不自动交给模型。`,
        }
      : {
          connected: false,
          label: '未连接素材服务',
          detail:
            '无可用素材：宿主未提供可引用的素材；本页不会伪造素材库、不爬取、不下载、不安装扩展。',
        }

  const confirmStateClass =
    confirmState.kind === 'error' || confirmState.kind === 'unavailable'
      ? ' is-unavailable'
      : confirmState.kind === 'done'
        ? ' is-completed'
        : confirmState.kind === 'sending'
          ? ' is-submitting'
          : confirmState.kind === 'local-only'
            ? ' is-disconnected'
            : ''

  return (
    <StudioFrame
      page={pageDef}
      connection={materialConnection}
      projectLabel={projectLabel}
      projectId={context?.projectId ?? ''}
      spaceId={context?.spaceId ?? ''}
      onKeyDown={handleRootKeyDown}
      onBack={actions?.onBack}
      injectStyle={injectStyle}
    >
      <div className="no996-studio__layout no996-media__layout--materials" data-media-layout="materials">
        <section className="no996-studio__card" aria-labelledby={listTitleId} data-media-card="materials-list">
          <div className="no996-studio__cardHead">
            <h2 id={listTitleId}>选择可用素材</h2>
            <p>只列出宿主提供、带 ID 与版本的素材引用；勾选只在本页生效，不会复制资料、爬取、下载、安装扩展或自动交给模型。</p>
          </div>

          {entries.length === 0 ? (
            <div className="no996-studio__empty" data-media-materials-empty="">
              <strong>无可用素材</strong>
              <p>宿主未提供可引用的素材。本页不会伪造素材库或示例素材，也不提供上传、下载、爬取或安装扩展的入口。</p>
            </div>
          ) : (
            <>
              <div className="no996-media__toolbar">
                <div className="no996-studio__field no996-media__toolbarField">
                  <label className="no996-studio__label" htmlFor={searchId}>
                    搜索可用素材
                    <span className="no996-studio__optional">按名称 / ID / 版本 / 说明筛选</span>
                  </label>
                  <input
                    ref={searchRef}
                    id={searchId}
                    className="no996-studio__input"
                    type="search"
                    data-media-materials-search=""
                    value={local.query}
                    maxLength={100}
                    placeholder="例如：春茶 / v1 / 产品介绍"
                    onChange={(event) => updateQuery(event.target.value)}
                  />
                </div>
                <span className="no996-media__counter" data-media-materials-count="">
                  显示 {visible.length} / {entries.length} 条 · 已选 {selectedRefs.length} 条
                </span>
              </div>
              {normalized.invalidCount > 0 || normalized.duplicateCount > 0 ? (
                <p className="no996-studio__hint" data-media-materials-sanitized="">
                  已忽略 {normalized.invalidCount} 条无效引用、合并 {normalized.duplicateCount} 条重复引用（同一 ID 与版本只显示一次）；未伪造缺失素材。
                </p>
              ) : null}
              {visible.length === 0 ? (
                <div className="no996-studio__empty" data-media-materials-no-match="">
                  <strong>{local.onlySelected ? '没有可显示的已选素材' : '没有匹配的素材'}</strong>
                  <p>
                    {local.onlySelected && local.selectedKeys.length === 0
                      ? `还没有勾选任何素材；关闭「只看已选素材」或清空筛选即可查看全部 ${entries.length} 条引用。已选素材不会因此改变。`
                      : `当前筛选没有匹配项${local.query.trim() ? `（搜索词「${local.query.trim()}」）` : ''}；已选素材与搜索词不会被自动修改。`}
                  </p>
                  <div className="no996-media__emptyActions">
                    {local.query.trim() ? (
                      <button
                        type="button"
                        className="no996-studio__btn no996-studio__btn--small"
                        data-media-materials-clear-search=""
                        onClick={() => updateQuery('')}
                      >
                        清空搜索
                      </button>
                    ) : null}
                    {local.onlySelected ? (
                      <button
                        type="button"
                        className="no996-studio__btn no996-studio__btn--small"
                        data-media-materials-show-all=""
                        onClick={() => updateOnlySelected(false)}
                      >
                        显示全部素材
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : (
                <ul className="no996-media__options" data-media-materials-list="" ref={listRef}>
                  {visible.map((entry, index) => {
                    const key = materialRefKey(entry)
                    const checked = local.selectedKeys.includes(key)
                    const metaId = `${uid}-mat-meta-${index}`
                    return (
                      <li key={key}>
                        <label className="no996-media__option" data-media-material-key={key}>
                          <input
                            type="checkbox"
                            className="no996-media__optionCheck"
                            checked={checked}
                            data-media-material-check={key}
                            data-media-material-id={entry.id}
                            data-media-material-version={entry.version ?? ''}
                            aria-describedby={metaId}
                            onChange={(event) => handleToggle(entry, event.target.checked)}
                          />
                          <span className="no996-media__optionBody">
                            <strong data-media-material-label="">{entry.label}</strong>
                            <span className="no996-media__tagRow">
                              <span className="no996-media__tag">ID：{entry.id}</span>
                              <span className="no996-media__tag">
                                版本：{entry.version ?? '未标注'}
                              </span>
                              <span className="no996-media__tag">归属项目：{projectLabel}</span>
                            </span>
                            {entry.hint ? (
                              <small data-media-material-hint="">说明：{entry.hint}</small>
                            ) : null}
                            <small id={metaId}>
                              来源：当前空间素材引用（宿主提供）；本页不读取、不预览也不复制文件内容。
                            </small>
                          </span>
                        </label>
                      </li>
                    )
                  })}
                </ul>
              )}
            </>
          )}
        </section>

        <section className="no996-studio__card" aria-labelledby={selectedTitleId} data-media-card="materials-selection">
          <div className="no996-studio__cardHead">
            <h2 id={selectedTitleId}>已选引用与带入</h2>
            <p>确认前只是本页勾选状态。只把显式勾选的引用交给宿主；未选择的素材不会离开本页。</p>
          </div>
          {MEMORY_CHIPS}

          <div style={{ marginTop: 10 }}>
            {selectedRefs.length === 0 ? (
              <div className="no996-studio__empty" data-media-materials-selected-empty="">
                <strong>尚未选择素材</strong>
                <p>在左侧勾选要带入的素材；未选择的素材不会交给模型，也不会被带入任何业务页。</p>
              </div>
            ) : (
              <ul className="no996-media__selectedList" data-media-materials-selected="">
                {selectedRefs.map((entry) => {
                  const key = materialRefKey(entry)
                  return (
                    <li key={key} className="no996-media__selectedItem" data-media-material-selected={key}>
                      <span className="no996-media__selectedText">
                        <strong>{entry.label}</strong>
                        <span className="no996-media__tagRow">
                          <span className="no996-media__tag">ID：{entry.id}</span>
                          <span className="no996-media__tag">
                            版本：{entry.version ?? '未标注'}
                          </span>
                        </span>
                      </span>
                      <button
                        type="button"
                        className="no996-studio__chipBtn"
                        data-media-material-remove={key}
                        aria-label={`移除素材 ${entry.label}`}
                        onClick={() => handleToggle(entry, false)}
                      >
                        移除
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
            {confirmedRefs.length > 0 && !hasPendingChanges ? (
              <p className="no996-studio__hint" data-media-materials-confirmed="" style={{ marginTop: 6 }}>
                已确认 {confirmedRefs.length} 条引用（仅本页内存记录，未保存到正式数据）。
              </p>
            ) : null}
            {hasPendingChanges ? (
              <p className="no996-studio__hint" data-media-materials-pending="" style={{ marginTop: 6 }}>
                有未确认的选择更改：点击「取消未确认更改」或按 Esc 会恢复到上次确认的 {confirmedRefs.length} 条。
              </p>
            ) : null}
          </div>

          {notice ? (
            <p className="no996-studio__notice" role="status" aria-live="polite" data-media-materials-notice="" style={{ marginTop: 9 }}>
              <span>{notice}</span>
              <button type="button" className="no996-studio__noticeBtn" onClick={() => setNotice(null)}>
                知道了
              </button>
            </p>
          ) : null}

          {formAlert ? (
            <p className="no996-studio__alert" role="alert" data-media-materials-form-error="" style={{ marginTop: 8 }}>
              {formAlert}
            </p>
          ) : null}

          {confirmState.kind !== 'idle' ? (
            <div
              className={`no996-studio__state${confirmStateClass}`}
              role={confirmState.kind === 'error' || confirmState.kind === 'unavailable' ? 'alert' : 'status'}
              aria-live="polite"
              data-media-materials-state={confirmState.kind}
              style={{ marginTop: 9 }}
            >
              {confirmState.kind === 'sending' ? (
                <span className="no996-studio__spinner" aria-hidden="true" />
              ) : null}
              <span>{confirmState.message}</span>
            </div>
          ) : null}

          <div className="no996-studio__actions" style={{ marginTop: 10 }}>
            <button
              ref={primaryRef}
              type="button"
              className="no996-studio__btn no996-studio__btn--primary"
              data-media-materials-confirm=""
              disabled={busy || entries.length === 0}
              aria-busy={busy || undefined}
              onClick={() => {
                void handleConfirm()
              }}
            >
              {busy ? (
                <>
                  <span className="no996-studio__spinner" aria-hidden="true" />
                  正在交给宿主…
                </>
              ) : (
                '确认选择'
              )}
            </button>
            <button
              type="button"
              className="no996-studio__btn no996-studio__btn--ghost"
              data-media-materials-cancel=""
              disabled={busy || !hasPendingChanges}
              onClick={handleCancelChanges}
            >
              取消未确认更改
            </button>
          </div>
          <p className="no996-studio__hint" data-media-materials-confirm-hint="" style={{ marginTop: 6 }}>
            {onConfirmSelection
              ? '确认后只把显式勾选的引用交给宿主；是否带入业务页或写入由宿主决定，本页不新增资料副本、也不自动交给模型。'
              : '未连接业务页接收接口：确认只在本页记录显式选择，不会带入任何业务页、不写入正式数据，也不自动交给模型。'}
          </p>

          <div className="no996-studio__secondary" style={{ marginTop: 10 }}>
            <button
              ref={paramsToggleRef}
              type="button"
              className="no996-studio__disclosure"
              aria-expanded={paramsOpen}
              aria-controls={paramsId}
              data-media-materials-disclosure=""
              onClick={() => setParamsOpen((open) => !open)}
            >
              <span className="no996-studio__disclosureText">
                <span>次要选项</span>
                <small>列表显示（仅本地）</small>
              </span>
              <span className="no996-studio__chev" aria-hidden="true">
                {paramsOpen ? '−' : '+'}
              </span>
            </button>
            <div
              id={paramsId}
              className="no996-studio__params"
              data-media-materials-params=""
              hidden={!paramsOpen}
            >
              <label className="no996-media__option">
                <input
                  type="checkbox"
                  className="no996-media__optionCheck"
                  checked={local.onlySelected}
                  data-media-materials-only-selected=""
                  onChange={(event) => updateOnlySelected(event.target.checked)}
                />
                <span className="no996-media__optionBody">
                  <strong>只看已选素材</strong>
                  <small>只影响左侧列表的显示，不改变搜索词、不改变选择结果；当前已选 {selectedRefs.length} 条。</small>
                </span>
              </label>
              <p className="no996-studio__hint">
                本页没有上传、下载、爬取、安装扩展或复制素材的入口；所有选择只保存在本页内存，刷新或关闭后丢失。
              </p>
            </div>
          </div>
        </section>
      </div>
    </StudioFrame>
  )
}
