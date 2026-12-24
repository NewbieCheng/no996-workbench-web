import { useState } from 'react'
import { Package } from 'lucide-react'
import { Button, Dialog, EmptyState, Input, NavRow, Select } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { categories, products, type Form, type Update } from './model.ts'

const PRODUCT_KINDS = [...categories, '一般商品或服务'].map((value) => ({ value, label: value }))

export function ProductPicker({ product, update }: { product: Form['product']; update: Update }) {
  const [open, setOpen] = useState(false)
  const [library, setLibrary] = useState(products)
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(false)
  const [kind, setKind] = useState(categories[0])
  const matches = library.filter((item) => item.join('').toLowerCase().includes(query.trim().toLowerCase()))

  function openChooser() {
    setAdding(false)
    setQuery('')
    setOpen(true)
  }

  function bind(next: string[] | null) {
    if (next !== product) {
      update({
        product: next,
        notes: '',
        manualHealth: null,
        category: next && categories.includes(next[1]) ? next[1] : categories[0],
        legal: categories[0],
      })
    }
    setOpen(false)
  }

  return (
    <div className="dept-stack">
      <span>关联产品</span>
      <div className="dept-full-width">
        <Button id="pick" variant="secondary" onClick={openChooser}>
          <span className="dept-picker-main">
            {product ? (
              <>
                <b>{product[0]}</b>
                <small className="dept-picker-meta">
                  {product[1]} · {products.includes(product) ? '示例产品' : '临时添加'}
                </small>
              </>
            ) : (
              '搜索产品或添加自己的产品'
            )}
          </span>
          <span className="dept-picker-action">{product ? '更换' : '选择'} ›</span>
        </Button>
      </div>
      {!product && (
        <small id="productHint" className="dept-hint-text">
          非产品内容可跳过，也可以临时添加产品。
        </small>
      )}
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="关联产品"
        size="md"
        closeLabel="取消"
        footer={adding ? (
          <>
            <Button id="close" variant="secondary" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button id="return" variant="secondary" onClick={() => setAdding(false)}>
              返回选择
            </Button>
            <Button
              id="bind"
              disabled={!query.trim()}
              variant="primary"
              onClick={() => {
                const next = [query.trim(), kind]
                setLibrary([...library, next])
                bind(next)
              }}
            >
              确认关联
            </Button>
          </>
        ) : (
          <>
            <Button id="close" variant="secondary" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button id="none" variant="secondary" onClick={() => bind(null)}>
              不关联产品
            </Button>
            <Button
              id="add"
              variant="primary"
              onClick={() => {
                setKind(categories[0])
                setAdding(true)
              }}
            >
              ＋ 添加我的产品
            </Button>
          </>
        )}
      >
        <div id="chooser" aria-label="关联产品" className="dept-stack">
          {adding ? (
            <>
              <Input
                id="name"
                label="产品名称"
                maxLength={80}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <Select
                id="kind"
                variant="field"
                label="产品类别"
                ariaLabel="产品类别"
                value={kind}
                options={PRODUCT_KINDS}
                onChange={setKind}
              />
              <small className="dept-hint-text">请以包装标签、登记或备案资料为准。拿不准时选「类别待确认」。</small>
            </>
          ) : (
            <>
              <p className="dept-hint-text">当前使用示例产品库。你也可以临时添加自己的产品。</p>
              <Input
                id="query"
                aria-label="搜索产品"
                placeholder="搜索产品名称或类别"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <div id="matches" className="dept-dialog-scroll">
                {matches.map((item, index) => (
                  <NavRow
                    key={index}
                    icon={<Package size={16} aria-hidden="true" />}
                    title={item[0]}
                    hint={`${item[1]} · ${products.includes(item) ? '示例' : '本次添加'}`}
                    onClick={() => bind(item)}
                  />
                ))}
                {!matches.length && <EmptyState compact title="没找到产品，可以在下方添加。" />}
              </div>
            </>
          )}
        </div>
      </Dialog>
    </div>
  )
}
