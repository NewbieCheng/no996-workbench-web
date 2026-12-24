/** Controlled page header, status menu and banners for the knowledge panel. */
import { IconChevronDownOutlineRegular, IconPlusOutlineRegular, IconRefreshOutlineRegular, IconSettingsOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import { Banner, Button, MenuButton, PageHeader } from '../../../../../shared/workbench-ui/client/ui'
import { knowledgeHeaderStatus, knowledgeHomeView } from '../ui-mode-model'
import { type Tab } from './sidebar-runtime'
import type { UiMode } from '../../../../../shared/workbench-ui/client/ui-mode'

export interface KnowledgePanelHeaderProps {
  uiMode: UiMode
  meta: any
  readOnly: boolean
  offline: boolean
  busy: boolean
  showSettings: boolean
  showTabs: boolean
  showActions: boolean
  headerTabs: any
  tab: Tab
  syncNow: () => Promise<void> | void
  openSettings: () => void
  openNewProject: () => void
  openAddMaterial: () => void
  onTabChange: (next: Tab) => void
  onBack: () => void
}

export function KnowledgePanelHeader(props: KnowledgePanelHeaderProps) {
  const { uiMode, meta, readOnly, offline, busy, showSettings, showTabs, showActions, headerTabs, tab, syncNow, openSettings, openNewProject, openAddMaterial, onTabChange, onBack } = props
  const headerStatus = knowledgeHeaderStatus(meta || {}, uiMode)
  const headerStatusTone = headerStatus.tone === 'ok' ? 'nkb-status--ok' : 'nkb-status--warn'
  const headerStatusLabel = readOnly ? '只读' : headerStatus.label
  const headerActions = showActions ? (
    <>
      {uiMode === 'developer' ? (
        <Button
          variant="secondary"
          className="nkb-sync"
          icon={<IconRefreshOutlineRegular size={15} />}
          onClick={() => void syncNow()}
          disabled={busy}
          aria-label="立即同步知识库"
          data-nkb-sync=""
        >
          <span className="nkb-sync-btn__label">{busy ? '同步中…' : '立即同步'}</span>
        </Button>
      ) : null}
      <MenuButton
        variant="secondary"
        size="sm"
        tooltip="知识库状态与操作"
        triggerData={{ 'data-nkb-status-menu': '', 'data-nkb-watcher': headerStatus.watcher }}
        menuData={{ 'data-nkb-status-menu-panel': '' }}
        label={(
          <span className={`nkb-status nkb-status--header ${headerStatusTone}`.trim()} data-nkb-watcher={headerStatus.watcher}>
            <span className="nkb-status__text">{headerStatusLabel}</span>
            <IconChevronDownOutlineRegular size={13} />
          </span>
        )}
        items={[
          {
            key: 'settings',
            label: '知识库设置',
            icon: <IconSettingsOutlineRegular size={15} />,
            data: { 'data-nkb-open-settings': '' },
            onSelect: () => openSettings(),
          },
          {
            key: 'new-project',
            label: '新建项目',
            icon: <IconPlusOutlineRegular size={15} />,
            disabled: readOnly,
            data: { 'data-nkb-project-new-menu': '' },
            onSelect: () => openNewProject(),
          },
          {
            key: 'add-material',
            label: '添加资料',
            icon: <IconPlusOutlineRegular size={15} />,
            disabled: readOnly || offline,
            data: { 'data-nkb-action': 'add-material' },
            onSelect: () => openAddMaterial(),
          },
        ]}
      />
    </>
  ) : null
  return (

    <PageHeader
      title="知识库"
      back={showSettings ? { label: '返回知识库', onClick: onBack, data: { 'data-nkb-settings-back': '' } } : undefined}
      tabs={showTabs ? headerTabs : undefined}
      activeTab={tab}
      onTabChange={(next) => onTabChange(next as Tab)}
      tabsLabel="知识库导航"
      actions={showSettings ? undefined : headerActions}
    />
  )
}

export interface KnowledgeBannersProps {
  loadError: string | null
  offline: boolean
  meta: any
  readOnly: boolean
  scanError: string | null
  error: string | null
  showNewProject: boolean
  notice: string | null
  splitNotice: string | null
  reloadAll: (reason?: string) => Promise<void> | void
  setError: (next: string | null) => void
  setSplitNotice: (next: string | null) => void
}

export function KnowledgeBanners(props: KnowledgeBannersProps) {
  const { loadError, offline, meta, readOnly, scanError, error, showNewProject, notice, splitNotice, reloadAll, setError, setSplitNotice } = props
  return (
    <div className="nkb-banners">
      {loadError ? (
        <Banner
          tone="error"
          role="alert"
          data-nkb-banner="load-error"
          action={<Button variant="secondary" size="sm" onClick={() => void reloadAll('retry')} data-nkb-retry="">重试</Button>}
        >{loadError}</Banner>
      ) : null}
      {offline ? (
        <Banner tone="warn" role="status" data-nkb-banner="offline">
          知识库根目录暂时离线（{meta.root}）。本地视图保留、不会删除任何资料；恢复后会自动补齐索引。
        </Banner>
      ) : null}
      {readOnly ? (
        <Banner tone="warn" role="status" data-nkb-banner="readonly">
          {meta?.lockConflict
            ? `只读模式：另一个知识库实例正在写入此目录${meta.lockConflict.pid ? `（PID ${meta.lockConflict.pid}）` : ''}，保存 / 新建 / 移动 / 删除 / 项目创建 / 交付设置 / 会话绑定修改已停用。`
            : '只读模式：当前知识库按只读方式连接，不会修改原目录中的文件；编辑 / 新建 / 移动 / 删除 / 项目创建 / 交付设置已停用，仍可阅读、搜索并在对话中调用。'}
        </Banner>
      ) : null}
      {scanError ? (
        <Banner tone="warn" role="status" data-nkb-banner="scan-error">自动扫描失败：{scanError}。可到「最近更新」查看并重试。</Banner>
      ) : null}
      {error && !showNewProject ? (
        <Banner
          tone="error"
          role="alert"
          data-nkb-banner="error"
          action={<Button variant="secondary" size="sm" onClick={() => setError(null)} aria-label="关闭错误提示" data-nkb-dismiss-error="">关闭</Button>}
        >{error}</Banner>
      ) : null}
      {notice ? <Banner tone="ok" role="status" aria-live="polite" data-nkb-banner="notice">{notice}</Banner> : null}
      {splitNotice ? (
        <Banner
          tone="warn"
          role="status"
          data-nkb-banner="split"
          action={<Button variant="secondary" size="sm" onClick={() => setSplitNotice(null)} data-nkb-dismiss-split="">关闭</Button>}
        >{splitNotice}</Banner>
      ) : null}
    </div>
  )
}
