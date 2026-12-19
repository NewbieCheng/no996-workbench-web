import { useState } from 'react'
import {
  Check,
  ChevronRight,
  CircleAlert,
  Download,
  FolderOpen,
  Package,
  Power,
  Puzzle,
  RotateCcw,
  X,
  type LucideIcon,
} from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import {
  INSTALL_SOURCE_LABELS,
  PLUGIN_PACKAGES,
  SAMPLE_PLUGINS,
  type InstallSourceKind,
  type PluginInfo,
  type PluginPackageSample,
} from './data.ts'
import {
  INITIAL_INSTALL_STATE,
  backToSource,
  beginInstall,
  chooseInstallPackage,
  confirmInstallPreview,
  installPackage,
  pluginStatusMeta,
  setInstallConfirmed,
  togglePluginStatus,
  type InstallFlowState,
  type InstallStage,
} from './logic.ts'
import { Note, PageLead, PageRoot, Pair, Pill, StatusLine } from './Shared.tsx'

const SOURCE_ICONS: Readonly<Record<InstallSourceKind, LucideIcon>> = {
  local: FolderOpen,
  shared: Package,
  market: Download,
}

const INSTALL_STEPS = [
  { key: 'source', label: '01 选择来源' },
  { key: 'review', label: '02 核对兼容性与权限' },
  { key: 'result', label: '03 确认结果' },
] as const

function stageIndex(stage: InstallStage): number {
  if (stage === 'source') return 0
  if (stage === 'review' || stage === 'blocked') return 1
  if (stage === 'result') return 2
  return 0
}

export interface PluginInstallFlowProps {
  readonly state: InstallFlowState
  readonly packages: readonly PluginPackageSample[]
  onChooseSource(packageId: string): void
  onBack(): void
  onConfirmedChange(confirmed: boolean): void
  onConfirm(): void
  onDone(): void
}

/**
 * 安装状态流程 UI：选择来源 → 核对兼容性与权限 → 确认（预览）→ 诚实的「安装未执行」结果页。
 * 不兼容的包会进入 blocked 并被阻断；任何分支都不安装、不下载、不写文件。
 */
