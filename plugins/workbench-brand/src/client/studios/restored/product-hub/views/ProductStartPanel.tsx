/**
 * 空库起步卡：一句话介绍或粘贴资料开始第一份产品档案。
 * 只展示入口与流程说明，不预填产品数据，也不虚构分析进度。
 */
import { Plus } from 'lucide-react'
import { Button } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'

const START_STEPS = [
  {
    step: '01',
    title: '产品知识母文档',
    desc: '把当前草稿与引用资料整理成可核对的母文档，标注来源与缺口。',
  },
  {
    step: '02',
    title: '用户画像与消费场景',
    desc: '基于已确认的母文档，梳理核心人群、消费场景与优先级。',
  },
  {
    step: '03',
    title: '核心卖点',
    desc: '每条卖点同时给出依据，核对后再确认，归档由你单独决定。',
  },
] as const

export function ProductStartPanel(props: {
  readonly pendingSeedCount: number
  readonly seedImporting: boolean
  readonly onNewProduct: () => void
  readonly onImportSeeds: () => void
  readonly onOpenStructuredImport: () => void
}) {
  const { pendingSeedCount, seedImporting, onNewProduct, onImportSeeds, onOpenStructuredImport } = props
  return (
    <section className="ph-start" id="ph-start" aria-label="开始第一份产品档案">
      <div className="ph-start__intro">
        <p className="ph-overline">
          <span>起步</span> START A PRODUCT
        </p>
        <h2 className="ph-start__title">从一句话，或一份现成资料开始。</h2>
        <p className="ph-start__desc">
          像给新同事介绍产品一样，说说产品名称、给谁用、有什么特点；也可以直接粘贴产品介绍、规格参数或检测资料。
        </p>
        <p className="ph-start__desc ph-start__desc--muted">
          先收进当前空间草稿，再由你逐阶段发起分析与确认；资料不会自动上传，未填写的字段保持空白。
        </p>
        <div className="ph-start__actions">
          <Button variant="primary" onClick={onNewProduct}>
            <Plus size={14} aria-hidden="true" />
            <span>新建产品</span>
          </Button>
          <Button
            variant="secondary"
            onClick={onOpenStructuredImport}
            data-product-import-structured=""
          >
            <span>结构化导入 JSON…</span>
          </Button>
          {pendingSeedCount > 0 ? (
            <Button
              variant="secondary"
              disabled={seedImporting}
              onClick={onImportSeeds}
              data-product-import-seeds=""
              data-product-import-seeds-empty=""
            >
              <span>{seedImporting ? '导入中…' : `导入示例产品（${pendingSeedCount}）`}</span>
            </Button>
          ) : null}
        </div>
      </div>
      <ol className="ph-start__steps" aria-label="三步分析说明">
        {START_STEPS.map((item) => (
          <li key={item.step} className="ph-startStep">
            <span className="ph-startStep__num" aria-hidden="true">{item.step}</span>
            <span className="ph-startStep__copy">
              <strong>{item.title}</strong>
              <p>{item.desc}</p>
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
