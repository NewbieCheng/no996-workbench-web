import { motion, useReducedMotion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router-dom'
import { HoverTip } from '@no996/ui/tooltip'
import { localReferenceNavigation } from '@/app/navigation'
import { WorkbenchNavIcon } from '@/app/WorkbenchNavIcon'

/**
 * 本地壳的“内容创作”分组：五个 UI 参考入口（U1–U5）。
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
    <section
      className="wb-nav-group lw-reference-links"
      aria-label={t('localReferenceNavAria')}
      data-wb-local-reference-nav
    >
      {!iconRail && <p className="lw-nav-group-label">{t('navGroupContent')}</p>}
      {localReferenceNavigation.map((item) => {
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
                  <WorkbenchNavIcon icon={item.icon} />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          </HoverTip>
        )
      })}
    </section>
  )
}
