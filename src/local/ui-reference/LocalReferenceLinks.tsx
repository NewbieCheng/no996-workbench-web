import { motion, useReducedMotion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router-dom'
import { HoverTip } from '@no996/ui/tooltip'
import { localReferenceNavigation } from '@/app/navigation'
import { WorkbenchNavIcon } from '@/app/WorkbenchNavIcon'

/**
 * 本地壳的 UI 参考入口：按原版分组展示人设、创作、音视频、扩展与账号页面。
 * IP 口播视频与视频工厂两个视频制作平台不在此导航内。
 * 放在 WorkbenchFrame 的 nav.shortcuts 插槽里，沿用团队链接相同的 `.wb-nav-item`
 * 与滑动选中背景；不使用旧 `navigation` 的完整业务列表，避免出现未注册路由。
 */
export function LocalReferenceLinks({
  iconRail,
  onNavigate,
}: {
  iconRail: boolean
  onNavigate?: () => void
}) {
  const { t } = useTranslation('workbench')
  const reduceMotion = useReducedMotion()

  return (
    <div className="lw-reference-groups" aria-label={t('localReferenceNavAria')} data-wb-local-reference-nav>
      {(['navGroupContent', 'navGroupAv', 'navGroupDownload', 'navGroupAccount'] as const).map((groupKey) => {
        const items = localReferenceNavigation.filter((item) => item.groupKey === groupKey)
        if (items.length === 0) return null
        return (
          <section key={groupKey} className="wb-nav-group lw-reference-links">
            {!iconRail && <p className="lw-nav-group-label">{t(groupKey)}</p>}
            {items.map((item) => {
              const label = t(item.labelKey)
              return (
                <HoverTip key={item.id} label={label} side="right" enabled={iconRail}>
                  <NavLink
                    to={item.path}
                    onClick={onNavigate}
                    className={({ isActive }) => `wb-nav-item ${isActive ? 'wb-nav-item--active' : ''}`}
                    aria-label={label}
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.div
                            className="wb-nav-selection"
                            aria-hidden="true"
                            layoutId="nav-selection"
                            initial={false}
                            transition={
                              reduceMotion
                                ? { duration: 0 }
                                : { type: 'spring', stiffness: 520, damping: 40, mass: 0.7 }
                            }
                          />
                        )}
                        <WorkbenchNavIcon icon={item.icon} brandSrc={item.brandIcon} />
                        <span>{label}</span>
                      </>
                    )}
                  </NavLink>
                </HoverTip>
              )
            })}
          </section>
        )
      })}
    </div>
  )
}
