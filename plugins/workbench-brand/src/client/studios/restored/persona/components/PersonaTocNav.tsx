import { MODULE_DEFS, PACKAGING_LABELS, POSITIONING_LABELS } from '../options.ts'
import type { ModuleId, PackagingId, PositioningId } from '../types.ts'
import { IconList, IconPanelLeftClose } from './icons.tsx'

export function PersonaTocNav({
  selectedPositioning,
  selectedPackaging,
  activeSection,
  onActivate,
  onCollapse,
}: {
  readonly selectedPositioning: PositioningId | ''
  readonly selectedPackaging: PackagingId | ''
  readonly activeSection: ModuleId
  readonly onActivate: (id: ModuleId) => void
  readonly onCollapse?: () => void
}) {
  function jump(id: ModuleId) {
    onActivate(id)
    if (typeof document === 'undefined') return
    document.getElementById(`persona-module-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  return (
    <section className="persona-toc-nav-card" aria-label="人设文档目录">
      <header className="persona-toc-nav-card__head">
        <div className="persona-toc-nav-card__title-row">
          <div className="persona-toc-nav-card__title">
            <IconList size={16} />
            <span>档案目录导航</span>
          </div>
          {onCollapse ? (
            <button
              type="button"
              className="persona-toc-nav-card__collapse"
              aria-label="收起侧边栏"
              onClick={onCollapse}
            >
              <IconPanelLeftClose size={15} />
            </button>
          ) : null}
        </div>
        <p className="persona-toc-nav-card__lead">点击章节快速跳转定位并查阅或编辑详情</p>
      </header>
      <div className="persona-toc-nav-card__body">
        {selectedPositioning || selectedPackaging ? (
          <div className="persona-toc-overview">
            {selectedPositioning ? (
              <div className="persona-toc-overview__item">
                <span className="persona-toc-overview__label">主方案</span>
                <span className="persona-toc-overview__val">
                  方案 {selectedPositioning} · {POSITIONING_LABELS[selectedPositioning]}
                </span>
              </div>
            ) : null}
            {selectedPackaging ? (
              <div className="persona-toc-overview__item">
                <span className="persona-toc-overview__label">主包装</span>
                <span className="persona-toc-overview__val">{PACKAGING_LABELS[selectedPackaging]}</span>
              </div>
            ) : null}
          </div>
        ) : null}
        <nav className="persona-toc-list" aria-label="人设文档目录">
          {MODULE_DEFS.map((def) => {
            const active = activeSection === def.id
            return (
              <button
                key={def.id}
                type="button"
                className={`persona-toc-item${active ? ' is-active' : ''}`}
                aria-current={active ? 'true' : undefined}
                onClick={() => jump(def.id)}
              >
                <span className="persona-toc-item__num">{def.num}</span>
                <span className="persona-toc-item__label">{def.title}</span>
              </button>
            )
          })}
        </nav>
      </div>
    </section>
  )
}
