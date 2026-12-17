import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { localReferenceNavigation } from '@/app/navigation'
import { demoImages, demoProduct, previewNotice, UI_REFERENCE_LABEL } from './index.ts'
import './ui-reference.css'

/**
 * U0 占位页：仅用于在 U1–U5 落盘前验证五个页签、选中态、路由刷新与共享样例。
 * U1–U5 完成后由 U6 在 LocalWorkbench 中把对应路由替换为各自的真实组件，
 * 这些占位组件不会进入任何业务页面目录。
 */

type StubId = 'product-hub' | 'product-images' | 'template-posters' | 'poster-remake' | 'detail-page'

const STUB_SAMPLES: Record<StubId, { imageId: string; lines: string[]; chips: string[] }> = {
  'product-hub': {
    imageId: 'photo-front',
    lines: ['三份母文档：产品母文档 / 核心卖点卡 / 用户洞察卡', '基础认知与卖点、洞察均已准备为只读样例。'],
    chips: ['产品母文档', '核心卖点卡', '用户洞察卡'],
  },
  'product-images': {
    imageId: 'output-annotation',
    lines: ['八张同系列示例实拍（正面、45°、侧面、背面、俯视、细节、包装、场景）。', '白底主图 / 场景图 / 卖点标注图三类预置输出示例。'],
    chips: ['白底主图', '场景图', '卖点标注图'],
  },
  'template-posters': {
    imageId: 'poster-finished-scene',
    lines: ['三种模板：营销场景 / 营销卖点 / 产品成分。', '三种尺寸：3:4 / 9:16 / 1:1；三种主题：暖棕 / 红白 / 翠绿。'],
    chips: ['3:4', '9:16', '1:1'],
  },
  'poster-remake': {
    imageId: 'poster-reference',
    lines: ['四步流程：参考海报 → 拆解要点 → 我的文案 → 质检生成。', '参考海报、色彩/版式/文本拆解与成品样张均为共享只读样例。'],
    chips: ['参考海报', '拆解要点', '我的文案', '质检生成'],
  },
  'detail-page': {
    imageId: 'detail-preview-red-white',
    lines: ['五步向导：资料交接卡 → 内容框架 → 选定文案 → 分屏线框 → 视觉导出。', '三版文案 A/B/C、五屏示例与红白/暖棕/深蓝三套主题样张。'],
    chips: ['A 版', 'B 版', 'C 版'],
  },
}

export default function ReferencePageStub({ page }: { page: StubId }) {
  const { t } = useTranslation('workbench')
  const [notice, setNotice] = useState<string | null>(null)
  const item = localReferenceNavigation.find((entry) => entry.id === page)!
  const sample = STUB_SAMPLES[page]
  const image = demoImages[sample.imageId]

  return (
    <section className="lw-ref-stub" aria-labelledby={`lw-ref-stub-title-${item.id}`}>
      <header className="lw-ref-stub__head">
        <div className="lw-ref-stub__heading">
          <span className="lw-ref-stub__eyebrow">{t('uiReferenceStubEyebrow')}</span>
          <h1 id={`lw-ref-stub-title-${item.id}`}>{t(item.labelKey)}</h1>
          <p>{t(item.descriptionKey)}</p>
        </div>
        <span className="lw-ref-badge" data-ui-preview-badge>
          {t('uiReferencePreviewBadge')}
        </span>
      </header>

      <p className="lw-ref-stub__note" role="note">
        {t('uiReferenceStubNote')}
      </p>

      <div className="lw-ref-stub__grid">
        <article className="lw-ref-stub__card">
          <h2>{t('uiReferenceStubSampleLabel')}</h2>
          <p className="lw-ref-stub__product">
            <strong>{demoProduct.name}</strong>
            <span>{demoProduct.tagline}</span>
          </p>
          <ul>
            {sample.lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <div className="lw-ref-stub__chips">
            {sample.chips.map((chip) => (
              <span key={chip}>{chip}</span>
            ))}
          </div>
        </article>

        {image && (
          <figure className="lw-ref-stub__figure">
            <img src={image.src} alt={image.alt} width={image.width} height={image.height} />
            <figcaption>{image.label}</figcaption>
          </figure>
        )}
      </div>

      <div className="lw-ref-stub__actions">
        <button
          type="button"
          className="lw-ref-stub__button"
          onClick={() =>
            setNotice(
              previewNotice('select-product', {
                target: demoProduct.name,
                effect: '已切换到共享示例产品。',
              }).text,
            )
          }
        >
          {t('uiReferenceStubAction')}
        </button>
        {notice && (
          <p className="lw-ref-stub__notice" role="status" aria-live="polite">
            {notice}
          </p>
        )}
      </div>

      <footer className="lw-ref-stub__footer">
        <span>{UI_REFERENCE_LABEL}</span> · {t('uiReferenceFooterNote')}
      </footer>
    </section>
  )
}