export function PluginInstallFlow({
  state,
  packages,
  onChooseSource,
  onBack,
  onConfirmedChange,
  onConfirm,
  onDone,
}: PluginInstallFlowProps) {
  if (state.stage === 'idle') return null

  const pkg = installPackage(state, packages)
  const activeIndex = stageIndex(state.stage)

  return (
    <div className="u07-install" data-ui07-install-stage={state.stage}>
      <div className="u07-pane-head">
        <div className="u07-pane-copy">
          <h3 className="u07-pane-title">安装插件（仅预览流程）</h3>
          <p className="u07-pane-desc">先核对来源、兼容性与申请权限，再决定是否安装；此流程不会真的安装任何东西。</p>
        </div>
        <Pill tone="muted">不执行安装</Pill>
      </div>

      <ol className="u07-steps" aria-label="安装预览步骤">
        {INSTALL_STEPS.map((step, index) => (
          <li
            key={step.key}
            className="u07-step"
            data-active={index === activeIndex}
            data-done={index < activeIndex}
          >
            {index < activeIndex
              ? <Check size={12} aria-hidden="true" />
              : <span className="u07-step-index" aria-hidden="true">{index + 1}</span>}
            <span>{step.label}</span>
          </li>
        ))}
      </ol>

      {state.stage === 'source' ? (
        <>
          <Note tone="accent">
            选择一份示例插件包以查看核对流程；不会读取本地文件、下载插件或执行包内脚本。
          </Note>
          <div className="u07-package-list" role="group" aria-label="选择示例插件包">
            {packages.map((item) => {
              const Icon = SOURCE_ICONS[item.sourceKind]
              return (
                <button
                  key={item.id}
                  type="button"
                  className="u07-row u07-package-row"
                  data-ui07-package={item.id}
                  onClick={() => onChooseSource(item.id)}
                >
                  <span className="u07-row-glyph" aria-hidden="true"><Icon size={17} /></span>
                  <span className="u07-row-copy">
                    <span className="u07-row-title-line">
                      <span className="u07-row-title">{item.name}</span>
                      <Pill tone={item.compatible ? 'neutral' : 'danger'}>
                        {item.compatible ? '示例包' : '不兼容示例'}
                      </Pill>
                    </span>
                    <span className="u07-row-sub">
                      {INSTALL_SOURCE_LABELS[item.sourceKind]} · {item.sourceLabel} · {item.version}
                    </span>
                    <span className="u07-row-meta">{item.permissions.join(' / ')}</span>
                  </span>
                  <span className="u07-row-side"><ChevronRight size={16} aria-hidden="true" /></span>
                </button>
              )
            })}
          </div>
          <div className="u07-action-row">
            <button type="button" className="u07-btn u07-btn-soft" onClick={onDone}>
              <X size={14} aria-hidden="true" /><span>取消安装</span>
            </button>
          </div>
        </>
      ) : null}

      {pkg && state.stage === 'review' ? (
        <>
          <div className="u07-ins-block">
            <Pair label="插件名称">{pkg.name}</Pair>
            <Pair label="来源">{pkg.sourceLabel}（{INSTALL_SOURCE_LABELS[pkg.sourceKind]}）</Pair>
            <Pair label="版本">{pkg.version}</Pair>
            <Pair label="兼容性">{pkg.compatibility}</Pair>
            <Pair label="申请权限">
              <span className="u07-chip-row">
                {pkg.permissions.map((item) => <span className="u07-chip" key={item}>{item}</span>)}
              </span>
            </Pair>
            <Pair label="作用范围">{pkg.scopeNote}</Pair>
          </div>

          <Note tone="ok">
            示例核对结果已通过：来源与版本信息为界面占位，未真正读取插件包、未验证签名或包内代码。
          </Note>

          <label className="u07-check">
            <input
              type="checkbox"
              checked={state.confirmed}
              onChange={(event) => onConfirmedChange(event.target.checked)}
              data-ui07-install-confirm="true"
            />
            <span>我已知晓这是离线预览，并已核对来源、版本与申请权限（不会真的安装）。</span>
          </label>

          <div className="u07-action-row">
            <button
              type="button"
              className="u07-btn u07-btn-primary"
              data-ui07-install-confirm-button="true"
              disabled={!state.confirmed}
              onClick={onConfirm}
            >
              <Download size={15} aria-hidden="true" /><span>确认安装（预览）</span>
            </button>
            <button type="button" className="u07-btn u07-btn-soft" onClick={onBack}>
              <RotateCcw size={14} aria-hidden="true" /><span>返回选择来源</span>
            </button>
            <button type="button" className="u07-btn u07-btn-ghost" onClick={onDone}>
              <X size={14} aria-hidden="true" /><span>取消安装</span>
            </button>
          </div>

          <Note tone="info">
            勾选与确认只是流程演示：不会安装、启用或写入任何插件，也不会修改任何配置文件。
          </Note>
        </>
      ) : null}

      {pkg && state.stage === 'blocked' ? (
        <>
          <div className="u07-ins-block">
            <Pair label="插件名称">{pkg.name}</Pair>
            <Pair label="来源">{pkg.sourceLabel}（{INSTALL_SOURCE_LABELS[pkg.sourceKind]}）</Pair>
            <Pair label="版本">{pkg.version}</Pair>
            <Pair label="申请权限">
              <span className="u07-chip-row">
                {pkg.permissions.map((item) => <span className="u07-chip" key={item}>{item}</span>)}
              </span>
            </Pair>
          </div>

          <Note tone="danger" icon={<CircleAlert size={14} aria-hidden="true" />}>
            <b>兼容性检查未通过（示例），已阻断安装：</b>
            <ul className="u07-issues">
              {pkg.issues.map((issue) => <li key={issue}>{issue}</li>)}
            </ul>
          </Note>

          <div className="u07-action-row">
            <button type="button" className="u07-btn u07-btn-primary" onClick={onBack}>
              <RotateCcw size={14} aria-hidden="true" /><span>重新选择来源</span>
            </button>
            <button type="button" className="u07-btn u07-btn-soft" onClick={onDone}>
              <X size={14} aria-hidden="true" /><span>取消安装</span>
            </button>
          </div>

          <Note tone="info">
            检查失败只影响这一个示例插件：没有安装或修改任何插件，也没有修改其他插件的状态。
          </Note>
        </>
      ) : null}

      {pkg && state.stage === 'result' ? (
        <>
          <Note tone="ok" icon={<Check size={14} aria-hidden="true" />}>
            <b>安装未执行 · 离线预览：</b>
            界面只完成了流程演示，没有安装该插件，也没有写入插件目录或配置文件。
          </Note>

          <div className="u07-ins-block">
            <Pair label="插件名称">{pkg.name}</Pair>
            <Pair label="来源">{pkg.sourceLabel}（{INSTALL_SOURCE_LABELS[pkg.sourceKind]}）</Pair>
            <Pair label="版本">{pkg.version}</Pair>
            <Pair label="申请权限">
              <span className="u07-chip-row">
                {pkg.permissions.map((item) => <span className="u07-chip" key={item}>{item}</span>)}
              </span>
            </Pair>
          </div>

          <ul className="u07-flow-summary">
            <li><Check size={14} aria-hidden="true" /><span>已选择示例来源并核对信息（未读取真实文件）</span></li>
            <li><Check size={14} aria-hidden="true" /><span>已在界面确认权限清单（仅预览勾选）</span></li>
            <li><X size={14} aria-hidden="true" /><span>未写入插件目录、未修改配置、未调用安装接口</span></li>
          </ul>

          <div className="u07-action-row">
            <button type="button" className="u07-btn u07-btn-primary" data-ui07-install-done="true" onClick={onDone}>
              <Check size={15} aria-hidden="true" /><span>完成，返回插件详情</span>
            </button>
            <button type="button" className="u07-btn u07-btn-soft" onClick={onBack}>
              <RotateCcw size={14} aria-hidden="true" /><span>重新选择来源</span>
            </button>
          </div>

          <Note tone="info">
            插件列表未发生变化：没有安装、启用或卸载任何插件。真实安装需另行授权，并先完成来源、兼容性与权限校验。
          </Note>
        </>
      ) : null}
    </div>
  )
}

