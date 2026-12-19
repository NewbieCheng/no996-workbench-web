import { useState } from 'react'
import {
  ChevronRight,
  FolderOpen,
  Globe2,
  Puzzle,
  RotateCcw,
  ShieldCheck,
  Terminal,
  type LucideIcon,
} from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import {
  PERMISSION_OPTIONS,
  PERMISSION_RULES,
  type PermissionLevel,
  type PermissionRule,
} from './data.ts'
import {
  defaultPermissionLevels,
  permissionHint,
  permissionLabel,
  permissionTone,
  setPermissionLevel,
  summarizePermissionLevels,
  type PermissionLevels,
} from './logic.ts'
import { Note, PageLead, PageRoot, Pair, Pill, Segmented, StatusLine } from './Shared.tsx'

const RULE_ICONS: Readonly<Record<string, LucideIcon>> = {
  'file-access': FolderOpen,
  'run-command': Terminal,
  'plugin-permission': Puzzle,
  'network-access': Globe2,
}

/**
 * UI-07 · 权限审批。
 *
 * 仅切换工具执行授权规则的界面示例状态：不写真实权限、不调用审批或 DSH 接口，
 * 并明确区分工具执行权限与业务成果审核。
 */
export function PermissionsPage({ appearance, notify }: SuperPageProps) {
  const [levels, setLevels] = useState<PermissionLevels>(() => defaultPermissionLevels())
  const [selectedId, setSelectedId] = useState<string>(PERMISSION_RULES[0]?.id ?? '')

  const defaults = defaultPermissionLevels()
  const summary = summarizePermissionLevels(PERMISSION_RULES, levels)
  const modified = PERMISSION_RULES.some((rule) => (levels[rule.id] ?? rule.defaultLevel) !== defaults[rule.id])
  const selectedRule: PermissionRule = PERMISSION_RULES.find((rule) => rule.id === selectedId) ?? PERMISSION_RULES[0]!
  const selectedLevel = levels[selectedRule.id] ?? selectedRule.defaultLevel

  function choose(rule: PermissionRule, next: PermissionLevel): void {
    setSelectedId(rule.id)
    if ((levels[rule.id] ?? rule.defaultLevel) === next) {
      notify(`UI 预览：「${rule.name}」已经是「${permissionLabel(next)}」，未修改任何真实授权。`)
      return
    }
    setLevels((previous) => setPermissionLevel(previous, PERMISSION_RULES, rule.id, next))
    notify(
      `UI 预览：已把「${rule.name}」的示例规则切为「${permissionLabel(next)}」；`
      + '仅界面状态变化，未修改真实权限、DSH 配置或审批记录。',
    )
  }

  function resetRules(): void {
    setLevels(defaultPermissionLevels())
    notify('UI 预览：已把权限规则还原为默认示例值；未修改任何真实授权或配置。')
  }

  return (
    <PageRoot page="permissions" appearance={appearance}>
      <PageLead
        eyebrow="工具执行授权 · 仅界面示例"
        title="执行权限规则（示例）"
        text="这里管理本地工具的执行授权；文案和商品送审请前往「待我审核」，业务审核不代替工具权限。所有切换只改变界面示例，不修改真实授权。"
      >
        <Pill tone={modified ? 'warn' : 'muted'}>
          {modified ? '有未保存修改' : '示例规则'} · 询问 {summary.ask} / 允许 {summary.allow} / 禁止 {summary.block}
        </Pill>
      </PageLead>

      <div className="u07-layout">
        <section className="u07-pane" aria-label="权限规则列表">
          <div className="u07-pane-head">
            <div className="u07-pane-copy">
              <h3 className="u07-pane-title">工具执行规则</h3>
              <p className="u07-pane-desc">共 {summary.total} 条示例规则。选择某一档位后立即在本页显示，不会写入真实配置。</p>
            </div>
            <button type="button" className="u07-btn u07-btn-soft" onClick={resetRules}>
              <RotateCcw size={14} aria-hidden="true" />
              <span>恢复默认示例</span>
            </button>
          </div>

          <div className="u07-rule-list">
            {PERMISSION_RULES.map((rule) => {
              const level = levels[rule.id] ?? rule.defaultLevel
              const active = rule.id === selectedRule.id
              const Icon = RULE_ICONS[rule.id] ?? ShieldCheck
              return (
                <div
                  key={rule.id}
                  className={`u07-rule-card ${active ? 'is-selected' : ''}`}
                  data-ui07-rule={rule.id}
                  data-ui07-rule-level={level}
                >
                  <button
                    type="button"
                    className="u07-rule-head"
                    aria-pressed={active}
                    onClick={() => setSelectedId(rule.id)}
                  >
                    <span className="u07-row-glyph" aria-hidden="true"><Icon size={17} /></span>
                    <span className="u07-row-copy">
                      <span className="u07-row-title">{rule.name}</span>
                      <span className="u07-row-sub">{rule.summary}</span>
                    </span>
                    <span className="u07-row-side">
                      <span data-ui07-level-label={rule.id}><Pill tone={permissionTone(level)}>{permissionLabel(level)}</Pill></span>
                      <ChevronRight size={16} aria-hidden="true" />
                    </span>
                  </button>
                  <div className="u07-rule-control">
                    <Segmented
                      label={`${rule.name}的示例权限规则`}
                      name={`permission-${rule.id}`}
                      value={level}
                      options={PERMISSION_OPTIONS}
                      onChange={(next) => choose(rule, next)}
                    />
                    <span className="u07-field-hint">{permissionHint(level)}</span>
                  </div>
                </div>
              )
            })}
          </div>

          <Note tone="info">
            审批方式说明：这里只演示工具调用前的授权档位。真实接入时由服务端与 DSH 权限审批校验；业务成果的退回与通过仍属于「待我审核」。
          </Note>
        </section>

        <aside className="u07-pane u07-inspector" aria-label="所选权限规则详情">
          <div className="u07-pane-head">
            <div className="u07-pane-copy">
              <h3 className="u07-pane-title">规则详情</h3>
              <p className="u07-pane-desc">说明当前选中规则的用途、当前档位与影响范围。</p>
            </div>
            <Pill tone="muted">示例</Pill>
          </div>

          <div className="u07-ins-block" data-ui07-rule-detail={selectedRule.id}>
            <Pair label="规则名称">{selectedRule.name}</Pair>
            <Pair label="当前档位">
              <Pill tone={permissionTone(selectedLevel)}>{permissionLabel(selectedLevel)}</Pill>
            </Pair>
            <Pair label="说明">{selectedRule.detail}</Pair>
            <Pair label="影响范围">{selectedRule.impact}</Pair>
            <Pair label="适用空间">当前独立工作台 · 示例</Pair>
          </div>

          <div className="u07-option-notes">
            <h4 className="u07-sub-title">档位说明</h4>
            <ul className="u07-plain-list">
              {PERMISSION_OPTIONS.map((option) => (
                <li
                  key={option.value}
                  className={option.value === selectedLevel ? 'is-current' : ''}
                  data-ui07-option={option.value}
                >
                  <b>{option.label}</b>
                  <span>{option.hint}</span>
                </li>
              ))}
            </ul>
          </div>

          <StatusLine state="unsaved-preview">
            当前规则只保存在本页内存；未保存、未下发，也未修改真实权限或审批记录。
          </StatusLine>

          <Note tone="accent">
            {permissionHint(selectedLevel)}
          </Note>
        </aside>
      </div>
    </PageRoot>
  )
}
