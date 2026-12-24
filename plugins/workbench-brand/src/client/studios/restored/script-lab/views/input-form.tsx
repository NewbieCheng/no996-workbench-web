/**
 * 视频 / 直播脚本共享输入表单（受控）。
 *
 * 只按 props 展示配置并回传补丁，不持有执行、保存、历史或提词器状态。
 */
import { StudioFormField, StudioSection } from '../../shared/studio-ui.tsx'
import {
  GOAL_HINTS,
  LIVE_EXAMPLES,
  LIVE_GOALS,
  LIVE_PLATFORMS,
  LIVE_QUICK_SEGMENTS,
  PLATFORM_HINTS,
  VIDEO_EXAMPLES,
  VIDEO_GOALS,
  VIDEO_MATERIAL_EXAMPLE,
  VIDEO_PLATFORMS,
  VIDEO_QUICK_SEGMENTS,
  VIDEO_REFERENCE_EXAMPLE,
  VIDEO_SUGGESTIONS,
} from '../config.ts'
import { Icon } from '../icons.tsx'
import {
  durationLabelOf,
  durationOptions,
  optionalFieldCount,
  resolveStructures,
  splitStructureText,
  strengthText,
  structureSummaryLines,
  videoDurationForLengthMode,
  videoLengthLabel,
  videoLengthModeOf,
  videoTargetChars,
  type VideoLengthMode,
} from '../model.ts'
import type { RestoredLiveProduct, ScriptDraftConfig, ScriptMode } from '../types.ts'
import { AdvancedFields } from './advanced-fields.tsx'
import { LiveProductsEditor } from './live-products.tsx'
import { withSectionHint } from './section-hint.ts'

export interface ScriptInputFormProps {
  readonly mode: ScriptMode
  readonly config: ScriptDraftConfig
  readonly onConfigChange: (patch: Partial<ScriptDraftConfig>) => void
  readonly advancedOpen: boolean
  readonly onToggleAdvanced: () => void
  readonly breakdownOpen: boolean
  readonly onToggleBreakdown: () => void
  readonly executionReady: boolean
  readonly executionReason?: string
  readonly running: boolean
  readonly handoffAvailable: boolean
  readonly canHandoff: boolean
  readonly handoffSending: boolean
  readonly onGenerate: () => void
  readonly onCancel: () => void
  readonly onHandoff: () => void
  readonly onReset: () => void
  /** Video moves generate/handoff into the shared bottom action bar. */
  readonly hideActions?: boolean
  /** Video's 爆款复刻 mode surfaces the reference material at the top. */
  readonly referenceMode?: boolean
  /** Video-only real reference/prefill summary from the host context. */
  readonly contextRefs?: {
    readonly productRef?: string
    readonly personaRef?: string
    readonly prefillProduct?: string
    readonly prefillPersona?: string
  }
  /** Video-only persona toggle mirrored by the compact context row. */
  readonly personaOn?: boolean
  readonly onTogglePersona?: () => void
  /** Optional initial state for the folded video creation settings. */
  readonly settingsOpen?: boolean
  /** Video-only main material text （这条视频想讲什么？). */
  readonly material?: string
  readonly onMaterialChange?: (value: string) => void
  /** Video-only: purpose judged by the skill instead of a preset goal. */
  readonly purposeAuto?: boolean
  readonly onPurposeAutoChange?: (value: boolean) => void
  /** Video reference mode: run the breakdown step before writing. */
  readonly onBreakdown?: () => void
  readonly breakdownRunning?: boolean
  readonly breakdownReady?: boolean
  readonly liveProducts?: readonly RestoredLiveProduct[]
  readonly onAddProduct?: () => void
  readonly onUpdateProduct?: (id: string, patch: Partial<RestoredLiveProduct>) => void
  readonly onRemoveProduct?: (id: string) => void
}

