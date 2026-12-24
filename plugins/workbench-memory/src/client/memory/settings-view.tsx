/** Controlled settings tab. Developer mode exposes root/engine/read-only
 * binding details; user mode keeps the shared auto-settings form and mode fold. */
import { Banner, Button, InfoHelp, Input } from '../../../../../shared/workbench-ui/client/ui'
import { UiModeSwitch, type UiMode } from '../../../../../shared/workbench-ui/client/ui-mode'
import { ENGINE_STATE_LABEL, ROOT_SOURCE_LABEL } from './labels'
import { formatTime } from './auto-model'
import { AutoSettingsFormView } from './panel-views'
import { Badge } from './primitives'
import { SetupView } from './setup-view'
import type { AutoSettingsForm } from './types'

export interface MemorySettingsViewProps {
  uiMode: UiMode
  setUiMode: (mode: UiMode) => void
  meta: any
  showSetup: boolean
  setShowSetup: (updater: (value: boolean) => boolean) => void
  setConfigError: (next: string | null) => void
  configBusy: boolean
  configError: string | null
  submitConfig: (value: string) => Promise<void> | void
  closeSetup: () => void
  brainStatus: any
  pendingProposals: any[]
  autoOverview: any
  autoEngineState: any
  autoEngineVersion: any
  autoNativeOnline: boolean
  autoRecallOn: boolean
  autoRecallBudget: any
  autoRecallItems: any
  autoSettingsRev: any
  autoSettings: any
  settingsForm: AutoSettingsForm
  autoForm: AutoSettingsForm | null
  autoSaveBusy: boolean
  autoSaveError: string | null
  autoNotice: string | null
  autoError: string | null
  editAutoForm: (patch: Partial<AutoSettingsForm>) => void
  saveAutoSettings: () => Promise<void> | void
  bindingConvId: string
  setBindingConvId: (value: string) => void
  lookupBinding: () => Promise<void> | void
  bindingLoading: boolean
  bindingError: string | null
  bindingResult: any
}