/**
 * UI-07 · 插件管理。
 *
 * 插件详情包含来源、版本、权限与启停示意；安装按钮只进入离线预览流程，
 * 不读取真实插件目录、不安装、不修改配置。
 */
export function PluginsPage({ appearance, notify }: SuperPageProps) {
  const [plugins, setPlugins] = useState<readonly PluginInfo[]>(SAMPLE_PLUGINS)
  const [selectedId, setSelectedId] = useState<string>(SAMPLE_PLUGINS[0]?.id ?? '')
  const [install, setInstall] = useState<InstallFlowState>(INITIAL_INSTALL_STATE)

  const selected = plugins.find((plugin) => plugin.id === selectedId) ?? plugins[0] ?? null
  const statusMeta = selected ? pluginStatusMeta(selected.status) : null

  function selectPlugin(pluginId: string): void {
    if (pluginId === selectedId && install.stage === 'idle') return
    setSelectedId(pluginId)
    if (install.stage !== 'idle') {
      setInstall(INITIAL_INSTALL_STATE)
      notify('UI 预览：已切换到其他插件详情并关闭安装预览流程；未安装或修改任何插件。')
    }
  }

  function startInstall(): void {
    setInstall(beginInstall())
    notify('UI 预览：已打开安装流程（仅界面演示），不会读取本地文件、下载插件或执行安装。')
  }

  function togglePlugin(plugin: PluginInfo): void {
    const nextStatus = plugin.status === 'enabled' ? 'disabled' : 'enabled'
    setPlugins((previous) => togglePluginStatus(previous, plugin.id))
    notify(
      `UI 预览：已把插件「${plugin.name}」在界面上标记为「${nextStatus === 'enabled' ? '已启用' : '已停用'}」；`
      + '未启停真实插件，也未修改任何配置。',
    )
  }

  function chooseSource(packageId: string): void {
    const pkg = PLUGIN_PACKAGES.find((item) => item.id === packageId)
    const next = chooseInstallPackage(install, PLUGIN_PACKAGES, packageId)
    if (!pkg || next === install) return
    setInstall(next)
    if (next.stage === 'blocked') {
      notify(`UI 预览：示例插件包「${pkg.name}」未通过示例兼容性检查，已阻断安装流程；不会读取或安装该包。`)
      return
    }
    notify(
      `UI 预览：已选择示例插件包「${pkg.name}」并展示核对结果（仅界面示例）；`
      + '请核对来源、版本与权限，尚未安装。',
    )
  }

  function changeConfirmed(confirmed: boolean): void {
    setInstall((previous) => setInstallConfirmed(previous, confirmed))
  }

  function confirmInstall(): void {
    const next = confirmInstallPreview(install, PLUGIN_PACKAGES)
    if (next === install) {
      notify('UI 预览：请先勾选核对确认；确认之后也只会进入「安装未执行」结果页，不会真的安装插件。')
      return
    }
    setInstall(next)
    notify('UI 预览：安装流程已到结果页——安装未执行。未写入插件目录、未修改配置、未调用安装接口。')
  }

  function doneInstall(): void {
    setInstall(INITIAL_INSTALL_STATE)
    notify('UI 预览：已关闭安装预览流程；插件列表未发生变化，未安装或修改任何插件。')
  }

  return (
    <PageRoot page="plugins" appearance={appearance}>
      <PageLead
        eyebrow="扩展管理 · 仅离线示例"
        title="扩展工作台"
        text="选择扩展查看来源、版本与申请权限，或走一遍安装预览流程。业务 UI 插件由工作台页面提供，不等于让用户安装的 DSH 插件；所有示例都不会真的安装或启停插件。"
      >
        <button type="button" className="u07-btn u07-btn-primary" data-ui07-install-start="true" onClick={startInstall}>
          <Download size={15} aria-hidden="true" />
          <span>安装插件（预览）</span>
        </button>
      </PageLead>

      <div className="u07-layout">
        <section className="u07-pane" aria-label="插件列表">
          <div className="u07-pane-head">
            <div className="u07-pane-copy">
              <h3 className="u07-pane-title">已登记的示例插件</h3>
              <p className="u07-pane-desc">共 {plugins.length} 个示例：{plugins.filter((plugin) => plugin.status === 'enabled').length} 个启用、{plugins.filter((plugin) => plugin.status === 'disabled').length} 个停用、{plugins.filter((plugin) => plugin.status === 'available').length} 个可安装。状态只保存在本页内存。</p>
            </div>
            <Pill tone="muted">未读取真实插件目录</Pill>
          </div>

          <div className="u07-list">
            {plugins.map((plugin) => {
              const active = plugin.id === selected?.id
              const meta = pluginStatusMeta(plugin.status)
              return (
                <button
                  key={plugin.id}
                  type="button"
                  className={`u07-row ${active ? 'is-selected' : ''}`}
                  aria-pressed={active}
                  data-ui07-plugin={plugin.id}
                  data-ui07-plugin-status={plugin.status}
                  onClick={() => selectPlugin(plugin.id)}
                >
                  <span className="u07-row-glyph" aria-hidden="true"><Puzzle size={17} /></span>
                  <span className="u07-row-copy">
                    <span className="u07-row-title-line">
                      <span className="u07-row-title">{plugin.name}</span>
                      <Pill tone={meta.tone}>{meta.label}</Pill>
                    </span>
                    <span className="u07-row-sub">{plugin.summary}</span>
                    <span className="u07-row-meta">来源：{plugin.source} · 版本：{plugin.version}</span>
                  </span>
                  <span className="u07-row-side"><ChevronRight size={16} aria-hidden="true" /></span>
                </button>
              )
            })}
          </div>

          <Note tone="info">
            安装前先检查来源、兼容性与权限，再由用户确认；安装失败只影响当前插件。本页不读取真实插件目录、不下载也不安装任何内容。
          </Note>
        </section>

        <aside
          className="u07-pane u07-inspector"
          aria-label={install.stage === 'idle' ? '插件详情' : '插件安装预览'}
        >
          {install.stage !== 'idle' ? (
            <PluginInstallFlow
              state={install}
              packages={PLUGIN_PACKAGES}
              onChooseSource={chooseSource}
              onBack={() => setInstall(backToSource())}
              onConfirmedChange={changeConfirmed}
              onConfirm={confirmInstall}
              onDone={doneInstall}
            />
          ) : selected && statusMeta ? (
            <>
              <div className="u07-pane-head">
                <div className="u07-pane-copy">
                  <h3 className="u07-pane-title">{selected.name}</h3>
                  <p className="u07-pane-desc">{selected.summary}</p>
                </div>
                <Pill tone={statusMeta.tone}>{statusMeta.label}</Pill>
              </div>

              <div className="u07-ins-block" data-ui07-plugin-detail={selected.id}>
                <Pair label="来源">{selected.source}</Pair>
                <Pair label="版本">{selected.version}</Pair>
                <Pair label="兼容性">{selected.compatibility}</Pair>
                <Pair label="申请权限">
                  <span className="u07-chip-row">
                    {selected.permissions.map((permission) => (
                      <span className="u07-chip" key={permission}>{permission}</span>
                    ))}
                  </span>
                </Pair>
                <Pair label="作用范围">{selected.scopeNote}</Pair>
                <Pair label="插件类型">业务 UI 扩展 · 示例</Pair>
              </div>

              <div className="u07-action-row">
                {selected.status === 'available' ? (
                  <button type="button" className="u07-btn u07-btn-primary" data-ui07-plugin-install={selected.id} onClick={startInstall}>
                    <Download size={15} aria-hidden="true" /><span>安装插件（预览）</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="u07-btn u07-btn-primary"
                    data-ui07-plugin-toggle={selected.id}
                    onClick={() => togglePlugin(selected)}
                  >
                    <Power size={15} aria-hidden="true" />
                    <span>{selected.status === 'enabled' ? '停用插件（预览）' : '启用插件（预览）'}</span>
                  </button>
                )}
                <button type="button" className="u07-btn u07-btn-soft" onClick={startInstall}>
                  <Download size={14} aria-hidden="true" /><span>走一遍安装预览</span>
                </button>
              </div>

              <Note tone={selected.status === 'available' ? 'accent' : 'info'}>
                {selected.status === 'available'
                  ? '此插件尚未安装（示例）。安装前须核对来源、版本、兼容性与申请权限；点击只进入离线安装预览流程。'
                  : '启用 / 停用只改变本页示例状态；不会启停真实插件，也不会修改配置文件。'}
              </Note>
            </>
          ) : (
            <Note tone="warn">暂无插件详情；未读取真实插件目录。</Note>
          )}

          <StatusLine state="unsaved-preview">
            插件状态只保留在本页内存；未读取真实插件、未保存配置，也未调用插件管理或安装接口。
          </StatusLine>

          <Note tone="info">
            业务 UI 插件 ≠ 让用户安装的 DSH 插件：本页全部为离线示例数据，真实安装另行授权。
          </Note>
        </aside>
      </div>
    </PageRoot>
  )
}
