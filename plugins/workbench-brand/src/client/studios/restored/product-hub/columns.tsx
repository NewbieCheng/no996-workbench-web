/**
 * 产品列表的 StudioDataTable 列定义。
 *
 * 只负责单元格渲染；rowKey、选中态与行点击/操作事件隔离仍由页面和
 * StudioDataTable 负责，列里不绑定点击回调。
 */
import type { ReactNode } from 'react'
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
}

export const PRODUCT_TABLE_EMPTY_TEXT = '当前空间还没有产品；可直接编辑下方新建草稿。'

export function productRowKey(row: ProductListRow): string {
  return row.key
}

export function buildProductColumns(handlers: ProductColumnHandlers): ProductTableColumn[] {
  return [
    {
      key: 'label',
      label: '产品名称',
      render: (row) => (
        <span className="ph-productCell">
          <strong>{row.label}</strong>
          {row.ref ? <span className="ph-productCell__hint">引用自当前空间产品档案</span> : null}
        </span>
      ),
    },
    { key: 'meta', label: '版本 / 来源', width: '200px' },
    {
      key: 'status',
      label: '状态',
      width: '88px',
      render: (row) => (
        <span className={`ph-chip ${row.key === '__new__' || handlers.hasDraft(row) ? 'is-draft' : 'is-empty'}`}>
          {row.status}
        </span>
      ),
    },
  ]
}
