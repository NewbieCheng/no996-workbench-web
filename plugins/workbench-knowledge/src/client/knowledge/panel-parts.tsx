/**
 * Small shared visual pieces for the knowledge conversation surfaces:
 * book glyph and one library row.
 */
import {
  IconEllipsisOutlineRegular,
  IconFolderOpenRegular,
  IconSettingsOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import {
  Button,
  Chip,
  MenuButton,
  Pressable,
} from '../../../../../shared/workbench-ui/client/ui'
import {
  docsCountOf,
  isInitialized,
  isIndexing,
  isMissingRoot,
  isReadOnly,
  libraryChips,
  scanErrorOf,
  type KnowledgeLibrary,
} from './panel-model'

export function KnowledgeBookGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      data-nkb-book-glyph=""
    >
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21V5.5Z" />
      <path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" />
      <path d="M9 7.5h6.5M9 11h4.5" />
    </svg>
  )
}

export function PanelLibraryRow({
  lib,
  active,
  selectable,
  busy,
  canManage,
  onSelect,
  onInit,
  onActivate,
  onManage,
}: {
  lib: KnowledgeLibrary
  active: boolean
  selectable: boolean
  busy: boolean
  canManage: boolean
  onSelect: (lib: KnowledgeLibrary) => void
  onInit: (lib: KnowledgeLibrary) => void
  onActivate: (lib: KnowledgeLibrary) => void
  onManage: (lib: KnowledgeLibrary) => void
}) {
  const initialized = isInitialized(lib)
  const docs = docsCountOf(lib)
  const err = scanErrorOf(lib)
  const chips = libraryChips(lib)
  const statusTokens = [
    initialized ? 'initialized' : 'uninitialized',
    isIndexing(lib) ? 'indexing' : '',
    isReadOnly(lib) ? 'readonly' : '',
    isMissingRoot(lib) ? 'missing-root' : '',
    err ? 'scan-error' : '',
    lib.active ? 'active' : '',
  ].filter(Boolean).join(' ')

  return (
    <div
      className={`nkb-panel-item ${active ? 'is-active' : ''} ${initialized ? '' : 'is-uninitialized'}`.replace(/\s+/g, ' ').trim()}
      data-nkb-kb-item={lib.id}
      data-nkb-panel-library-row={lib.id}
      data-nkb-kb-status={statusTokens}
      data-nkb-kb-active={active ? 'true' : 'false'}
    >
      <Pressable
        className="nkb-panel-item-main"
        role="radio"
        aria-checked={active}
        aria-label={initialized ? `使用知识库 ${lib.name}` : `${lib.name}（尚未初始化）`}
        disabled={!selectable || !initialized}
        onClick={() => onSelect(lib)}
        data-nkb-panel-library-select={lib.id}
      >
        <span className={`nkb-panel-radio ${active ? 'is-on' : ''}`.trim()} aria-hidden="true">
          <span className="nkb-panel-radio-dot" />
        </span>
        <span className="nkb-panel-item-text">
          <span className="nkb-panel-item-name" title={lib.name}>{lib.name}</span>
          <span className="nkb-panel-item-meta">
            {docs !== null ? <span className="nkb-panel-item-docs">{docs} 份文档</span> : null}
            {active ? <span className="nkb-panel-item-current">当前启用</span> : null}
          </span>
          {chips.length > 0 ? (
            <span className="nkb-panel-chips">
              {chips.map((chip) => (
                <Chip
                  key={chip.key}
                  tone={chip.tone}
                  title={chip.title}
                  className={`nkb-panel-chip nkb-panel-chip--${chip.tone}`}
                >
                  {chip.label}
                </Chip>
              ))}
            </span>
          ) : null}
          {err ? <span className="nkb-panel-item-error" title={err}>{err}</span> : null}
        </span>
      </Pressable>
      <div className="nkb-panel-item-side">
        {!initialized ? (
          <Button
            variant="outline"
            size="sm"
            className="nkb-panel-init-btn"
            disabled={busy}
            onClick={() => onInit(lib)}
            data-nkb-panel-library-init={lib.id}
          >
            初始化
          </Button>
        ) : (
          <MenuButton
            className="nkb-panel-more"
            items={[
              {
                key: 'manage',
                label: '管理知识库',
                icon: <IconSettingsOutlineRegular size={15} />,
                disabled: !canManage,
                onSelect: () => onManage(lib),
                data: { 'data-nkb-kb-manage': lib.id },
              },
              {
                key: 'activate',
                label: lib.active ? '已是当前面板库' : '设为当前面板库',
                icon: <IconFolderOpenRegular size={15} />,
                disabled: busy || lib.active === true,
                onSelect: () => onActivate(lib),
                data: { 'data-nkb-kb-activate': lib.id },
              },
            ]}
            icon={<IconEllipsisOutlineRegular size={15} />}
            tooltip={`${lib.name} · 更多操作`}
            variant="ghost"
            size="sm"
            align="end"
            menuWidth={184}
            triggerData={{ 'data-nkb-kb-more': lib.id }}
            menuData={{ 'data-nkb-kb-menu': lib.id }}
          />
        )}
      </div>
    </div>
  )
}
