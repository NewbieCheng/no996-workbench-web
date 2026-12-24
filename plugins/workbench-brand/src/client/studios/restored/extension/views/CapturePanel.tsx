/**
 * 爆款采集 Tab：关键词/链接本地表单、平台切换与条件面板。
 *
 * 受控展示组件：只更新宿主草稿里的采集表单；不发起搜索、抓取或伪造结果。
 */
import type { CSSProperties } from 'react'
import {
  Button,
  Input,
  Pressable,
  Select,
  TextArea,
} from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { Glyph } from '../icons.tsx'
import {
  MIN_COMMENTS_OPTIONS,
  MIN_LIKES_OPTIONS,
  PLATFORMS,
  STRATEGY_OPTIONS,
  clampLimit,
  labelOf,
  platformFilterFieldsFor,
  sortOptionsFor,
  timeOptionsFor,
  type PlatformFilterFieldId,
} from '../options.ts'
import type { CaptureFormPatch, CaptureFormState } from '../capture-form.ts'

export interface CapturePanelProps {
  readonly uid: string
  readonly captureDisabledId: string
  readonly settingsBodyId: string
  readonly capture: CaptureFormState
  readonly onPatch: (patch: CaptureFormPatch) => void
  readonly onSelectPlatform: (platform: CaptureFormState['platform']) => void
  readonly entriesCount: number
  readonly onViewMaterials: () => void
}

