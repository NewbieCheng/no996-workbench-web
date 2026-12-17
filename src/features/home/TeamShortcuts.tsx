import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Check, ListChecks, Plus, type LucideIcon } from 'lucide-react'
import { Button } from '@no996/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@no996/ui/dialog'
import { HoverTip } from '@no996/ui/tooltip'
import { localWorkbenchNavigation, navigation, teamNavigation } from '@/app/navigation'
import { WorkbenchNavIcon } from '@/app/WorkbenchNavIcon'
import { ChecklistView, PanelEditor, useChecklists } from './Checklist'
import './team-home.css'

type ShortcutTool = { id: string; labelKey: string; path: string; icon: LucideIcon; brandIcon?: string }

const tools: ShortcutTool[] = navigation
  .filter((t) => t.path && t.group && t.group !== '账号')
  .map((item) => ({
    id: item.id,
    labelKey: item.labelKey,
    path: item.path!,
    icon: item.icon,
    brandIcon: item.brandIcon,
  }))

/** 本地壳只列既有团队演示页；固定项与检查表仍是 `team-demo:` 前缀的浏览器演示数据。 */
const localTools: ShortcutTool[] = localWorkbenchNavigation.map((item) => ({
  id: item.id,
  labelKey: item.labelKey,
  path: item.path,
  icon: item.icon,
}))

export default function TeamShortcuts({
  iconRail,
  onNavigate,
  localDemo = false,
}: {
  iconRail: boolean
  onNavigate?: () => void
  /** 由本地工作台壳层显式传入：只提供可访问的演示页，并在面板里注明不会创建真实任务。 */
  localDemo?: boolean
}) {
  const { t } = useTranslation('workbench')
  const availableTools = localDemo ? localTools : tools
  const [modal, setModal] = useState<'add' | 'checklist' | 'editPanel' | null>(null)
  const { panels, update, error } = useChecklists()
  const [panelId, setPanelId] = useState('')
  const panel = panels.find((p) => p.id === panelId)
  const [pins, setPins] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('team-demo:pins') ?? '[]')
      if (Array.isArray(saved)) return saved.filter((id) => typeof id === 'string')
    } catch {
      /* in-memory shortcuts only */
    }
    return []
  })
  const [pinError, setPinError] = useState(false)
  const add = t('navAddPanel')
  return (
    <section className="wb-nav-group" data-wb-shortcuts={localDemo ? 'local-demo' : 'legacy'}>
      {availableTools
        .filter((item) => pins.includes(item.id))
        .map((item) => (
          <HoverTip key={item.id} label={t(item.labelKey)} side="right" enabled={iconRail}>
            <Link to={item.path!} className="wb-nav-item" aria-label={t(item.labelKey)} onClick={onNavigate}>
              <WorkbenchNavIcon icon={item.icon} brandSrc={item.brandIcon} />
              <span>{t(item.labelKey)}</span>
            </Link>
          </HoverTip>
        ))}
      {panels
        .filter((p) => p.enabled)
        .map((p) => (
          <HoverTip key={p.id} label={p.name} side="right" enabled={iconRail}>
            <button
              className="wb-nav-item"
              aria-label={p.name}
              onClick={() => {
                setPanelId(p.id)
                setModal('checklist')
                onNavigate?.()
              }}
            >
              <WorkbenchNavIcon icon={ListChecks} />
              <span className="truncate">{p.name}</span>
            </button>
          </HoverTip>
        ))}
      <HoverTip label={add} side="right" enabled={iconRail}>
        <button
          className="wb-nav-item"
          aria-label={add}
          onClick={() => {
            setModal('add')
            onNavigate?.()
          }}
        >
          <WorkbenchNavIcon icon={Plus} />
          <span>{add}</span>
        </button>
      </HoverTip>
      <Dialog
        open={!!modal}
        onOpenChange={(open) => {
          if (!open) setModal(null)
        }}
      >
        <DialogContent className="th-modal sm:max-w-md" showCloseButton>
          <DialogTitle>
            {modal === 'add' ? add : modal === 'checklist' ? panel?.name : panel ? '修改面板' : '新建检查表'}
          </DialogTitle>
          {pinError && <p role="alert">无法持久保存固定项。</p>}
          {error && <p role="alert">{error}</p>}
          {modal === 'editPanel' && (
            <PanelEditor
              item={panel}
              names={[
                ...panels.filter((p) => p.id !== panelId).map((p) => p.name),
                ...availableTools.map((item) => t(item.labelKey)),
                ...teamNavigation.map((nav) => t(nav.labelKey)),
              ]}
              onSave={(item) => {
                update(item)
                setPanelId(item.id)
                setModal('checklist')
              }}
            />
          )}
          {modal === 'checklist' && panel && (
            <ChecklistView
              item={panel}
              edit={() => setModal('editPanel')}
              onChange={(item) => {
                update(item)
                if (!item.enabled) setModal('add')
              }}
            />
          )}
          {modal === 'add' && (
            <>
              <Button
                onClick={() => {
                  setPanelId('')
                  setModal('editPanel')
                }}
              >
                <ListChecks />
                新建检查表
              </Button>
              {panels
                .filter((p) => !p.enabled)
                .map((p) => (
                  <button key={p.id} className="th-choice" onClick={() => update({ ...p, enabled: true })}>
                    恢复面板 · {p.name}
                    <Plus size={16} />
                  </button>
                ))}
              <p>选择常用模块固定到侧栏，取消固定不会删除资料。</p>
              {localDemo && (
                <p className="lw-shortcuts-note" role="note">
                  {t('localShortcutsHint')}
                </p>
              )}
              <div className="th-choices">
                {availableTools.map((item) => (
                  <button
                    key={item.id}
                    className="th-choice"
                    aria-pressed={pins.includes(item.id)}
                    onClick={() => {
                      const next = pins.includes(item.id)
                        ? pins.filter((id) => id !== item.id)
                        : [...pins, item.id]
                      setPins(next)
                      try {
                        localStorage.setItem('team-demo:pins', JSON.stringify(next))
                        setPinError(false)
                      } catch {
                        setPinError(true)
                      }
                    }}
                  >
                    <WorkbenchNavIcon icon={item.icon} brandSrc={item.brandIcon} />
                    {t(item.labelKey)}
                    {pins.includes(item.id) ? <Check size={16} /> : <Plus size={16} />}
                  </button>
                ))}
              </div>
              <Button onClick={() => setModal(null)}>完成</Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}
