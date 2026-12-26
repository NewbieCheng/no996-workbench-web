/**
 * 直播本场商品的手写清单编辑器（受控）。
 */
import { Icon } from '../icons.tsx'
import { Button, Input } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { RestoredLiveProduct } from '../types.ts'

export interface LiveProductsEditorProps {
  readonly products?: readonly RestoredLiveProduct[]
  readonly onAddProduct?: () => void
  readonly onUpdateProduct?: (id: string, patch: Partial<RestoredLiveProduct>) => void
  readonly onRemoveProduct?: (id: string) => void
  readonly onMoveProduct?: (id: string, direction: -1 | 1) => void
}

export function LiveProductsEditor({
  products,
  onAddProduct,
  onUpdateProduct,
  onRemoveProduct,
  onMoveProduct,
}: LiveProductsEditorProps) {
  return (
    <section className="slr-products" aria-label="本场商品">
      <div className="slr-products__head">
        <h4>本场商品（手写清单）</h4>
        <span>手动维护并随草稿自动保存；不会自动生成讲解或伪造库存价格。</span>
      </div>
      {products && products.length ? (
        <ul className="slr-products__list">
          {products.map((product, index) => (
            <li key={product.id} className="slr-products__row">
              <Input
                containerClassName="slr-control"
                inputClassName="slr-input"
                aria-label={`第 ${index + 1} 个商品名称`}
                value={product.name}
                maxLength={60}
                placeholder="商品名称"
                onChange={(event) => onUpdateProduct?.(product.id, { name: event.target.value })}
              />
              <Input
                containerClassName="slr-control"
                inputClassName="slr-input"
                aria-label={`第 ${index + 1} 个商品备注`}
                value={product.note}
                maxLength={120}
                placeholder="卖点 / 价格 / 库存备注（可选）"
                onChange={(event) => onUpdateProduct?.(product.id, { note: event.target.value })}
              />
              <div className="slr-story__tools">
                {onMoveProduct ? (
                  <>
                    <Button size="sm"
                      disabled={index === 0}
                      aria-label={`上移第 ${index + 1} 个商品`}
                      onClick={() => onMoveProduct(product.id, -1)}
                    >
                      <Icon name="up" size={13} />
                      上移
                    </Button>
                    <Button size="sm"
                      disabled={index === (products?.length ?? 1) - 1}
                      aria-label={`下移第 ${index + 1} 个商品`}
                      onClick={() => onMoveProduct(product.id, 1)}
                    >
                      <Icon name="down" size={13} />
                      下移
                    </Button>
                  </>
                ) : null}
                <Button tone="danger" size="sm"
                  aria-label={`删除第 ${index + 1} 个商品`}
                  onClick={() => onRemoveProduct?.(product.id)}
                >
                  <Icon name="trash" size={13} />
                  删除
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="slr-products__empty">还没有商品。可手动添加本场要讲的产品。</p>
      )}
      <div>
        <Button size="sm" onClick={onAddProduct}>
          <Icon name="plus" size={13} />
          添加商品
        </Button>
      </div>
    </section>
  )
}