export function MemorySettingsView({
  uiMode, setUiMode, meta, showSetup, setShowSetup, setConfigError, configBusy, configError, submitConfig, closeSetup,
  brainStatus, pendingProposals, autoOverview, autoEngineState, autoEngineVersion, autoNativeOnline,
  autoRecallOn, autoRecallBudget, autoRecallItems, autoSettingsRev, autoSettings, settingsForm, autoForm,
  autoSaveBusy, autoSaveError, autoNotice, autoError, editAutoForm, saveAutoSettings, bindingConvId,
  setBindingConvId, lookupBinding, bindingLoading, bindingError, bindingResult,
}: MemorySettingsViewProps) {
  return (
                <div className={`nwm-settings nwm-settings--${uiMode}`}>
                  {uiMode === 'developer' ? (
                    <UiModeSwitch
                      mode={uiMode}
                      onChange={setUiMode}
                      pluginLabel="记忆"
                      idPrefix="nwm"
                      scopeNote="全工作台共用这一显示偏好：只改变界面显示，不会修改或上传任何记忆数据。"
                    />
                  ) : null}
                  {uiMode === 'developer' ? (
                    <>
                  <div className="nwm-section-head">
                    <div>
                      <div className="nwm-title-row">
                        <h2 className="nwm-section-title">数据根</h2>
                        <InfoHelp label="如实说明">
                          <p>
                            官方对话的原生每轮自动记忆已由本插件接入：本面板真实直连 MyBrain、No996 Memory Engine 与原生自动记忆状态，可读可写正式库；右栏的“本轮原生自动记忆”分别展示检索命中、已组装、已实际携带与回答引用，不把组装当成实际携带。
                          </p>
                          <p>
                            规则短摘记仅私有短期保存、不写正式库；归集到知识库默认关闭且仍需按会话开启，只进 03 收集箱待确认。跨 HOME 全局共享未启用，本插件不读取其他 HOME 的 MyBrain。
                          </p>
                        </InfoHelp>
                      </div>
                      <p className="nwm-muted">连接位置、引擎状态与写入边界；停用或卸载插件不会删除已有数据。</p>
                    </div>
                  </div>

                  <section className="nwm-status" aria-label="当前数据根与引擎状态">
                    <div
                      className="nwm-status__card nwm-status__card--root"
                      data-nwm-root-source={meta?.rootSource ?? undefined}
                      data-nwm-root-locked={meta?.rootLocked === true ? '' : undefined}
                    >
                      <div className="nwm-status__head">
                        <span className="nwm-status__label">当前数据根</span>
                        {meta?.rootLocked === true ? (
                          <Badge tone="muted">只读 · Host 配置锁定</Badge>
                        ) : (
                          <Badge tone="ok">已连接</Badge>
                        )}
                      </div>
                      <code className="nwm-path">{meta?.dataRoot}</code>
                      <p className="nwm-status__meta">
                        {ROOT_SOURCE_LABEL[meta?.rootSource] ?? meta?.rootSource ?? '—'} · 正式库身份{' '}
                        <code>{meta?.principalId}</code>
                      </p>
                      {meta?.rootLocked === true ? (
                        <p className="nwm-status__meta" data-nwm-root-locked-note="">
                          数据根由 Host 配置行或环境变量指定，面板只读展示来源，不能在界面中修改。
                        </p>
                      ) : meta?.rootLocked === false ? (
                        <div className="nwm-status__actions">
                          <Button
                            variant="secondary"
                            size="sm"
                            data-nwm-action="edit-config"
                            onClick={() => {
                              setConfigError(null)
                              setShowSetup((value) => !value)
                            }}
                            disabled={configBusy || meta?.settingsEditable === false}
                          >
                            {showSetup ? '收起数据根设置' : '修改数据根…'}
                          </Button>
                          {meta?.settingsEditable === false ? (
                            <span className="nwm-muted">设置存储不可用（需显式 DSH_HOME 或 NO996_MEMORY_SETTINGS_DIR）</span>
                          ) : null}
                        </div>
                      ) : null}
                    </div>

                    <div className="nwm-status__card">
                      <div className="nwm-status__head">
                        <span className="nwm-status__label">MyBrain 正式库</span>
                        <Badge tone={brainStatus?.state === 'ready' ? 'ok' : 'warn'}>
                          {ENGINE_STATE_LABEL[brainStatus?.state] ?? brainStatus?.state ?? '—'}
                        </Badge>
                      </div>
                      <div className="nwm-stats">
                        <span>
                          <b>{brainStatus?.counts?.activeDocuments ?? '—'}</b> 生效
                        </span>
                        <span>
                          <b>{brainStatus?.counts?.archivedDocuments ?? 0}</b> 归档
                        </span>
                        <span>
                          <b>{brainStatus?.counts?.pendingProposals ?? pendingProposals.length}</b> 待确认
                        </span>
                        <span>
                          <b>{brainStatus?.counts?.revisions ?? '—'}</b> 修订
                        </span>
                      </div>
                      <p className="nwm-status__meta">
                        快照 rev {brainStatus?.snapshotRevision ?? '—'} · 索引 {brainStatus?.engine?.indexState ?? '—'} · 搜索{' '}
                        {brainStatus?.engine?.searchBackend === 'sqlite-fts5' ? 'SQLite FTS5' : '进程内扫描'}
                      </p>
                    </div>

                    <div className="nwm-status__card">
                      <div className="nwm-status__head">
                        <span className="nwm-status__label">No996 Memory Engine</span>
                        <Badge tone={autoEngineState === 'ready' ? 'ok' : autoEngineState ? 'warn' : 'muted'}>
                          {ENGINE_STATE_LABEL[autoEngineState] ?? autoEngineState ?? '读取中'}
                        </Badge>
                      </div>
                      <div className="nwm-pills">
                        <Badge tone={autoOverview ? (autoNativeOnline ? 'ok' : 'warn') : 'muted'}>
                          <span data-nwm-panel-native-status={autoOverview ? (autoNativeOnline ? 'online' : 'offline') : 'unknown'}>
                            {autoOverview
                              ? autoNativeOnline
                                ? '原生每轮注入 · 在线'
                                : '原生每轮注入 · 未生效'
                              : '原生自动记忆 · 读取中'}
                          </span>
                        </Badge>
                        <Badge tone={autoOverview ? (autoRecallOn ? 'ok' : 'muted') : 'muted'}>
                          {autoOverview
                            ? autoRecallOn
                              ? '自动召回 · 已开启'
                              : '自动召回 · 长期关闭'
                            : '自动召回 · 等待状态'}
                        </Badge>
                      </div>
                      <p className="nwm-status__meta">
                        原生自动记忆 v{autoEngineVersion} · 设置 rev {autoSettingsRev ?? '—'} · 自动召回 {autoRecallOn ? '开' : '关'} ·
                        短规则摘记 {autoOverview?.settings ? (autoSettings?.shortNotes === false ? '关' : '开') : '—'} · 自动建议{' '}
                        {settingsForm.autoPropose ? '开' : '关'} · 预算{' '}
                        {autoRecallBudget ?? '—'} 字符 / {autoRecallItems ?? '—'} 条
                      </p>
                    </div>
                  </section>

                  <section className="nwm-section" data-nwm-settings-binding="">
                    <div className="nwm-section-head">
                      <div>
                        <h2 className="nwm-section-title">会话绑定 · 只读查询</h2>
                        <p className="nwm-muted">按会话 ID 读取 Memory Engine 保存的绑定范围（人设 / 产品 / 渠道 / 项目）；本面板不在此处写入绑定。</p>
                      </div>
                    </div>
                    <div className="nwm-binding-form">
                      <Input
                        containerClassName="nwm-binding-input"
                        data-nwm-field="binding-conversation"
                        value={bindingConvId}
                        onChange={(event) => setBindingConvId(event.target.value)}
                        placeholder="输入会话 ID"
                        aria-label="会话 ID"
                        spellCheck={false}
                      />
                      <Button variant="secondary" size="sm" data-nwm-action="lookup-binding" onClick={() => void lookupBinding()} disabled={bindingLoading}>
                        {bindingLoading ? '查询中…' : '查询绑定'}
                      </Button>
                    </div>
                    {bindingError ? (
                      <Banner tone="error" role="alert">
                        {bindingError}
                      </Banner>
                    ) : null}
                    {bindingResult ? (
                      <dl className="nwm-kv nwm-kv--compact">
                        <div>
                          <dt>绑定版本</dt>
                          <dd>rev {bindingResult.revision}</dd>
                        </div>
                        <div>
                          <dt>更新时间</dt>
                          <dd>{formatTime(bindingResult.updatedAt)}</dd>
                        </div>
                        <div className="nwm-kv__wide">
                          <dt>范围</dt>
                          <dd>
                            {[
                              bindingResult.scope?.personaId ? `persona=${bindingResult.scope.personaId}` : null,
                              bindingResult.scope?.productId ? `product=${bindingResult.scope.productId}` : null,
                              bindingResult.scope?.channel ? `channel=${bindingResult.scope.channel}` : null,
                              bindingResult.scope?.projectId ? `project=${bindingResult.scope.projectId}` : null,
                            ]
                              .filter(Boolean)
                              .join(' · ') || '通用（未绑定任何范围）'}
                          </dd>
                        </div>
                      </dl>
                    ) : null}
                  </section>

                  {showSetup && meta?.rootLocked === false ? (
                    <SetupView
                      meta={meta}
                      busy={configBusy}
                      error={configError}
                      onSave={(value) => void submitConfig(value)}
                      onCancel={closeSetup}
                    />
                  ) : null}
                    </>
                  ) : (
                    <section className="nwm-section nwm-settings-simple" data-nwm-settings-simple="" data-workbench-memory-auto-settings="">
                      <div className="nwm-section-head">
                        <div>
                          <h2 className="nwm-section-title">自动记忆设置</h2>
                          <p className="nwm-muted">保存后只影响之后的对话，已保存的记忆不会被删除。</p>
                        </div>
                      </div>
                      {autoError && !autoForm ? (
                        <Banner tone="error" role="alert" data-nwm-auto-settings-unavailable="">
                          自动记忆状态读取失败：{autoError}。恢复连接后才能修改。
                        </Banner>
                      ) : null}
                      {autoSaveError ? (
                        <Banner tone="error" role="alert" data-nwm-auto-settings-error="">
                          保存自动记忆设置失败：{autoSaveError}
                        </Banner>
                      ) : null}
                      {autoNotice ? (
                        <Banner tone="ok" role="status" data-nwm-auto-settings-notice="">
                          {autoNotice}
                        </Banner>
                      ) : null}
                      <AutoSettingsFormView
                        form={settingsForm}
                        disabled={!autoForm}
                        busy={autoSaveBusy}
                        onPatch={editAutoForm}
                        onSave={() => void saveAutoSettings()}
                        footerNote={
                          !autoForm
                            ? autoError
                              ? '设置尚未读取，暂不能保存。'
                              : '正在读取自动记忆设置…'
                            : '如需收集资料，请在对话右侧打开「归集到知识库（本会话）」。'
                        }
                      />
                      <details className="nwm-fold nwm-mode-fold" data-nwm-mode-settings="">
                        <summary>显示模式</summary>
                        <UiModeSwitch
                          mode={uiMode}
                          onChange={setUiMode}
                          pluginLabel="记忆"
                          idPrefix="nwm"
                          scopeNote="全工作台共用这一显示偏好：只改变界面显示，不会修改或上传任何记忆数据。"
                        />
                      </details>
                    </section>
                  )}
                </div>
  )
}
