/**
 * 产品列表的 StudioDataTable 列定义（对齐六页原型产品表）。
 *
 * 列：产品图片与名称（含副标题）、产品类别、包装规格、档案状态、操作（当前/查看）。
 * 只负责单元格渲染；rowKey、选中态与行点击仍由页面和 StudioDataTable 负责，
 * 列里不绑定点击回调。宿主引用没有图片时用占位图标，不推断图片。
 */
import type { ReactNode } from 'react'
import { Package } from 'lucide-react'
import type { ProductListRow } from './types.ts'

export interface ProductTableColumn {
  key: string
  label: string
  width?: string
  align?: 'left' | 'center' | 'right'
  render?: (row: ProductListRow) => ReactNode
}

export interface ProductColumnHandlers {
  /** 该行是否已有本地草稿（决定状态标签的强调样式）。 */
  readonly hasDraft: (row: ProductListRow) => boolean
  /** 该行是否为当前选中产品（操作列显示「当前」而非「查看」）。 */
  readonly isSelected: (row: ProductListRow) => boolean
}

export const PRODUCT_TABLE_EMPTY_TEXT = '当前空间还没有产品；点「新建产品」粘贴介绍或添加资料即可开始。'

export function productRowKey(row: ProductListRow): string {
  return row.key
}

export function buildProductColumns(handlers: ProductColumnHandlers): ProductTableColumn[] {
  return [
    {
      key: 'label',
      label: '产品名称',
      width: '280px',
      render: (row) => (
        <span style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          {row.image ? (
            <img
              src={row.image}
              alt=""
              width={46}
              height={46}
              style={{ width: 46, height: 46, objectFit: 'cover', borderRadius: 2, border: '1px solid var(--border)', flex: 'none' }}
            />
          ) : (
            <span
              aria-hidden="true"
              style={{
                width: 46,
                height: 46,
                display: 'grid',
                placeItems: 'center',
                borderRadius: 2,
                border: '1px solid var(--border)',
                color: 'var(--muted-foreground)',
                flex: 'none',
              }}
            >
              <Package size={19} strokeWidth={1.6} />
            </span>
          )}
          <span className="ph-productCell">
            <strong>{row.label}</strong>
            {row.subtitle ? <span className="ph-productCell__hint">{row.subtitle}</span> : null}
          </span>
        </span>
      ),
    },
    { key: 'category', label: '产品类别', width: '140px' },
    { key: 'spec', label: '包装规格', width: '160px' },
    {
      key: 'status',
      label: '档案状态',
      width: '130px',
      render: (row) => (
        <span className={`ph-chip ${row.status === '已确认' ? 'is-ok' : row.key === '__new__' || handlers.hasDraft(row) ? 'is-draft' : 'is-empty'}`}>
          {row.status}
        </span>
      ),
    },
    {
      key: 'actions',
      label: '操作',
      width: '90px',
      align: 'right',
      render: (row) => <span>{handlers.isSelected(row) ? '当前' : '查看'}</span>,
    },
  ]
}
