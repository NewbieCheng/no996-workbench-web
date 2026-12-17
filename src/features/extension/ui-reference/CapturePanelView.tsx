import type { Dispatch } from 'react'
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  CheckCircle2,
  ExternalLink,
  History,
  Layers,
  Lightbulb,
  Link2,
  Loader2,
  Search,
  Sparkles,
} from 'lucide-react'
import { createPreviewNotice } from '../../../local/ui-reference/index.ts'
import type { UiPreviewNotice } from '../../../local/ui-reference/index.ts'
import {
  BILIBILI_DURATION_OPTIONS,
  CAPTURE_LIMIT_OPTIONS,
  CAPTURE_MODE_LABELS,
  DOUYIN_CONTENT_TYPE_OPTIONS,
  DOUYIN_DURATION_OPTIONS,
  MIN_COMMENTS_OPTIONS,
  MIN_LIKES_OPTIONS,
  PLATFORM_META,
  STRATEGY_OPTIONS,
  XHS_NOTE_TYPE_OPTIONS,
  XHS_SEARCH_RANGE_OPTIONS,
} from './fixtures.ts'
import {
  canStartKeywordCapture,
  captureSettingsSummary,
  historyMaterials,
  isAccountLoggedIn,
  parseLinkLines,
  platformBadgeClass,
  publishTimeOptionsFor,
  sortOptionsFor,
} from './model.ts'
import type {
  CaptureMode,
  ExtensionAction,
  ExtensionReferenceState,
  SelectOption,
} from './types.ts'

export interface CapturePanelViewProps {
  state: ExtensionReferenceState
  dispatch: Dispatch<ExtensionAction>
  busyMode: CaptureMode | null
  onStartKeyword: () => void
  onStartLinks: () => void
  onNotice?: (notice: UiPreviewNotice) => void
}