export function CapturePanel({
  uid, captureDisabledId, settingsBodyId, capture, onPatch, onSelectPlatform, entriesCount, onViewMaterials,
}: CapturePanelProps) {
  const sortOptions = sortOptionsFor(capture.platform)
  const timeOptions = timeOptionsFor(capture.platform)
  const settingsSummary = `${clampLimit(capture.limitInput)} 篇 · ${labelOf(STRATEGY_OPTIONS, capture.strategy)} · ${labelOf(sortOptions, capture.sortType)} · ${labelOf(timeOptions, capture.publishTime)}`
  const linkCount = capture.urlInput.split('\n').filter((line) => line.trim().length > 0).length
  const platformFilterControls: Record<
    PlatformFilterFieldId,
    { readonly value: string; readonly onChange: (value: string) => void }
  > = {
    xhsNoteType: { value: capture.xhsNoteType, onChange: (value) => onPatch({ xhsNoteType: value }) },
    xhsSearchRange: { value: capture.xhsSearchRange, onChange: (value) => onPatch({ xhsSearchRange: value }) },
    douyinContentType: { value: capture.douyinContentType, onChange: (value) => onPatch({ douyinContentType: value }) },
    douyinDuration: { value: capture.douyinDuration, onChange: (value) => onPatch({ douyinDuration: value }) },
    bilibiliDuration: { value: capture.bilibiliDuration, onChange: (value) => onPatch({ bilibiliDuration: value }) },
  }
  return (
          <div
            className="rext-panel rext-capture"
            role="tabpanel"
            id={`${uid}-panel-capture`}
            aria-labelledby={`${uid}-tab-capture`}
            data-rext-panel="capture"
          >
            {capture.captureMode === 'keyword' ? (
              <div className="rext-captureCard">
                {/* Core keyword input + disabled primary action */}
                <div className="rext-searchRow">
                  <div className="rext-inputWrap">
                    <span className="rext-inputIcon" aria-hidden="true">
                      <Glyph name="search" size={17} />
                    </span>
                    <Input
                      className="rext-input rext-input--lg"
                      type="search"
                      value={capture.keyword}
                      maxLength={80}
                      placeholder="输入要抓取的关键词，如：AI副业 / 减脂食谱 / 穿搭公式 / 水煮肉片"
                      aria-label="采集关键词"
                      onChange={(event) => onPatch({ keyword: event.target.value })}
                    />
                  </div>
                  <Button
                    className="rext-btn rext-btn--primary rext-btn--lg"
                    variant="primary"
                    disabled
                    aria-describedby={captureDisabledId}
                  >
                    <Glyph name="sparkles" size={14} /> 开始抓取（待接入）
                  </Button>
                </div>
                <p id={captureDisabledId} className="rext-inlineNote">
                  未连接浏览器扩展与采集服务：关键词只保留在本页输入框，不会发起搜索、抓取或生成示例结果。
                </p>

                {/* Target platform cards */}
                <div className="rext-platformBlock">
                  <div className="rext-fieldLabel">选择采集目标平台（仅本地预览）</div>
                  <div className="rext-platformGrid" role="group" aria-label="采集目标平台">
                    {PLATFORMS.map((item) => {
                      const selected = capture.platform === item.id
                      return (
                        <Pressable
                          key={item.id}
                          type="button"
                          className={`rext-platformCard${selected ? ' is-selected' : ''}`}
                          style={{ '--rext-platform-color': item.accent } as CSSProperties}
                          aria-pressed={selected}
                          data-rext-platform={item.id}
                          onClick={() => onSelectPlatform(item.id)}
                        >
                          <span
                            className="rext-platformMark"
                            data-platform={item.id}
                            aria-hidden="true"
                          >
                            {item.mark}
                          </span>
                          <span className="rext-platformCopy">
                            <span className="rext-platformName">
                              {item.name}
                              <span className="rext-platformLogin">登录态待接入</span>
                            </span>
                            <span className="rext-platformTag">{item.tag}</span>
                          </span>
                          <span className="rext-platformCheck" aria-hidden="true">
                            {selected ? <Glyph name="checkCircle" size={16} /> : null}
                          </span>
                        </Pressable>
                      )
                    })}
                  </div>
                </div>

                {/* Collapsible capture settings (main branch wb-capture-settings) */}
                <section
                  className="wb-capture-settings"
                  aria-label="采集条件"
                >
                  <Button
                    className="wb-capture-settings__head"
                    aria-expanded={capture.settingsOpen}
                    aria-controls={settingsBodyId}
                    onClick={() => onPatch({ settingsOpen: !capture.settingsOpen })}
                  >
                    <span className="wb-capture-settings__head-main">
                      <span className="wb-capture-settings__title">采集条件</span>
                      {!capture.settingsOpen ? (
                        <span className="wb-capture-settings__summary">{settingsSummary}</span>
                      ) : null}
                    </span>
                    <span className="wb-capture-settings__chevron" aria-hidden="true">
                      <Glyph name="chevronDown" size={16} />
                    </span>
                  </Button>

                  {capture.settingsOpen ? (
                    <div className="wb-capture-settings__body" id={settingsBodyId}>
                      <div className="wb-capture-settings__grid">
                        <label className="wb-capture-settings-field wb-capture-settings-field--limit">
                          <span className="wb-capture-settings-label">条数</span>
                          <Input
                            className="rext-input rext-input--sm"
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={50}
                            value={capture.limitInput}
                            aria-label="采集条数（最多 50）"
                            onChange={(event) =>
                              onPatch({ limitInput: event.target.value.replace(/[^\d]/g, '').slice(0, 2) })
                            }
                            onBlur={() => onPatch({ limitInput: String(clampLimit(capture.limitInput)) })}
                          />
                        </label>
                        <label className="wb-capture-settings-field">
                          <span className="wb-capture-settings-label">策略</span>
                          <Select
                            variant="field"
                            ariaLabel="策略"
                            value={capture.strategy}
                            options={STRATEGY_OPTIONS}
                            onChange={(value) => onPatch({ strategy: value })}
                          />
                        </label>
                        <label className="wb-capture-settings-field">
                          <span className="wb-capture-settings-label">排序</span>
                          <Select
                            variant="field"
                            ariaLabel="排序"
                            value={capture.sortType}
                            options={sortOptions}
                            onChange={(value) => onPatch({ sortType: value })}
                          />
                        </label>
                        <label className="wb-capture-settings-field">
                          <span className="wb-capture-settings-label">时间</span>
                          <Select
                            variant="field"
                            ariaLabel="时间"
                            value={capture.publishTime}
                            options={timeOptions}
                            onChange={(value) => onPatch({ publishTime: value })}
                          />
                        </label>
                        <label className="wb-capture-settings-field">
                          <span className="wb-capture-settings-label">点赞</span>
                          <Select
                            variant="field"
                            ariaLabel="点赞"
                            value={capture.minLikes}
                            options={MIN_LIKES_OPTIONS}
                            onChange={(value) => onPatch({ minLikes: value })}
                          />
                        </label>
                        <label className="wb-capture-settings-field">
                          <span className="wb-capture-settings-label">评论</span>
                          <Select
                            variant="field"
                            ariaLabel="评论"
                            value={capture.minComments}
                            options={MIN_COMMENTS_OPTIONS}
                            onChange={(value) => onPatch({ minComments: value })}
                          />
                        </label>
                        {platformFilterFieldsFor(capture.platform).map((field) => {
                          const control = platformFilterControls[field.id]
                          return (
                            <label key={field.id} className="wb-capture-settings-field">
                              <span className="wb-capture-settings-label">{field.label}</span>
                              <Select
                                variant="field"
                                ariaLabel={field.label}
                                value={control.value}
                                options={field.options}
                                onChange={control.onChange}
                              />
                            </label>
                          )
                        })}
                      </div>
                      <p className="rext-settingsNote">
                        调整条件不会触发采集。
                      </p>
                    </div>
                  ) : null}
                </section>

                <div className="rext-tipRow">
                  <span>提示：抓取前需先在浏览器登录对应平台；当前阶段尚未接入登录态、采集策略与抓取能力。</span>
                </div>
              </div>
            ) : (
              <div className="rext-captureCard">
                <div className="rext-cardHeadRow">
                  <div>
                    <h3 className="rext-cardTitle">作品链接直接采集（单条 / 多行批量）</h3>
                    <p className="rext-cardSub">
                      支持粘贴抖音、小红书、B站作品链接，每行一条；当前阶段仅本地输入，不会解析或访问链接。
                    </p>
                  </div>
                  <span className="rext-pill">支持多行批量</span>
                </div>
                <TextArea
                  className="rext-textareaField"
                  textareaClassName="rext-textarea"
                  rows={4}
                  value={capture.urlInput}
                  maxLength={20000}
                  spellCheck={false}
                  placeholder={'请粘贴作品链接，支持多行批量输入，例如：\nv.douyin.com/…\nxiaohongshu.com/explore/…\nbilibili.com/video/BV…'}
                  aria-label="作品链接"
                  onChange={(event) => onPatch({ urlInput: event.target.value })}
                />
                <div className="rext-linksMeta">
                  <span>已输入 {linkCount} 条链接</span>
                  <span>链接只保留在本页输入框，不会发送到网络</span>
                </div>
                <div className="rext-formActions">
                  <Button
                    className="rext-btn rext-btn--outline rext-btn--sm"
                    variant="outline"
                    disabled={!capture.urlInput}
                    onClick={() => onPatch({ urlInput: '' })}
                  >
                    清空输入
                  </Button>
                  <Button
                    className="rext-btn rext-btn--primary"
                    variant="primary"
                    disabled
                    aria-describedby={`${uid}-links-note`}
                  >
                    <Glyph name="sparkles" size={14} /> 开始采集（待接入）
                  </Button>
                </div>
                <p id={`${uid}-links-note`} className="rext-inlineNote">
                  未连接浏览器扩展与采集服务：不会读取链接、不会产生采集任务、进度或素材回执。
                </p>
              </div>
            )}

            {/* Honest results placeholder (no fabricated captured items) */}
            <div className="rext-resultEmpty" data-rext-capture-result="empty">
              <span className="rext-emptyIcon" aria-hidden="true">
                <Glyph name="folder" size={26} />
              </span>
              <div>
                <strong>尚无采集结果</strong>
                <p>
                  当前阶段未连接扩展与采集服务，本页不会生成示例作品、下载链接或采集回执。已有素材引用来自宿主上下文，可在素材库查看。
                </p>
              </div>
              <Button
                className="rext-btn rext-btn--outline rext-btn--sm"
                variant="outline"
                onClick={onViewMaterials}
              >
                查看素材库{entriesCount ? `（${entriesCount}）` : ''}
              </Button>
            </div>

            <section className="rext-accountsCard" aria-labelledby={`${uid}-accounts-title`}>
              <div className="rext-cardHeadRow">
                <h3 className="rext-cardTitle" id={`${uid}-accounts-title`}>
                  平台账号登录态
                </h3>
                <span className="rext-pill">仅展示 · 待接入</span>
              </div>
              <ul className="rext-accountList">
                {PLATFORMS.map((item) => (
                  <li key={item.id} className="rext-accountRow">
                    <span
                      className="rext-platformMark rext-platformMark--sm"
                      data-platform={item.id}
                      aria-hidden="true"
                    >
                      {item.mark}
                    </span>
                    <span className="rext-accountName">{item.name}</span>
                    <span className="rext-accountState">未接入登录态检测</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
  )
}
