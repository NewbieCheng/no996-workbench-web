import { useState } from 'react'
import { ChevronRight, Info, Lightbulb } from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import {
  DEFAULT_SCOPE_ENABLED,
  SAMPLE_RULES,
  SCOPE_DEFINITIONS,
  type ScopeLevel,
} from './data.ts'
import { countEnabledFlags, toggleFlag } from './model.ts'
import { PageLead, Pill, SCOPE_LABELS, ScopeTag } from './Shared.tsx'

export function ScopePage({ notify }: SuperPageProps) {
  const [activeScope, setActiveScope] = useState<ScopeLevel>('global')
  const [enabled, setEnabled] = useState<Readonly<Record<string, boolean>>>(DEFAULT_SCOPE_ENABLED)

  const activeDef = SCOPE_DEFINITIONS.find((item) => item.id === activeScope) ?? SCOPE_DEFINITIONS[0]
  const scopeRules = SAMPLE_RULES.filter((rule) => rule.scope === activeScope)
  const totalEnabled = countEnabledFlags(SAMPLE_RULES.map((rule) => rule.id), enabled)

  const toggleRule = (ruleId: string, title: string): void => {
    const willEnable = !enabled[ruleId]
    setEnabled((previous) => toggleFlag(previous, ruleId))
    const scopeLabel = SCOPE_LABELS[SAMPLE_RULES.find((rule) => rule.id === ruleId)?.scope ?? 'global']
    notify(`UI 预览：已${willEnable ? '打开' : '关闭'}「${title}」的引用预览开关（${scopeLabel}）；只改变本页计数，不会修改真实注入范围或写入记忆库。`)
  }

  return (
    <div className="u04 u04-scope">
      <PageLead
        eyebrow="范围示意 · 全局 → 项目 → 当前会话"
        text="范围越窄，使用对象越具体。全局入口只代表可以被找到，不代表每次对话都会自动带入；开关仅作离线预览。"
      >
        <span className="u04-readout" role="status" aria-live="polite">
          本次预计引用 <strong>{totalEnabled}</strong> / {SAMPLE_RULES.length} 条
          <em>离线预览</em>
        </span>
      </PageLead>

      <div className="u04-workbench">
        <section className="u04-card u04-pane" aria-label="作用范围层级">
          <div className="u04-pane-head">
            <div className="u04-pane-copy">
              <h2>哪些记忆可以被引用？</h2>
              <p>从全局到本次会话，选择层级查看可被引用的规则与默认启用情况。</p>
            </div>
            <Pill tone="accent">离线样例</Pill>
          </div>

          <div className="u04-scope-list">
            {SCOPE_DEFINITIONS.map((def, index) => {
              const rules = SAMPLE_RULES.filter((rule) => rule.scope === def.id)
              const enabledCount = countEnabledFlags(rules.map((rule) => rule.id), enabled)
              const active = activeScope === def.id
              return (
                <button
                  key={def.id}
                  type="button"
                  className="u04-row u04-scope-row"
                  aria-pressed={active}
                  onClick={() => setActiveScope(def.id)}
                >
                  <span className="u04-scope-index" aria-hidden="true">{index + 1}</span>
                  <span className="u04-row-copy">
                    <span className="u04-row-title-line">
                      <span className="u04-row-title">{def.label}</span>
                      <ScopeTag scope={def.id} muted={!active} />
                      <span className="u04-scope-count">{enabledCount} / {rules.length} 条参与预览</span>
                    </span>
                    <span className="u04-row-sub">{def.caption}</span>
                    <span className="u04-row-meta">{def.useMode}</span>
                  </span>
                  <ChevronRight className="u04-row-chevron" size={16} aria-hidden="true" />
                </button>
              )
            })}
          </div>

          <div className="u04-scope-track" aria-hidden="true">
            <span className="u04-scope-track-node">全局</span>
            <i />
            <span className="u04-scope-track-node">项目</span>
            <i />
            <span className="u04-scope-track-node">当前会话</span>
          </div>

          <div className="u04-hint">
            <Info size={15} aria-hidden="true" />
            <p>离线预览不读取 MyBrain 或 memory-engine 的真实范围配置；这些层级与数量均为虚构样例，仅用于说明交互。</p>
          </div>
        </section>

        <aside className="u04-card u04-detail" aria-label="范围详情">
          <div className="u04-detail-head">
            <span className="u04-eyebrow">范围详情</span>
            <ScopeTag scope={activeDef.id} />
          </div>
          <h3 className="u04-detail-title">{activeDef.label} · {activeDef.caption}</h3>
          <p className="u04-detail-summary">{activeDef.description}</p>

          <dl className="u04-facts">
            <div>
              <dt>取用方式</dt>
              <dd>{activeDef.useMode}</dd>
            </div>
            <div>
              <dt>可见对象</dt>
              <dd>{activeDef.visibility}</dd>
            </div>
            <div>
              <dt>边界提示</dt>
              <dd>{activeDef.boundary}</dd>
            </div>
          </dl>

          <div className="u04-detail-section">
            <div className="u04-section-head">
              <span className="u04-mini-label">该范围下的规则</span>
              <Pill tone="neutral">{scopeRules.length} 条示例</Pill>
            </div>
            <ul className="u04-switch-list">
              {scopeRules.map((rule) => {
                const on = Boolean(enabled[rule.id])
                return (
                  <li key={rule.id} className="u04-switch-row">
                    <div className="u04-switch-copy">
                      <span className="u04-switch-title">{rule.title}</span>
                      <span className="u04-switch-sub">{rule.summary}</span>
                    </div>
                    <span className={`u04-switch-state${on ? ' is-on' : ''}`}>{on ? '参与预览' : '不自动注入'}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={on}
                      aria-label={`${rule.title}：是否参与本次引用预览`}
                      className="u04-switch"
                      onClick={() => toggleRule(rule.id, rule.title)}
                    >
                      <span className="u04-switch-thumb" aria-hidden="true" />
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="u04-hint">
            <Lightbulb size={15} aria-hidden="true" />
            <p>开关只改变本页的离线预览计数：不修改真实注入范围，也不写入 MyBrain 或 memory-engine。</p>
          </div>
        </aside>
      </div>
    </div>
  )
}