function SettingField({
  label,
  value,
  options,
  disabled,
  onChange,
}: {
  label: string
  value: string
  options: readonly SelectOption[]
  disabled?: boolean
  onChange: (value: string) => void
}) {
  return (
    <label className="extref-setting-field">
      <span className="extref-setting-field__label">{label}</span>
      <span className="extref-select-wrap">
        <select
          className="extref-select"
          aria-label={label}
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
        >
          {options.map((option) => (
            <option key={`${label}-${option.value}`} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown size={14} aria-hidden="true" />
      </span>
    </label>
  )
}

const HISTORY_STATUS_LABEL: Record<string, string> = {
  completed: '已完成',
  empty: '未找到',
  failed: '失败',
}

export default function CapturePanelView({
  state,
  dispatch,
  busyMode,
  onStartKeyword,
  onStartLinks,
  onNotice,
}: CapturePanelViewProps) {
  const platform = state.capturePlatform
  const connectionReady = state.connection === 'connected'
  const settingsSummary = captureSettingsSummary(state.settings, platform)
  const rawLinkLines = parseLinkLines(state.urlInput)
  const keywordBusy = busyMode === 'keyword'
  const linksBusy = busyMode === 'links'

  function preview(label: string, target?: string, effect?: string) {
    onNotice?.(createPreviewNotice(label, { target, effect }))
  }

  function patchSettings(patch: Partial<ExtensionReferenceState['settings']>) {
    dispatch({ type: 'update-settings', patch })
  }

  return (
    <div className="extref-capture" data-testid="extension-capture-view">
      <div className="extref-capture__top">
        <div>
          <h2 className="extref-section-heading">爆款采集</h2>
          <p className="extref-section-desc">
            示例工作台：查看关键词抓取与链接采集的输入、筛选条件、进度、结果反馈和历史记录。
          </p>
        </div>
        <div className="extref-segmented" role="tablist" aria-label="采集方式">
          {(['keyword', 'links'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              role="tab"
              aria-selected={state.captureMode === mode}
              className={`extref-segmented__btn${state.captureMode === mode ? ' is-active' : ''}`}
              disabled={busyMode !== null}
              onClick={() => dispatch({ type: 'set-capture-mode', mode })}
            >
              {mode === 'keyword' ? <Search size={13} /> : <Link2 size={13} />}
              {CAPTURE_MODE_LABELS[mode]}
            </button>
          ))}
        </div>
      </div>

      {!connectionReady ? (
        <div className="extref-warn-box extref-warn-box--row" role="status">
          <AlertCircle size={18} />
          <div className="extref-warn-box__grow">
            <strong>
              示例插件当前为{state.connection === 'outdated' ? '待更新' : '未连接'}状态，抓取入口不可用。
            </strong>
            <p>请先到“安装与状态”查看对应示例，或切换为“已连接示例”后再体验抓取。</p>
          </div>
          <button
            type="button"
            className="extref-btn extref-btn--outline extref-btn--sm"
            onClick={() => dispatch({ type: 'set-tab', tab: 'install' })}
          >
            去安装与状态
          </button>
        </div>
      ) : null}

      {state.error ? (
        <div className="extref-alert extref-alert--error" role="alert" data-testid="capture-error">
          <AlertCircle size={17} />
          <div>
            <strong>示例提示</strong>
            <p>{state.error}</p>
          </div>
          <button
            type="button"
            className="extref-icon-btn"
            aria-label="关闭抓取提示"
            onClick={() => dispatch({ type: 'clear-capture-error' })}
          >
            ×
          </button>
        </div>
      ) : null}

      {state.captureMode === 'keyword' ? (
        <section className="extref-card extref-card--pad extref-capture-card">
          <div className="extref-capture-input-row">
            <div className="extref-input-with-icon">
              <Search size={17} aria-hidden="true" />
              <input
                type="text"
                className="extref-input extref-input--lg"
                aria-label="采集关键词"
                placeholder="输入要抓取的关键词，按回车或点击右侧开始（如：通勤咖啡 / 办公室拉伸 / 桌面整理）"
                value={state.keyword}
                disabled={keywordBusy}
                onChange={(event) => dispatch({ type: 'set-keyword', keyword: event.target.value })}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !busyMode && canStartKeywordCapture(state)) {
                    event.preventDefault()
                    onStartKeyword()
                  }
                }}
              />
            </div>
            <button
              type="button"
              className="extref-btn extref-btn--primary extref-btn--lg"
              disabled={busyMode !== null || !state.keyword.trim() || !connectionReady || !isAccountLoggedIn(state.accounts, platform)}
              onClick={onStartKeyword}
            >
              {keywordBusy ? (
                <>
                  <Loader2 size={15} className="extref-spin" /> 正在采集示例…
                </>
              ) : (
                <>
                  <Sparkles size={15} /> 开始抓取
                </>
              )}
            </button>
          </div>

          <div className="extref-platform-select">
            <div className="extref-platform-select__label">选择采集目标平台：</div>
            <div className="extref-platform-grid">
              {(['xiaohongshu', 'douyin', 'bilibili'] as const).map((platformId) => {
                const meta = PLATFORM_META[platformId]
                const loggedIn = isAccountLoggedIn(state.accounts, platformId)
                const selected = platform === platformId
                return (
                  <div
                    key={platformId}
                    className={`extref-platform-chip${selected ? ' is-selected' : ''}${loggedIn ? '' : ' is-locked'} extref-platform-chip--${platformId}`}
                    data-testid={`capture-platform-${platformId}`}
                  >
                    <button
                      type="button"
                      className="extref-platform-chip__main"
                      disabled={!loggedIn || busyMode !== null}
                      aria-pressed={selected}
                      onClick={() => dispatch({ type: 'set-capture-platform', platform: platformId })}
                    >
                      <span className={`extref-platform-badge ${platformBadgeClass(platformId)}`} aria-hidden="true">
                        {meta.badge}
                      </span>
                      <span className="extref-platform-chip__copy">
                        <span className="extref-platform-chip__name-row">
                          <strong>{meta.label}</strong>
                          {loggedIn ? (
                            <span className="extref-login-badge extref-login-badge--on">
                              <CheckCircle2 size={10} /> 已登录（示例）
                            </span>
                          ) : (
                            <span className="extref-login-badge extref-login-badge--off">未登录（示例）</span>
                          )}
                        </span>
                        <span className="extref-platform-chip__tag">{meta.tag}</span>
                      </span>
                    </button>
                    {loggedIn ? (
                      selected ? (
                        <span className={`extref-platform-chip__selected ${platformBadgeClass(platformId)}`} aria-hidden="true">
                          <CheckCircle2 size={13} />
                        </span>
                      ) : null
                    ) : (
                      <button
                        type="button"
                        className="extref-btn extref-btn--outline extref-btn--xs extref-login-outline"
                        onClick={() =>
                          preview(
                            '去平台登录',
                            meta.label,
                            '仅展示登录入口位置，不打开真实平台页面、不读取或复用登录态。',
                          )
                        }
                      >
                        去登录 <ExternalLink size={10} />
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          <section className="extref-settings" aria-label="采集条件">
            <button
              type="button"
              className="extref-settings__head"
              aria-expanded={state.settingsOpen}
              onClick={() => dispatch({ type: 'toggle-settings' })}
            >
              <span className="extref-settings__head-main">
                <span className="extref-settings__title">采集条件</span>
                {!state.settingsOpen ? (
                  <span className="extref-settings__summary" data-testid="capture-settings-summary">
                    {settingsSummary}
                  </span>
                ) : null}
              </span>
              <ChevronDown
                size={16}
                className={`extref-settings__chevron${state.settingsOpen ? ' is-open' : ''}`}
                aria-hidden="true"
              />
            </button>
            {state.settingsOpen ? (
              <div className="extref-settings__body">
                <div className="extref-settings__grid">
                  <SettingField
                    label="条数"
                    value={String(state.settings.limit)}
                    options={CAPTURE_LIMIT_OPTIONS}
                    disabled={keywordBusy}
                    onChange={(value) => patchSettings({ limit: Number(value) })}
                  />
                  <SettingField
                    label="策略"
                    value={state.settings.strategy}
                    options={STRATEGY_OPTIONS}
                    disabled={keywordBusy}
                    onChange={(value) => patchSettings({ strategy: value as ExtensionReferenceState['settings']['strategy'] })}
                  />
                  <SettingField
                    label="排序"
                    value={state.settings.sortType}
                    options={sortOptionsFor(platform)}
                    disabled={keywordBusy}
                    onChange={(value) => patchSettings({ sortType: value })}
                  />
                  <SettingField
                    label="时间"
                    value={state.settings.publishTime}
                    options={publishTimeOptionsFor(platform)}
                    disabled={keywordBusy}
                    onChange={(value) => patchSettings({ publishTime: value })}
                  />
                  <SettingField
                    label="点赞"
                    value={state.settings.minLikes}
                    options={MIN_LIKES_OPTIONS}
                    disabled={keywordBusy}
                    onChange={(value) => patchSettings({ minLikes: value })}
                  />
                  <SettingField
                    label="评论"
                    value={state.settings.minComments}
                    options={MIN_COMMENTS_OPTIONS}
                    disabled={keywordBusy}
                    onChange={(value) => patchSettings({ minComments: value })}
                  />
                  {platform === 'xiaohongshu' ? (
                    <>
                      <SettingField
                        label="笔记"
                        value={state.settings.xhsNoteType}
                        options={XHS_NOTE_TYPE_OPTIONS}
                        disabled={keywordBusy}
                        onChange={(value) => patchSettings({ xhsNoteType: value })}
                      />
                      <SettingField
                        label="范围"
                        value={state.settings.xhsSearchRange}
                        options={XHS_SEARCH_RANGE_OPTIONS}
                        disabled={keywordBusy}
                        onChange={(value) => patchSettings({ xhsSearchRange: value })}
                      />
                    </>
                  ) : null}
                  {platform === 'douyin' ? (
                    <>
                      <SettingField
                        label="内容形式"
                        value={state.settings.douyinContentType}
                        options={DOUYIN_CONTENT_TYPE_OPTIONS}
                        disabled={keywordBusy}
                        onChange={(value) => patchSettings({ douyinContentType: value })}
                      />
                      <SettingField
                        label="视频时长"
                        value={state.settings.douyinDuration}
                        options={DOUYIN_DURATION_OPTIONS}
                        disabled={keywordBusy}
                        onChange={(value) => patchSettings({ douyinDuration: value })}
                      />
                    </>
                  ) : null}
                  {platform === 'bilibili' ? (
                    <SettingField
                      label="视频时长"
                      value={state.settings.bilibiliDuration}
                      options={BILIBILI_DURATION_OPTIONS}
                      disabled={keywordBusy}
                      onChange={(value) => patchSettings({ bilibiliDuration: value })}
                    />
                  ) : null}
                </div>
              </div>
            ) : null}
          </section>

          <div className="extref-tip-line">
            <Lightbulb size={13} aria-hidden="true" />
            <span>
              示例提示：抓取前请确保浏览器已登录对应平台；本页不会读取登录态或发起任何抓取请求。
            </span>
          </div>
        </section>
      ) : (
        <section className="extref-card extref-card--pad extref-capture-card">
          <label className="extref-field-label" htmlFor="extref-links-input">
            作品链接直接采集（单条 / 多行批量示例）
          </label>
          <textarea
            id="extref-links-input"
            className="extref-textarea"
            rows={5}
            aria-label="作品链接输入"
            value={state.urlInput}
            disabled={linksBusy}
            placeholder={'请粘贴示例作品链接编号，支持每行一条批量输入，例如：\nxhs:note-coffee-01\ndouyin:video-stretch-02\nbili:BV1demo996'}
            onChange={(event) => dispatch({ type: 'set-url-input', urlInput: event.target.value })}
          />
          <div className="extref-textarea-meta">
            <span>已输入 {rawLinkLines.length} 条示例链接编号</span>
            <span>示例：仅本地解析编号与平台，不访问真实链接，也不读取 Cookie</span>
          </div>

          {linksBusy ? (
            <div className="extref-progress" role="status">
              <div className="extref-progress__head">
                <span>
                  <Loader2 size={13} className="extref-spin" /> 正在批量解析 {rawLinkLines.length} 条示例链接…
                </span>
                <span>成功 — · 失败 —</span>
              </div>
              <div className="extref-progress__track">
                <span className="extref-progress__bar" />
              </div>
              {rawLinkLines[0] ? (
                <div className="extref-progress__line">正在读取示例：{rawLinkLines[0]}</div>
              ) : null}
            </div>
          ) : null}

          <div className="extref-links-actions">
            <button
              type="button"
              className="extref-btn extref-btn--outline extref-btn--sm"
              disabled={linksBusy || !state.urlInput}
              onClick={() => dispatch({ type: 'clear-url-input' })}
            >
              清空输入
            </button>
            <button
              type="button"
              className="extref-btn extref-btn--primary"
              disabled={linksBusy || !state.urlInput.trim() || !connectionReady}
              onClick={onStartLinks}
            >
              {linksBusy ? (
                <>
                  <Loader2 size={15} className="extref-spin" /> 正在解析示例…
                </>
              ) : (
                <>
                  <Sparkles size={15} /> 开始采集
                </>
              )}
            </button>
          </div>
          <div className="extref-tip-line">
            <Lightbulb size={13} aria-hidden="true" />
            <span>
              示例编号规则：<code>xhs:</code> 小红书、<code>dy:</code> 抖音、<code>bili:</code>{' '}
              B站；无法识别或未登录平台的行计为失败，全部失败时会显示错误反馈。
            </span>
          </div>
        </section>
      )}

      {state.lastBatchResult ? (
        <section className="extref-result-card" data-testid="capture-result-card">
          <div className="extref-result-card__main">
            <span className="extref-result-card__icon">
              <CheckCircle2 size={20} />
            </span>
            <div className="extref-result-card__copy">
              <div className="extref-result-card__title-row">
                <strong>{state.lastBatchResult.title}</strong>
                <span className="extref-soft-badge extref-soft-badge--primary">
                  成功沉淀 {state.lastBatchResult.count} 篇示例素材
                </span>
              </div>
              <p>
                示例素材已加入本页素材库，并已打上本次采集任务标签，可直接查看或继续预览。
                {state.lastBatchResult.failedCount
                  ? ` 本次另有 ${state.lastBatchResult.failedCount} 条链接未能解析（示例）。`
                  : ''}
              </p>
              {(() => {
                const resultMaterials = state.materials.filter((material) =>
                  state.lastBatchResult!.itemIds.includes(material.id),
                )
                if (resultMaterials.length === 0) return null
                return (
                  <div className="extref-result-card__thumbs" aria-hidden="true">
                    {resultMaterials.slice(0, 5).map((material) => (
                      <img
                        key={material.id}
                        src={material.media.covers[0] ?? material.media.images[0] ?? ''}
                        alt=""
                        width={40}
                        height={50}
                      />
                    ))}
                    {resultMaterials.length > 5 ? <span>+{resultMaterials.length - 5}</span> : null}
                  </div>
                )
              })()}
            </div>
          </div>
          <button
            type="button"
            className="extref-btn extref-btn--primary extref-btn--sm"
            onClick={() => dispatch({ type: 'focus-batch-materials', batchId: state.lastBatchResult!.batchId })}
          >
            <Layers size={14} /> 查看本次素材 <ArrowRight size={14} />
          </button>
        </section>
      ) : null}

      <section className="extref-history-card" aria-label="最近采集记录">
        <div className="extref-history-card__head">
          <div>
            <h3 className="extref-section-title">
              <History size={15} /> 最近采集记录
            </h3>
            <p className="extref-history-card__desc">
              按时间倒序保留当前页面示例中的关键词抓取与链接采集记录；清空素材后记录仍在，可查看对应状态。
            </p>
          </div>
          <span className="extref-soft-badge">示例历史 · {state.captureHistory.length} 条</span>
        </div>
        <ul className="extref-history-list">
          {state.captureHistory.map((item) => {
            const linkedMaterials = historyMaterials(state.materials, item)
            const canView = item.status === 'completed' && Boolean(item.batchId) && linkedMaterials.length > 0
            const deleted = item.status === 'completed' && Boolean(item.batchId) && linkedMaterials.length === 0
            return (
              <li key={item.id} className="extref-history-row">
                <span className={`extref-history-row__icon extref-history-row__icon--${item.mode}`}>
                  {item.mode === 'keyword' ? <Search size={14} /> : <Link2 size={14} />}
                </span>
                <div className="extref-history-row__copy">
                  <div className="extref-history-row__title-row">
                    <strong>{item.title}</strong>
                    <span
                      className={`extref-status extref-status--${item.status}`}
                    >
                      {HISTORY_STATUS_LABEL[item.status]}
                    </span>
                  </div>
                  <span className="extref-history-row__meta">
                    {CAPTURE_MODE_LABELS[item.mode]} · {item.status === 'completed' ? `${item.count} 篇` : item.status === 'empty' ? '0 篇匹配' : '未解析出素材'} · {item.timeLabel}
                    {item.platformLabel ? ` · ${item.platformLabel}` : ''}
                  </span>
                </div>
                {canView ? (
                  <button
                    type="button"
                    className="extref-btn extref-btn--outline extref-btn--xs"
                    onClick={() => dispatch({ type: 'focus-batch-materials', batchId: item.batchId! })}
                  >
                    <Layers size={12} /> 查看素材
                  </button>
                ) : deleted ? (
                  <span className="extref-history-row__disabled">素材已清空</span>
                ) : (
                  <span className="extref-history-row__disabled">无素材可查看</span>
                )}
              </li>
            )
          })}
        </ul>
        <p className="extref-history-card__foot">
          历史项仅用于界面展示；观察完可前往素材库查看“按任务 / 按日期”的归档效果。
        </p>
      </section>
    </div>
  )
}
