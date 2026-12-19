import { useState } from 'react'
import { Monitor, Moon, RefreshCw, RotateCcw, Save, Sparkles, Sun } from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import {
  DAMAGED_PREFERENCE_SAMPLE,
  DEFAULT_PREFERENCES,
  PREFERENCE_OPTIONS,
  type DisplayPreferences,
} from './data.ts'
import { normalizePreferences, optionLabel, preferencesEqual } from './logic.ts'
import { Note, PageLead, PageRoot, Pair, Pill, Segmented, StatusLine, ToggleRow } from './Shared.tsx'

/**
 * UI-07 · 偏好设置。
 *
 * 外观只读取 SuperPageProps.appearance（只读）：不在页面内改全局主题、不写全局样式；
 * 通用偏好可在本页表单编辑，但只保存在组件内存，点击保存只给出诚实说明，不伪造保存。
 */
export function SettingsPage({ appearance, notify }: SuperPageProps) {
  const [prefs, setPrefs] = useState<DisplayPreferences>(DEFAULT_PREFERENCES)
  const [baseline, setBaseline] = useState<DisplayPreferences>(DEFAULT_PREFERENCES)
  const [repaired, setRepaired] = useState<readonly string[]>([])

  const dirty = !preferencesEqual(prefs, baseline)

  function update(patch: Partial<DisplayPreferences>): void {
    setPrefs((previous) => ({ ...previous, ...patch }))
  }

  function explainAppearance(kind: 'theme' | 'glow'): void {
    if (kind === 'theme') {
      notify(
        `UI 预览：外观由外壳顶栏统一控制，本页只能读取 appearance.dark=${String(appearance.dark)}，`
        + '不会直接改写全局主题或写入配置；请使用顶栏的明暗按钮切换。',
      )
      return
    }
    notify(
      `UI 预览：炫光由外壳顶栏统一控制，本页只能读取 appearance.glow=${String(appearance.glow)}，`
      + '不会直接改写外壳样式或写入配置；请使用顶栏的炫光按钮切换。',
    )
  }

  function previewSave(): void {
    notify(
      'UI 预览：设置未保存——离线预览不写入本地存储、个人配置或服务端，'
      + '当前修改只保留在本页内存，刷新即还原。',
    )
  }

  function resetDefaults(): void {
    setPrefs(DEFAULT_PREFERENCES)
    setBaseline(DEFAULT_PREFERENCES)
    setRepaired([])
    notify('UI 预览：已把本页表单还原为默认示例值；未写入任何真实配置。')
  }

  function loadDamagedSample(): void {
    const result = normalizePreferences(DAMAGED_PREFERENCE_SAMPLE)
    setPrefs(result.preferences)
    setRepaired(result.repaired)
    notify(
      `UI 预览：已读取一份损坏示例（仅本地演示），${result.repaired.length} 项异常值已回退默认`
      + `（${result.repaired.join('、')}）；未读取真实配置，也未写入任何存储。`,
    )
  }

  return (
    <PageRoot page="settings" appearance={appearance}>
      <PageLead
        eyebrow="全局偏好 · 仅当前预览"
        title="工作台偏好"
        text="调整界面显示方式。以下均为离线示例：修改只保留在本页内存，不读取也不写入个人配置。"
      >
        <Pill tone="muted" icon={<Monitor size={13} aria-hidden="true" />}>
          外壳外观：{appearance.dark ? '深色' : '浅色'} · 炫光{appearance.glow ? '开启' : '关闭'}
        </Pill>
      </PageLead>

      <div className="u07-layout">
        <section className="u07-pane" aria-label="偏好设置表单">
          <div className="u07-pane-head">
            <div className="u07-pane-copy">
              <h3 className="u07-pane-title">外观与显示</h3>
              <p className="u07-pane-desc">外观来自外壳注入的只读 appearance；本页不直接改写全局主题。</p>
            </div>
            <Pill tone="accent">只读状态</Pill>
          </div>

          <div className="u07-status-grid">
            <div className="u07-status-card" data-ui07-appearance="theme">
              <span className="u07-status-icon" aria-hidden="true">
                {appearance.dark ? <Moon size={17} /> : <Sun size={17} />}
              </span>
              <div className="u07-status-copy">
                <small>明暗主题</small>
                <b data-ui07-current-theme={appearance.dark ? 'dark' : 'light'}>
                  {appearance.dark ? '深色' : '浅色'}
                </b>
                <p>当前外壳为{appearance.dark ? '深色' : '浅色'}模式，页面颜色随语义令牌自动切换。</p>
              </div>
              <button type="button" className="u07-btn u07-btn-soft" onClick={() => explainAppearance('theme')}>
                <Moon size={14} aria-hidden="true" />
                <span>如何切换明暗</span>
              </button>
            </div>

            <div className="u07-status-card" data-ui07-appearance="glow">
              <span className={`u07-status-icon ${appearance.glow ? 'is-on' : ''}`} aria-hidden="true">
                <Sparkles size={17} />
              </span>
              <div className="u07-status-copy">
                <small>背景炫光</small>
                <b data-ui07-current-glow={appearance.glow ? 'on' : 'off'}>
                  {appearance.glow ? '炫光开启' : '炫光关闭'}
                </b>
                <p>炫光只影响外壳背景，不改变文字对比；开关同样由外壳顶栏控制。</p>
              </div>
              <button type="button" className="u07-btn u07-btn-soft" onClick={() => explainAppearance('glow')}>
                <Sparkles size={14} aria-hidden="true" />
                <span>如何切换炫光</span>
              </button>
            </div>
          </div>

          <Note tone="info">
            主题与炫光不在此页写入：请使用外壳顶栏按钮切换，本页读取 appearance 并同步显示当前状态。
          </Note>

          {repaired.length > 0 ? (
            <Note tone="warn" icon={<RefreshCw size={14} aria-hidden="true" />}>
              <b>损坏示例已回退默认：</b>
              {repaired.join('、')} 为无法识别的示例值，已按安全默认值显示；不会影响任何真实配置或存储。
            </Note>
          ) : null}

          <div className="u07-form-grid">
            <label className="u07-field" data-ui07-field="language">
              <span className="u07-field-label">界面语言</span>
              <select
                className="u07-select"
                value={prefs.language}
                onChange={(event) => update({ language: event.target.value as DisplayPreferences['language'] })}
              >
                {PREFERENCE_OPTIONS.language.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
              <span className="u07-field-hint">只记录本页示例值，不会切换真实语言包。</span>
            </label>

            <div className="u07-field" data-ui07-field="density">
              <span className="u07-field-label">界面密度</span>
              <Segmented
                label="界面密度（仅预览）"
                name="density"
                value={prefs.density}
                options={PREFERENCE_OPTIONS.density}
                onChange={(value) => update({ density: value })}
              />
              <span className="u07-field-hint">示例字段，不会压缩或改变外壳布局。</span>
            </div>

            <div className="u07-field" data-ui07-field="fontScale">
              <span className="u07-field-label">字号</span>
              <Segmented
                label="字号（仅预览）"
                name="fontScale"
                value={prefs.fontScale}
                options={PREFERENCE_OPTIONS.fontScale}
                onChange={(value) => update({ fontScale: value })}
              />
              <span className="u07-field-hint">示例字段；真实文本缩放由浏览器与系统设置决定。</span>
            </div>
          </div>

          <div className="u07-toggle-list">
            <ToggleRow
              name="reduceMotion"
              label="减少动态效果（示例）"
              description="仅记录本页示例偏好；真实环境由系统或外壳的无障碍设置控制。"
              checked={prefs.reduceMotion}
              onChange={(value) => update({ reduceMotion: value })}
            />
            <ToggleRow
              name="keepDraft"
              label="切换页面时保留草稿（示例）"
              description="外壳当前已保留各页草稿；这里只是偏好展示，不会改变真实行为。"
              checked={prefs.keepDraft}
              onChange={(value) => update({ keepDraft: value })}
            />
          </div>
        </section>

        <aside className="u07-pane u07-inspector" aria-label="偏好摘要与保存说明">
          <div className="u07-pane-head">
            <div className="u07-pane-copy">
              <h3 className="u07-pane-title">当前偏好摘要</h3>
              <p className="u07-pane-desc">摘要随本页表单即时变化；这不是已生效或已保存的配置。</p>
            </div>
            <Pill tone={dirty ? 'warn' : 'muted'}>{dirty ? '有未保存修改' : '未保存 · 仅预览'}</Pill>
          </div>

          <div className="u07-ins-block" data-ui07-prefs-summary="true">
            <Pair label="界面语言">{optionLabel(PREFERENCE_OPTIONS.language, prefs.language)}</Pair>
            <Pair label="界面密度">{optionLabel(PREFERENCE_OPTIONS.density, prefs.density)}</Pair>
            <Pair label="字号">{optionLabel(PREFERENCE_OPTIONS.fontScale, prefs.fontScale)}</Pair>
            <Pair label="减少动态效果">{prefs.reduceMotion ? '开启（示例）' : '关闭（示例）'}</Pair>
            <Pair label="切页保留草稿">{prefs.keepDraft ? '开启（示例）' : '关闭（示例）'}</Pair>
          </div>

          <div className="u07-action-row">
            <button type="button" className="u07-btn u07-btn-primary" data-ui07-save="true" onClick={previewSave}>
              <Save size={15} aria-hidden="true" />
              <span>保存偏好（预览）</span>
            </button>
            <button type="button" className="u07-btn u07-btn-soft" onClick={resetDefaults}>
              <RotateCcw size={15} aria-hidden="true" />
              <span>恢复默认示例</span>
            </button>
          </div>

          <StatusLine state="unsaved-preview">
            保存状态：未保存 · 离线预览不写存储，点击保存只会给出说明。
          </StatusLine>

          <button type="button" className="u07-btn u07-btn-ghost u07-btn-left" onClick={loadDamagedSample}>
            <RefreshCw size={14} aria-hidden="true" />
            <span>读取损坏示例（本地演示）</span>
          </button>

          <Note tone="info">
            数据说明：外观状态来自 SuperPageProps.appearance；示例偏好不读取浏览器存储、个人配置或服务端。
          </Note>
        </aside>
      </div>
    </PageRoot>
  )
}
