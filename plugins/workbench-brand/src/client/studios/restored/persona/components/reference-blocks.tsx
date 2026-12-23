import type { StudioReference } from '../../../types.ts'
import { IconChevronDown } from './icons.tsx'

export function RefSingle({
  label,
  refs,
  selectedId,
  onSelect,
  onClear,
  emptyText,
}: {
  readonly label: string
  readonly refs: readonly StudioReference[]
  readonly selectedId: string
  readonly onSelect: (id: string) => void
  readonly onClear: () => void
  readonly emptyText: string
}) {
  const missing = Boolean(selectedId) && !refs.some((ref) => ref.id === selectedId)
  return (
    <div className="persona-ref-section" role="group" aria-label={label}>
      <div className="persona-ref-section__title">
        <span>{label}</span>
        <small>宿主提供 · 可取消引用</small>
      </div>
      {refs.length === 0 ? (
        <p className="persona-ref-empty">{emptyText}</p>
      ) : (
        <ul className="persona-ref-list">
          {refs.map((ref) => {
            const active = selectedId === ref.id
            return (
              <li key={ref.id} className={`persona-ref-item${active ? ' is-active' : ''}`}>
                <span className="persona-ref-item__body">
                  <span className="persona-ref-item__label">
                    {ref.label}
                    {ref.version ? <em className="persona-ref-item__ver">{ref.version}</em> : null}
                  </span>
                  <span className="persona-ref-item__meta">
                    ID {ref.id}
                    {ref.hint ? ` · ${ref.hint}` : ''}
                  </span>
                </span>
                <button
                  type="button"
                  className="persona-ref-item__btn"
                  aria-pressed={active}
                  onClick={() => (active ? onClear() : onSelect(ref.id))}
                >
                  {active ? '取消引用' : '引用'}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {missing ? (
        <div className="persona-ref-invalid" role="alert">
          <span>原引用已不可用（ID：{selectedId}），可能已被移除或无权访问。</span>
          <button type="button" onClick={onClear}>
            取消引用
          </button>
        </div>
      ) : null}
    </div>
  )
}

export function RefMulti({
  label,
  refs,
  selectedIds,
  onToggle,
  emptyText,
}: {
  readonly label: string
  readonly refs: readonly StudioReference[]
  readonly selectedIds: readonly string[]
  readonly onToggle: (id: string) => void
  readonly emptyText: string
}) {
  return (
    <div className="persona-ref-section" role="group" aria-label={label}>
      <div className="persona-ref-section__title">
        <span>{label}</span>
        <small>可多选 · 取消后本次不再引用</small>
      </div>
      {refs.length === 0 ? (
        <p className="persona-ref-empty">{emptyText}</p>
      ) : (
        <ul className="persona-ref-list">
          {refs.map((ref) => {
            const active = selectedIds.includes(ref.id)
            return (
              <li key={ref.id} className={`persona-ref-item${active ? ' is-active' : ''}`}>
                <span className="persona-ref-item__body">
                  <span className="persona-ref-item__label">
                    {ref.label}
                    {ref.version ? <em className="persona-ref-item__ver">{ref.version}</em> : null}
                  </span>
                  <span className="persona-ref-item__meta">
                    ID {ref.id}
                    {ref.hint ? ` · ${ref.hint}` : ''}
                  </span>
                </span>
                <button
                  type="button"
                  className="persona-ref-item__btn"
                  aria-pressed={active}
                  onClick={() => onToggle(ref.id)}
                >
                  {active ? '取消引用' : '引用'}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export function ReferenceBlock({
  products,
  materials,
  productRefId,
  materialIds,
  onSelectProduct,
  onClearProduct,
  onToggleMaterial,
}: {
  readonly products: readonly StudioReference[]
  readonly materials: readonly StudioReference[]
  readonly productRefId: string
  readonly materialIds: readonly string[]
  readonly onSelectProduct: (id: string) => void
  readonly onClearProduct: () => void
  readonly onToggleMaterial: (id: string) => void
}) {
  const selectedCount =
    (productRefId && products.some((ref) => ref.id === productRefId) ? 1 : 0) +
    materialIds.filter((id) => materials.some((ref) => ref.id === id)).length
  return (
    <details className="persona-ref-block">
      <summary className="persona-ref-summary">
        <span className="persona-ref-summary__title">关联资料引用</span>
        <span className="persona-ref-summary__meta">来自当前空间；仅本次交接引用，可随时取消，不会写入正式资料。</span>
        <span className="persona-ref-summary__count">{selectedCount > 0 ? `已选 ${selectedCount}` : '可选'}</span>
        <IconChevronDown size={15} className="persona-ref-summary__chev" />
      </summary>
      <div className="persona-ref-body">
        <RefSingle
          label="关联产品"
          refs={products}
          selectedId={productRefId}
          onSelect={onSelectProduct}
          onClear={onClearProduct}
          emptyText="当前空间未提供产品引用；可选择在「产品定位」页新建本地草稿。"
        />
        <RefMulti
          label="参考资料"
          refs={materials}
          selectedIds={materialIds}
          onToggle={onToggleMaterial}
          emptyText="当前空间未提供可引用的素材或资料。"
        />
      </div>
    </details>
  )
}
