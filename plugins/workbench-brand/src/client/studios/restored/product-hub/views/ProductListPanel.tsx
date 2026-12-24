/**
 * 产品列表受控面板：搜索、空态、示例导入入口与数据表。
 * 只接收数据与回调，不直接读写宿主存储；行点击由页面注入。
 */
import { FileText, Plus, Search } from 'lucide-react'
import {
  StudioDataTable,
  StudioSection,
} from '../../shared/studio-ui.tsx'
import { Button, Input } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  PRODUCT_TABLE_EMPTY_TEXT,
  buildProductColumns,
  productRowKey,
} from '../columns.tsx'
import type { ProductListRow } from '../types.ts'

export function ProductListPanel(props: {
  readonly hostCount: number
  readonly searchableCount: number
  readonly filteredCount: number
  readonly query: string
  readonly onQueryChange: (value: string) => void
  readonly pendingSeedCount: number
  readonly seedImporting: boolean
  readonly onImportSeeds: () => void
  readonly onNewProduct: () => void
  readonly rows: readonly ProductListRow[]
  readonly currentKey: string
  readonly hasDraft: (row: ProductListRow) => boolean
  readonly onRowClick: (row: ProductListRow) => void
}) {
  const {
    hostCount, searchableCount, filteredCount, query, onQueryChange, pendingSeedCount, seedImporting,
    onImportSeeds, onNewProduct, rows, currentKey, hasDraft, onRowClick,
  } = props
  return (
    <StudioSection
      title="产品列表"
      subtitle="当前空间的产品档案与本地草稿；点击一行切换，下方会载入对应的产品档案与三阶段分析。"
      badge={`${filteredCount} 款`}
      className="ph-list"
      actions={
        <>
          {pendingSeedCount > 0 ? (
            <Button
              variant="outline"
              size="sm"
              className="rv-btn rv-btn--sm"
              disabled={seedImporting}
              onClick={onImportSeeds}
              data-product-import-seeds=""
            >
              <Plus size={12} aria-hidden="true" />
              <span>{seedImporting ? '导入中…' : `导入示例产品（${pendingSeedCount}）`}</span>
            </Button>
          ) : null}
          <Button variant="outline" size="sm" className="rv-btn rv-btn--sm" onClick={onNewProduct}>
            <Plus size={12} aria-hidden="true" />
            <span>新建产品</span>
          </Button>
        </>
      }
    >
      <div className="ph-listToolbar">
        <div className="ph-searchWrap">
          <Search size={14} aria-hidden="true" />
          <Input
            className="ph-plainInput"
            containerClassName="ph-plainField"
            inputClassName="rv-input ph-search"
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.currentTarget.value)}
            placeholder="搜索产品名称、编号或草稿名…"
            aria-label="搜索产品"
          />
        </div>
        <span className="ph-listCount" data-product-list-count="">
          {query.trim()
            ? `匹配 ${filteredCount} / ${hostCount} 款产品`
            : `共 ${filteredCount} 款产品 · 含新建草稿`}
        </span>
        {query.trim() ? (
          <Button
            variant="outline"
            size="sm"
            className="rv-btn rv-btn--sm"
            onClick={() => onQueryChange('')}
            data-product-search-clear=""
          >
            清除搜索
          </Button>
        ) : null}
      </div>
      {searchableCount === 0 ? (
        <div className="ph-emptyBox" role="status" data-product-empty="library">
          <FileText size={18} aria-hidden="true" />
          <div className="ph-emptyBoxText">
            <strong>还没有产品档案</strong>
            <p>{PRODUCT_TABLE_EMPTY_TEXT}</p>
          </div>
          {pendingSeedCount > 0 ? (
            <Button
              variant="outline"
              className="rv-btn"
              disabled={seedImporting}
              onClick={onImportSeeds}
              data-product-import-seeds-empty=""
            >
              <Plus size={13} aria-hidden="true" />
              <span>{seedImporting ? '导入中…' : '导入示例产品'}</span>
            </Button>
          ) : null}
          <Button variant="primary" className="rv-primaryBtn" onClick={onNewProduct}>
            <Plus size={13} aria-hidden="true" />
            <span>新建产品</span>
          </Button>
        </div>
      ) : query.trim() && filteredCount === 0 ? (
        <div className="ph-emptyBox" role="status" data-product-empty="search">
          <Search size={18} aria-hidden="true" />
          <div className="ph-emptyBoxText">
            <strong>没有匹配的产品</strong>
            <p>未找到与「{query.trim()}」匹配的产品；可清除搜索查看全部。</p>
          </div>
          <Button variant="outline" className="rv-btn" onClick={() => onQueryChange('')}>
            清除搜索
          </Button>
        </div>
      ) : null}
      <StudioDataTable<ProductListRow>
        columns={buildProductColumns({
          hasDraft,
          isSelected: (row) => row.key === currentKey,
        })}
        rows={rows}
        rowKey={productRowKey}
        selectedKey={currentKey}
        onRowClick={onRowClick}
        emptyText={PRODUCT_TABLE_EMPTY_TEXT}
        className="ph-table"
      />
      <p className="ph-hint">
        草稿自动保存在当前空间；点成果卡查看、编辑和确认，归档入库在成果卡中显式操作。
      </p>
    </StudioSection>
  )
}
