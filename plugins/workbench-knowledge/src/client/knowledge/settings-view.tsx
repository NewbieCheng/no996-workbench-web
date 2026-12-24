/** Controlled knowledge settings page: connection, reconfigure and developer-only facts. */
import { IconFolderOpenRegular, IconRefreshOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import { Banner, Button, Chip } from '../../../../../shared/workbench-ui/client/ui'
import { UiModeSwitch } from '../../../../../shared/workbench-ui/client/ui-mode'
import { knowledgeConnectionState, knowledgeHeaderStatus, knowledgePermissionState, knowledgeRootSourceLabel } from '../ui-mode-model'
import { formatFullTime } from './model'
import { type Tab } from './sidebar-runtime'
import type { UiMode } from '../../../../../shared/workbench-ui/client/ui-mode'

export interface KnowledgeSettingsViewProps {
  uiMode: UiMode
  setUiMode: (mode: UiMode) => void
  meta: any
  readOnly: boolean
  reconfigureAllowed: boolean
  openLibraryFromSettings: () => void
  startReconfigureFromSettings: () => void
  closeSettings: () => void
  syncNow: () => Promise<void> | void
  busy: boolean
  switchTab: (next: Tab) => boolean
}

export function KnowledgeSettingsView(props: KnowledgeSettingsViewProps) {
  const { uiMode, setUiMode, meta, readOnly, reconfigureAllowed, openLibraryFromSettings, startReconfigureFromSettings, closeSettings, syncNow, busy, switchTab } = props
    const connection = knowledgeConnectionState(meta)
    const permission = knowledgePermissionState(meta)
    const rootSourceRaw = typeof meta?.rootSource === 'string' ? meta.rootSource : ''
    const developerStatus = knowledgeHeaderStatus(meta || {}, 'developer')
    const developerTone = developerStatus.tone === 'ok' ? 'nkb-status--ok' : 'nkb-status--warn'
    const lastScanText = meta?.lastScanAt ? formatFullTime(meta.lastScanAt) : '尚无扫描记录'
    const lastChangeText = meta?.lastChangeAt ? formatFullTime(meta.lastChangeAt) : '暂无变更'
    const revisionText = typeof meta?.revision === 'number' ? `r${meta.revision}` : '—'
    const libraryId = meta?.libraryId ? String(meta.libraryId) : '—'
    return (
      <div className="nkb-settings" data-nkb-settings="">
        <UiModeSwitch
          mode={uiMode}
          onChange={setUiMode}
          pluginLabel="知识库"
          idPrefix="nkb"
        />

        <section className="nkb-panel nkb-settings__card" data-nkb-settings-section="connection">
          <div className="nkb-settings__head">
            <div>
              <h2 className="wb-section-title">知识库设置</h2>
              <p className="nkb-panel__note">查看当前连接与位置，或切换到一个新的知识库目录。</p>
            </div>
            {readOnly ? <Chip tone="warn">只读模式</Chip> : null}
          </div>
          <dl className="nkb-settings__facts">
            <div className="nkb-settings__fact" data-nkb-settings-field="status">
              <dt>连接状态</dt>
              <dd>
                <span
                  className={`nkb-status ${connection.tone === 'ok' ? 'nkb-status--ok' : 'nkb-status--warn'}`}
                  data-nkb-settings-status={connection.tone}
                >
                  <span className="nkb-status__text">{connection.label}</span>
                </span>
              </dd>
            </div>
            <div className="nkb-settings__fact" data-nkb-settings-field="root">
              <dt>当前知识库位置</dt>
              <dd>
                <span
                  className={`nkb-mono nkb-settings__path ${connection.rootText === '未连接' ? 'is-empty' : ''}`.trim()}
                  data-nkb-settings-root=""
                  title={connection.rootText}
                >{connection.rootText}</span>
              </dd>
            </div>
          </dl>
          <div className="nkb-settings__actions">
            <Button
              variant="primary"
              size="sm"
              icon={<IconFolderOpenRegular size={15} />}
              onClick={openLibraryFromSettings}
              data-nkb-settings-open-library=""
            >打开资料库</Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={startReconfigureFromSettings}
              disabled={!reconfigureAllowed}
              data-nkb-reconfigure=""
              {...(!reconfigureAllowed ? { 'data-nkb-reconfigure-locked': '' } : {})}
            >更换知识库位置…</Button>
            {uiMode === 'user' ? (
              <Button variant="secondary" size="sm" onClick={closeSettings} data-nkb-settings-return="">返回知识库</Button>
            ) : null}
          </div>
          {!reconfigureAllowed ? (
            <p className="nkb-panel__note" data-nkb-reconfigure-hint="">
              {readOnly
                ? '当前知识库为只读模式，不能在面板内更改位置。'
                : '当前位置由工作台启动配置或环境变量指定，不能在面板内修改。'}
            </p>
          ) : null}
        </section>

        {uiMode === 'developer' ? (
          <section className="nkb-panel nkb-settings__card" data-nkb-settings-section="developer">
            <div className="nkb-settings__head">
              <div>
                <h2 className="wb-section-title">数据根与同步</h2>
                <p className="nkb-panel__note">开发者信息：平台查看器、同步方式、扫描时间、修订与资料库位置来源。</p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                icon={<IconRefreshOutlineRegular size={15} />}
                onClick={() => void syncNow()}
                disabled={busy}
                aria-label="立即同步知识库"
                data-nkb-sync=""
                data-nkb-settings-sync=""
              >
                <span className="nkb-sync-btn__label">{busy ? '同步中…' : '立即同步'}</span>
              </Button>
            </div>
            <dl className="nkb-settings__facts nkb-settings__facts--two">
              <div className="nkb-settings__fact" data-nkb-settings-field="viewer">
                <dt>平台查看器</dt>
                <dd data-nkb-settings-viewer="">工作台 Web 面板</dd>
              </div>
              <div className="nkb-settings__fact" data-nkb-settings-field="watcher">
                <dt>同步方式</dt>
                <dd>
                  <span
                    className={`nkb-status ${developerTone}`.trim()}
                    data-nkb-settings-watcher=""
                    data-nkb-watcher={developerStatus.watcher}
                  >
                    <span className="nkb-status__text">{developerStatus.label}</span>
                  </span>
                </dd>
              </div>
              <div className="nkb-settings__fact" data-nkb-settings-field="last-scan">
                <dt>最近扫描</dt>
                <dd data-nkb-settings-last-scan="">{lastScanText}</dd>
              </div>
              <div className="nkb-settings__fact" data-nkb-settings-field="last-change">
                <dt>最近变更</dt>
                <dd data-nkb-settings-last-change="">{lastChangeText}</dd>
              </div>
              <div className="nkb-settings__fact" data-nkb-settings-field="revision">
                <dt>当前修订</dt>
                <dd className="nkb-mono" data-nkb-settings-revision="">{revisionText}</dd>
              </div>
              <div className="nkb-settings__fact" data-nkb-settings-field="library">
                <dt>资料库 ID</dt>
                <dd className="nkb-mono" data-nkb-settings-library="">{libraryId}</dd>
              </div>
              <div className="nkb-settings__fact" data-nkb-settings-field="root-source">
                <dt>位置来源（rootSource）</dt>
                <dd data-nkb-settings-root-source={rootSourceRaw || 'unknown'}>{knowledgeRootSourceLabel(rootSourceRaw)}</dd>
              </div>
              <div className="nkb-settings__fact" data-nkb-settings-field="permission">
                <dt>只读与锁定</dt>
                <dd data-nkb-settings-permission={permission.key}>{permission.label}</dd>
              </div>
            </dl>
            {meta?.lockConflict ? (
              <Banner tone="warn" role="status" data-nkb-settings-lock="">
                另一个知识库实例正在写入此目录{meta.lockConflict.pid ? `（PID ${meta.lockConflict.pid}）` : ''}，当前以只读方式连接。
              </Banner>
            ) : null}
            <div className="nkb-settings__actions">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => switchTab('recent')}
                data-nkb-settings-open-recent=""
              >查看最近更新与变更记录</Button>
            </div>
          </section>
        ) : null}
      </div>
    )
}