export function ScriptInputForm({
  mode,
  config,
  onConfigChange,
  advancedOpen,
  onToggleAdvanced,
  breakdownOpen,
  onToggleBreakdown,
  executionReady,
  executionReason,
  running,
  handoffAvailable,
  canHandoff,
  handoffSending,
  onGenerate,
  onCancel,
  onHandoff,
  onReset,
  hideActions = false,
  referenceMode = false,
  contextRefs,
  personaOn = false,
  onTogglePersona,
  settingsOpen = false,
  material = '',
  onMaterialChange,
  purposeAuto = true,
  onPurposeAutoChange,
  onBreakdown,
  breakdownRunning = false,
  breakdownReady = false,
  liveProducts,
  onAddProduct,
  onUpdateProduct,
  onRemoveProduct,
}: ScriptInputFormProps) {
  const isVideo = mode === 'video'
  const durations = durationOptions(mode)
  const goals = isVideo ? VIDEO_GOALS : LIVE_GOALS
  const platforms = isVideo ? VIDEO_PLATFORMS : LIVE_PLATFORMS
  const structures = resolveStructures(mode, config.goal)
  const selectedStructure = structures.find((item) => item.id === config.structureId) ?? structures[0]
  const isCustom = config.structureId === 'custom'
  const customNames = splitStructureText(config.customStructure)
  const quickSegments = isVideo ? VIDEO_QUICK_SEGMENTS : LIVE_QUICK_SEGMENTS
  const maxSegments = isVideo ? 7 : 10
  const examples = isVideo ? VIDEO_EXAMPLES : LIVE_EXAMPLES
  const changedCount = optionalFieldCount(config)
  const targetChars = videoTargetChars(config.durationSec)
  const strength = strengthText(config.strength)
  const canSubmit = config.product.trim().length > 0 || (isVideo && material.trim().length > 0)
  const primaryLabel = running
    ? (isVideo ? '正在生成视频脚本…' : '正在生成直播脚本…')
    : executionReady
      ? (isVideo ? '生成视频脚本' : '生成直播脚本')
      : 'AI 执行未就绪'
  const primaryDisabled = !executionReady || !canSubmit || running
  const productRefLabel = contextRefs?.productRef?.trim() ?? ''
  const personaRefLabel = contextRefs?.personaRef?.trim() ?? ''
  const prefillProduct = contextRefs?.prefillProduct?.trim() ?? ''
  const prefillPersona = contextRefs?.prefillPersona?.trim() ?? ''
  const videoLengthMode = videoLengthModeOf(config.durationSec)
  const videoSettingsSummary = isVideo
    ? [
        purposeAuto ? '自动判断' : config.goal,
        isCustom ? `自定义结构（${customNames.length} 段）` : (selectedStructure?.name ?? '未选择结构'),
        videoLengthLabel(videoLengthMode),
      ].join(' · ')
    : ''

  const filledParts = [
    { label: '人群', value: config.audience.trim() },
    { label: '卖点', value: config.sellingPoints.trim() },
    { label: '痛点', value: config.pain.trim() },
  ].filter((part) => part.value)

  function selectGoal(nextGoal: string) {
    const nextStructures = resolveStructures(mode, nextGoal)
    const patch: { goal: string; structureId?: string } = { goal: nextGoal }
    if (config.structureId !== 'custom' && !nextStructures.some((item) => item.id === config.structureId)) {
      patch.structureId = nextStructures[0]?.id ?? 'custom'
    }
    onConfigChange(patch)
  }

  function addCustomSegment(name: string) {
    if (customNames.includes(name) || customNames.length >= maxSegments) return
    onConfigChange({ customStructure: [...customNames, name].join(' + ') })
  }

  const contextLine = isVideo ? (
    <div className="slr-contextline" aria-label="本次素材引用">
      <span className="slr-contextline__label">本次引用</span>
      <span
        className={`slr-context-chip${productRefLabel || prefillProduct ? ' slr-context-chip--real' : ''}`}
        title={productRefLabel || prefillProduct || '尚未关联真实产品资料；可直接在上方填写要讲的内容'}
      >
        <Icon name="clapper" size={12} />
        <span>产品资料</span>
        <b>{productRefLabel || (prefillProduct ? `预填「${prefillProduct}」` : '未关联')}</b>
      </span>
      {onTogglePersona ? (
        <button
          type="button"
          className={`slr-context-chip slr-context-chip--toggle${personaOn ? ' is-on' : ''}`}
          aria-pressed={personaOn}
          title={personaOn ? '点击关闭人设附加；不会删除人设档案' : '点击开启人设附加：本次执行会附带可用的人设引用或人设文本'}
          onClick={onTogglePersona}
        >
          <Icon name="user" size={12} />
          <span>人设</span>
          <b>{personaOn ? (personaRefLabel || (prefillPersona ? `预填「${prefillPersona}」` : '已附加（未关联资料）')) : '未附加'}</b>
        </button>
      ) : (
        <span
          className={`slr-context-chip${personaOn ? ' slr-context-chip--real' : ''}`}
          title={personaOn ? (personaRefLabel || prefillPersona || '已附加人设，但未关联真实人设资料') : '当前未附加人设'}
        >
          <Icon name="user" size={12} />
          <span>人设</span>
          <b>{personaOn ? (personaRefLabel || (prefillPersona ? `预填「${prefillPersona}」` : '已附加')) : '未附加'}</b>
        </span>
      )}
    </div>
  ) : null

  const basicSettings = (
    <div className="slr-basic">
      <div className="slr-basic__row" role="group" aria-label={isVideo ? '视频时长' : '直播时长'}>
        <span>时长</span>
        <div className="slr-pills">
          {durations.map((item) => (
            <button
              key={item.seconds}
              type="button"
              className="slr-chip"
              aria-pressed={config.durationSec === item.seconds}
              onClick={() => onConfigChange({ durationSec: item.seconds })}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <div className="slr-basic__row" role="group" aria-label="流量目标">
        <span>目标</span>
        <div className="slr-pills">
          {goals.map((goal) => (
            <button
              key={goal}
              type="button"
              className="slr-chip"
              aria-pressed={config.goal === goal}
              title={GOAL_HINTS[goal]}
              onClick={() => selectGoal(goal)}
            >
              {goal}
            </button>
          ))}
        </div>
      </div>
      <div className="slr-basic__row" role="group" aria-label="发布平台">
        <span>平台</span>
        <div className="slr-pills">
          {platforms.map((platform) => (
            <button
              key={platform}
              type="button"
              className="slr-chip"
              aria-pressed={config.platform === platform}
              title={PLATFORM_HINTS[mode][platform]}
              onClick={() => onConfigChange({ platform })}
            >
              {platform}
            </button>
          ))}
        </div>
      </div>
      <div className="slr-basic__row" role="group" aria-label="脚本结构">
        <span>结构</span>
        <div className="slr-pills">
          {structures.map((structure) => (
            <button
              key={structure.id}
              type="button"
              className="slr-chip"
              aria-pressed={config.structureId === structure.id}
              title={structure.summary}
              onClick={() => onConfigChange({ structureId: structure.id })}
            >
              {structure.name}
              {structure.recommended ? <em className="slr-chip__rec">推荐</em> : null}
            </button>
          ))}
          <button
            type="button"
            className="slr-chip"
            aria-pressed={isCustom}
            onClick={() => onConfigChange({ structureId: 'custom' })}
          >
            自定义
          </button>
          <button
            type="button"
            className="slr-link"
            aria-expanded={breakdownOpen}
            onClick={onToggleBreakdown}
          >
            {breakdownOpen ? '收起结构拆解' : isVideo ? '结构拆解' : '结构预览'}
          </button>
        </div>
      </div>
    </div>
  )

  const customStructureBlock = isCustom ? (
    <div className="slr-customStruct">
      <label>
        <span>自定义结构（用 + 分隔，至少 2 段，最多 {maxSegments} 段）</span>
        <input
          className="slr-input"
          value={config.customStructure}
          maxLength={120}
          placeholder={
            isVideo
              ? '例如：痛点场景 + 操作演示 + 卖点与证据 + 自然引导'
              : '例如：开场暖场 + 产品介绍 + 互动问答 + 促单环节 + 复盘收尾'
          }
          onChange={(event) => onConfigChange({ customStructure: event.target.value })}
        />
      </label>
      <div className="slr-quick">
        <span>快捷添加：</span>
        {quickSegments
          .filter((name) => !customNames.includes(name))
          .map((name) => (
            <button key={name} type="button" onClick={() => addCustomSegment(name)}>
              +{name}
            </button>
          ))}
      </div>
    </div>
  ) : null

  const breakdownBlock = breakdownOpen ? (
    <div className="slr-breakdown" role="region" aria-label="结构拆解">
      <div className="slr-breakdown__head">
        <b>
          {isCustom
            ? `自定义结构（${customNames.length} 段）`
            : selectedStructure
              ? `${selectedStructure.name}：${selectedStructure.summary}`
              : '未选择结构'}
        </b>
        <span>结构参考，非生成结果；当前不显示伪造的时间码与指标</span>
      </div>
      {structureSummaryLines(config).length ? (
        <ol className="slr-breakdown__list">
          {structureSummaryLines(config).map((seg, index) => (
            <li key={`${seg.name}-${index}`} className="slr-breakdown__item">
              <span className="slr-breakdown__name">
                {String(index + 1).padStart(2, '0')} {seg.name}
              </span>
              <span className="slr-breakdown__purpose">{seg.purpose}</span>
              {typeof seg.share === 'number' ? (
                <span className="slr-breakdown__share">{Math.round(seg.share * 100)}%</span>
              ) : (
                <span className="slr-breakdown__share">参考</span>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="slr-breakdown__purpose">
          {isCustom ? '在上方输入环节名称，或点快捷添加。' : '选择「自定义」后可自定义环节。'}
        </p>
      )}
    </div>
  ) : null

  const summaryParagraph = (
    <p className="slr-sum">
      将按 <b>{durationLabelOf(mode, config.durationSec)}</b>、<b>{config.goal}</b>、<b>{strength}</b> 生成。
      {filledParts.length ? (
        <>
          {' '}已填写：
          {filledParts.map((part, index) => (
            <span key={part.label}>
              {index > 0 ? '，' : ''}
              {part.label} <b>{part.value}</b>
            </span>
          ))}
          。
        </>
      ) : null}
      {isVideo ? (
        <>
          {' '}目标字数约 <b>{targetChars}</b> 字。
        </>
      ) : null}
    </p>
  )

  return (
    <form
      className="slr-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        onGenerate()
      }}
    >
      {isVideo && referenceMode ? (
        <StudioSection
          className="slr-ref-box"
          title="参考稿"
          {...withSectionHint('粘贴完整参考稿，先拆解开头、转折和结尾；只学表达机制，不照抄原句')}
          badge="拆解参考"
        >
          <StudioFormField
            label="参考口播全文"
            hint="拆解只读取结构，不把参考稿里的事实、身份与数字写进你的成稿。"
          >
            <textarea
              className="slr-textarea"
              aria-label="参考口播全文"
              rows={4}
              maxLength={1200}
              value={config.refCompetitor}
              placeholder="粘贴完整参考稿，先拆解开头、转折和结尾。"
              onChange={(event) => onConfigChange({ refCompetitor: event.target.value })}
            />
          </StudioFormField>
          <div className="slr-form__actions">
            <button
              type="button"
              className="slr-btn slr-btn--sm"
              title="把本地示例参考稿填进上方文本框（仅示例，请换成你自己的参考稿）"
              onClick={() => onConfigChange({ refCompetitor: VIDEO_REFERENCE_EXAMPLE })}
            >
              载入参考稿
            </button>
            {onBreakdown ? (
              <button
                type="button"
                className="slr-btn slr-btn--sm slr-btn--primary"
                disabled={!executionReady || breakdownRunning || !config.refCompetitor.trim()}
                title={
                  !executionReady
                    ? (executionReason || '当前宿主未提供可用的 AI 执行入口')
                    : !config.refCompetitor.trim()
                      ? '先在上方粘贴参考口播全文'
                      : '先用 AI 拆解参考稿的结构，再用你自己的素材写稿'
                }
                onClick={onBreakdown}
              >
                {breakdownRunning ? '正在拆解参考稿…' : breakdownReady ? '重新拆解参考稿' : '拆解参考稿'}
              </button>
            ) : null}
            {breakdownReady ? <span className="slr-form__group-hint">已拆解；对照右侧「参考稿拆解」，再写自己的素材生成口播稿。</span> : null}
          </div>
          <StudioFormField
            label="你自己的样稿（可选）"
            hint="只学节奏与语气，不照抄。"
          >
            <textarea
              className="slr-textarea"
              aria-label="你自己的样稿"
              rows={2}
              maxLength={1200}
              value={config.refGood}
              placeholder="可选；贴一段你满意的脚本"
              onChange={(event) => onConfigChange({ refGood: event.target.value })}
            />
          </StudioFormField>
        </StudioSection>
      ) : null}

      <StudioSection
        className="slr-inputCard"
        title={isVideo ? '这条视频想讲什么？' : '直播脚本输入'}
        {...withSectionHint(isVideo ? '写下你要讲的内容；生成后先读口播稿，分镜按需展开' : '维护本场主题、结构与商品；生成结果会回填到本页')}
      >
        {contextLine}
        {isVideo ? (
          <StudioFormField label="我的观点与素材">
            <textarea
              className="slr-textarea"
              aria-label="这条视频想讲什么"
              rows={5}
              maxLength={12000}
              value={material}
              placeholder="说说你的观点、案例和想讲给谁听…"
              onChange={(event) => onMaterialChange?.(event.target.value)}
            />
            <div className="slr-form__actions">
              <button
                type="button"
                className="slr-btn slr-btn--sm"
                onClick={() => {
                  const lines = ['观点：', '案例或经历：', '想讲给谁听：'].filter((line) => !material.includes(line))
                  if (!onMaterialChange || lines.length === 0) return
                  onMaterialChange(material.trim() ? `${material.trimEnd()}\n\n${lines.join('\n')}` : lines.join('\n'))
                }}
              >
                添加素材
              </button>
              <button
                type="button"
                className="slr-btn slr-btn--sm"
                disabled={!material.trim() && !config.product.trim()}
                onClick={() => {
                  onMaterialChange?.('')
                  onConfigChange({ product: '' })
                }}
              >
                清空
              </button>
              <button
                type="button"
                className="slr-btn slr-btn--sm"
                title="把本地示例素材填进上方文本框（仅示例，请改成你自己的内容）"
                onClick={() => {
                  onMaterialChange?.(VIDEO_MATERIAL_EXAMPLE)
                  onConfigChange({ product: VIDEO_EXAMPLES[0] ?? '' })
                }}
              >
                套用示例
              </button>
            </div>
          </StudioFormField>
        ) : null}
        <StudioFormField label={isVideo ? '要推的产品或主题' : '要卖的产品或主题'} required>
          <div className="slr-box">
            <span className="slr-box__tag">{isVideo ? '竖屏 9:16' : '直播中'}</span>
            <input
              className="slr-box__input"
              value={config.product}
              maxLength={60}
              autoComplete="off"
              aria-label={isVideo ? '要推的产品或主题' : '要卖的产品或主题'}
              placeholder={isVideo ? '输入要推的产品或主题，例如：儿童保温杯' : '输入本场要卖的产品或主题，例如：秋冬护手霜'}
              onChange={(event) => onConfigChange({ product: event.target.value })}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  onGenerate()
                }
              }}
            />
            {!hideActions ? (
              <button
                type="submit"
                className="slr-box__go"
                data-studio-primary=""
                data-script-primary=""
                disabled={primaryDisabled}
                aria-label={primaryLabel}
                title={
                  !executionReady
                    ? (executionReason || '当前宿主未提供可用的 AI 执行入口')
                    : !canSubmit
                      ? '先填写产品或主题'
                      : '调用官方 AI 执行生成脚本并回填本页'
                }
              >
                {primaryLabel}
              </button>
            ) : null}
          </div>
        </StudioFormField>

        {!hideActions ? (
          <div className="slr-form__actions">
            {running ? (
              <button type="button" className="slr-btn slr-btn--sm" onClick={onCancel}>
                取消执行
              </button>
            ) : null}
            <button
              type="button"
              className="slr-btn slr-btn--sm"
              data-script-handoff=""
              disabled={!canHandoff || handoffSending || running}
              title={
                !handoffAvailable
                  ? '当前宿主未提供 AI 对话交接入口'
                  : !canHandoff
                    ? '先填写产品或主题，或手动添加内容'
                    : '仅把当前草稿带到官方 AI 对话（不会自动发送）'
              }
              onClick={onHandoff}
            >
              {handoffSending ? '正在带入 AI 对话…' : '仅带到 AI 对话'}
            </button>
          </div>
        ) : null}

        {!executionReady ? (
          <p className="slr-note slr-note--warn" role="note">
            AI 执行未就绪：{executionReason || '当前宿主未提供可用的 AI 执行入口'}。你仍可手动添加
            {isVideo ? '分镜' : '直播环节与商品'}并编辑当前草稿
            {handoffAvailable ? '；也可以仅把草稿带到 AI 对话（不会自动发送）。' : '。'}
          </p>
        ) : null}

        {isVideo ? (
          <details className="slr-fold" open={settingsOpen || undefined}>
            <summary className="slr-fold__summary">
              <Icon name="chevron" size={13} className="slr-chip__chevron slr-fold__chev" />
              <span className="slr-fold__title">创作目的与叙事结构（可选）</span>
              <span className="slr-fold__value">{videoSettingsSummary}</span>
            </summary>
            <div className="slr-fold__body">
              <div className="slr-basic__row" role="group" aria-label="创作目的">
                <span>目的</span>
                <div className="slr-pills">
                  <button
                    type="button"
                    className="slr-chip"
                    aria-pressed={purposeAuto}
                    title="不预设目的，由技能根据你的素材判断这条视频该达成什么"
                    onClick={() => onPurposeAutoChange?.(true)}
                  >
                    自动判断
                  </button>
                  {goals.map((goal) => (
                    <button
                      key={goal}
                      type="button"
                      className="slr-chip"
                      aria-pressed={!purposeAuto && config.goal === goal}
                      title={GOAL_HINTS[goal]}
                      onClick={() => {
                        onPurposeAutoChange?.(false)
                        selectGoal(goal)
                      }}
                    >
                      {goal}
                    </button>
                  ))}
                </div>
              </div>
              <div className="slr-basic__row" role="group" aria-label="叙事结构">
                <span>结构</span>
                <div className="slr-pills">
                  {purposeAuto ? (
                    <button type="button" className="slr-chip" aria-pressed={config.structureId === 'auto'} onClick={() => onConfigChange({ structureId: 'auto' })}>
                      自动判断
                    </button>
                  ) : null}
                  {structures.map((structure) => (
                    <button
                      key={structure.id}
                      type="button"
                      className="slr-chip"
                      aria-pressed={!purposeAuto && config.structureId === structure.id}
                      title={structure.summary}
                      onClick={() => {
                        onPurposeAutoChange?.(false)
                        onConfigChange({ structureId: structure.id })
                      }}
                    >
                      {structure.name}
                      {structure.recommended ? <em className="slr-chip__rec">推荐</em> : null}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="slr-chip"
                    aria-pressed={isCustom}
                    onClick={() => {
                      onPurposeAutoChange?.(false)
                      onConfigChange({ structureId: 'custom' })
                    }}
                  >
                    自定义
                  </button>
                  <button type="button" className="slr-link" aria-expanded={breakdownOpen} onClick={onToggleBreakdown}>
                    {breakdownOpen ? '收起结构拆解' : '结构拆解'}
                  </button>
                </div>
              </div>
              <div className="slr-basic__row" role="group" aria-label="成稿篇幅">
                <span>成稿篇幅</span>
                <div className="slr-pills">
                  {(['auto', 'short', 'deep'] as VideoLengthMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      className="slr-chip"
                      aria-pressed={videoLengthMode === mode}
                      title={
                        mode === 'auto'
                          ? '按素材多少决定长短（参考约 60 秒）'
                          : mode === 'short'
                            ? '短稿（约 30 秒）'
                            : '深度稿（约 300 秒）'
                      }
                      onClick={() => onConfigChange({ durationSec: videoDurationForLengthMode(mode) })}
                    >
                      {videoLengthLabel(mode)}
                    </button>
                  ))}
                </div>
              </div>
              {customStructureBlock}
              {breakdownBlock}
              <p className="slr-sum">
                将按 <b>{purposeAuto ? '自动判断' : config.goal}</b>、<b>{isCustom ? `自定义结构（${customNames.length} 段）` : purposeAuto ? '自动判断结构' : (selectedStructure?.name ?? '未选择结构')}</b>、<b>{videoLengthLabel(videoLengthMode)}</b> 生成。
                {' '}目标字数约 <b>{targetChars}</b> 字；按素材决定时素材不足不会注水。
                {filledParts.length ? (
                  <>
                    {' '}已填写：
                    {filledParts.map((part, index) => (
                      <span key={part.label}>
                        {index > 0 ? '，' : ''}
                        {part.label} <b>{part.value}</b>
                      </span>
                    ))}
                    。
                  </>
                ) : null}
              </p>
            </div>
          </details>
        ) : (
          <>
            {basicSettings}
            {customStructureBlock}
            {breakdownBlock}
            {summaryParagraph}
          </>
        )}

        {isVideo ? (
          <div className="slr-exs">
            <span>输入建议：</span>
            {VIDEO_SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                className="slr-link"
                title="把这条建议填进上方素材框，可继续改写"
                onClick={() => onMaterialChange?.(material.trim() ? `${material.trimEnd()}\n${suggestion}` : suggestion)}
              >
                {suggestion}
              </button>
            ))}
            <span className="slr-exs__spacer" />
            <button type="button" className="slr-link" onClick={onReset}>
              重置
            </button>
          </div>
        ) : null}
        {!isVideo ? (
        <div className="slr-exs">
          <span>试试：</span>
          {examples.map((example) => (
            <button
              key={example}
              type="button"
              className="slr-link"
              onClick={() => onConfigChange({ product: example })}
            >
              {example}
            </button>
          ))}
          <span className="slr-exs__spacer" />
          <button type="button" className="slr-link" onClick={onReset}>
            重置
          </button>
        </div>
        ) : null}

        <div className="slr-adv">
          <div className="slr-struct__line">
            <button
              type="button"
              className="slr-chip slr-chip--adv"
              aria-expanded={advancedOpen}
              onClick={onToggleAdvanced}
            >
              <Icon name="chevron" size={13} className={`slr-chip__chevron${advancedOpen ? ' is-open' : ''}`} />
              {advancedOpen
                ? `收起更多设置${changedCount ? `（已填 ${changedCount} 项）` : ''}`
                : `更多设置（选填）${changedCount ? ` · 已填 ${changedCount} 项` : ''}`}
            </button>
            <span className="slr-form__group-hint">留空的字段将由接入后的 Agent 推断，写了的不会被覆盖。</span>
          </div>

          {advancedOpen ? (
            <AdvancedFields
              mode={mode}
              config={config}
              onConfigChange={onConfigChange}
              strength={strength}
              referenceMode={referenceMode}
            />
          ) : null}
        </div>

        {!isVideo ? (
          <LiveProductsEditor
            products={liveProducts}
            onAddProduct={onAddProduct}
            onUpdateProduct={onUpdateProduct}
            onRemoveProduct={onRemoveProduct}
          />
        ) : null}
      </StudioSection>
    </form>
  )
}
