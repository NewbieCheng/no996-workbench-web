import { useRef } from 'react'
import type { Dispatch } from 'react'
import {
  Copy,
  Link2,
  Loader2,
  Mic,
  Paperclip,
  Save,
  Settings2,
  Sparkles,
  Trash2,
} from 'lucide-react'
import {
  MOMENTS_CATEGORIES,
  QUICK_SAMPLE_MATERIALS,
  QUICK_VOICE_SAMPLE,
  createQuickProducts,
  momentsCategoryById,
} from '../fixtures.ts'
import { getPersona } from '../model.ts'
import type { MomentsAction } from '../model.ts'
import type { MomentsRefState, QuickMaterialKind } from '../types.ts'

interface Props {
  state: MomentsRefState
  dispatch: Dispatch<MomentsAction>
}

function materialKindLabel(kind: QuickMaterialKind): string {
  if (kind === 'link') return '链接'
  if (kind === 'file') return '文件'
  if (kind === 'voice') return '语音'
  return '素材'
}

export default function QuickCreateView({ state, dispatch }: Props) {
  const quick = state.quick
  const persona = getPersona(state)
  const products = createQuickProducts()
  const product = products.find((item) => item.id === quick.productId) ?? null
  const selectedCategory = momentsCategoryById(quick.categoryId)
  const textRef = useRef<HTMLTextAreaElement>(null)

  return (
    <section className="mr-quick" aria-label="朋友圈快捷创作（示例）">
      <div className="mr-quick__top">
        <div className="mr-quick__row">
          <span className="mr-label">产品记忆</span>
          <select
            className="mr-select"
            aria-label="选择示例产品记忆"
            value={quick.productId}
            onChange={(event) => dispatch({ type: 'quick-product', productId: event.target.value })}
          >
            <option value="">不使用产品资料（本次不关联产品）</option>
            {products.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}（示例）
              </option>
            ))}
          </select>
          <span className="mr-chip">{product ? (product.docReady ? '示例母文档已就绪' : '缺少示例母文档') : '已关闭'}</span>
          {product && !product.docReady ? <span className="mr-hint mr-hint--warn">{product.hint}</span> : null}
        </div>
        <div className="mr-quick__row">
          <span className="mr-label">人设</span>
          <span className="mr-hint">
            {persona ? persona.name : '未选择人设卡（可在右上角切换）'}
          </span>
          {persona ? (
            <span className="mr-hint" data-writing-profile-status="ready">
              当前作者 · 表达偏好已读取 · 已读取样文（示例）
            </span>
          ) : (
            <span className="mr-hint mr-hint--warn">未选择人设：生成今日文案前会被提示先选择</span>
          )}
        </div>
      </div>

      <div className="mr-quick__box">
        <textarea
          ref={textRef}
          className="mr-textarea mr-quick__textarea"
          value={quick.input}
          onChange={(event) => dispatch({ type: 'quick-input', value: event.target.value })}
          placeholder="今天想说什么？写下一个想法、当天素材或一句金句，都可以直接生成朋友圈。"
          rows={5}
          onKeyDown={(event) => {
            if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
              event.preventDefault()
              dispatch({ type: 'quick-generate' })
            }
          }}
        />

        {quick.materials.length > 0 ? (
          <ul className="mr-materials" aria-label="已添加素材">
            {quick.materials.map((item) => (
              <li key={item.id} className="mr-material">
                <span className="mr-material__kind">{materialKindLabel(item.kind)}</span>
                <span className="mr-material__label" title={item.content ?? item.label}>
                  {item.label}
                </span>
                <button
                  type="button"
                  className="mr-icon-btn"
                  aria-label={`移除${item.label}`}
                  onClick={() => dispatch({ type: 'quick-remove-material', id: item.id })}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        {quick.linkOpen ? (
          <div className="mr-link-row">
            <input
              className="mr-input"
              value={quick.linkValue}
              onChange={(event) => dispatch({ type: 'quick-link-change', value: event.target.value })}
              placeholder="粘贴链接，例如 https://…"
              aria-label="示例链接地址"
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  dispatch({ type: 'quick-add-link' })
                }
              }}
            />
            <button type="button" className="mr-btn mr-btn--outline mr-btn--sm" onClick={() => dispatch({ type: 'quick-add-link' })}>
              添加示例链接
            </button>
            <span className="mr-hint">仅保存链接占位，不会访问该地址。</span>
          </div>
        ) : null}

        <div className="mr-quick__extra">
          <div className="mr-quick__type-row">
            <span className="mr-label">内容类型</span>
            <div className="mr-chip-row" role="radiogroup" aria-label="朋友圈内容类型">
              <button
                type="button"
                role="radio"
                aria-checked={quick.categoryId === ''}
                className={`mr-pick-chip${quick.categoryId === '' ? ' is-active' : ''}`}
                onClick={() => dispatch({ type: 'quick-category', categoryId: '' })}
              >
                不指定
              </button>
              {MOMENTS_CATEGORIES.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  role="radio"
                  aria-checked={quick.categoryId === category.id}
                  className={`mr-pick-chip${quick.categoryId === category.id ? ' is-active' : ''}`}
                  onClick={() => dispatch({ type: 'quick-category', categoryId: category.id })}
                >
                  {category.name}
                </button>
              ))}
            </div>
          </div>
          {selectedCategory ? (
            <div className="mr-quick__type-desc">
              <span className="mr-quick__type-fit">适合：{selectedCategory.suitableFor}</span>
              <span className="mr-quick__type-structure">结构：{selectedCategory.structure}</span>
            </div>
          ) : (
            <p className="mr-hint">不指定类型时，示例结果会使用默认模板并保留三个不同切口。</p>
          )}
        </div>

        {quick.toolPanel === 'voice' ? (
          <div className="mr-panel" role="region" aria-label="语音输入示例">
            <div className="mr-panel__head">
              <strong>语音输入（示例）</strong>
              <button type="button" className="mr-text-btn" onClick={() => dispatch({ type: 'quick-toggle-tool', tool: 'voice' })}>
                收起
              </button>
            </div>
            <p className="mr-hint">浏览器不会请求麦克风权限。点击下方按钮使用预置的示例转写文本。</p>
            <blockquote className="mr-quote">{QUICK_VOICE_SAMPLE}</blockquote>
            <button type="button" className="mr-btn mr-btn--primary mr-btn--sm" onClick={() => dispatch({ type: 'quick-add-voice-sample' })}>
              <Mic size={14} aria-hidden="true" /> 使用示例转写
            </button>
          </div>
        ) : null}

        {quick.toolPanel === 'upload' ? (
          <div className="mr-panel" role="region" aria-label="添加示例素材">
            <div className="mr-panel__head">
              <strong>选择示例素材文本</strong>
              <button type="button" className="mr-text-btn" onClick={() => dispatch({ type: 'quick-toggle-tool', tool: 'upload' })}>
                收起
              </button>
            </div>
            <p className="mr-hint">不会打开文件选择器或读取本机文件，只把下面的预置文本加入本次素材。</p>
            <ul className="mr-sample-list">
              {QUICK_SAMPLE_MATERIALS.map((sample) => (
                <li key={sample.id} className="mr-sample-item">
                  <div className="mr-sample-item__meta">
                    <span className="mr-sample-item__name">{sample.label}</span>
                    <span className="mr-hint">{sample.sizeLabel}</span>
                    <p className="mr-sample-item__text">{sample.content}</p>
                  </div>
                  <button
                    type="button"
                    className="mr-btn mr-btn--outline mr-btn--sm"
                    onClick={() => dispatch({ type: 'quick-add-material', materialId: sample.id })}
                  >
                    加入素材
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="mr-quick__toolbar">
          <div className="mr-tools">
            <button type="button" className="mr-tool" onClick={() => textRef.current?.focus()}>
              文字
            </button>
            <button
              type="button"
              className={`mr-tool${quick.toolPanel === 'voice' ? ' is-active' : ''}`}
              onClick={() => dispatch({ type: 'quick-toggle-tool', tool: 'voice' })}
            >
              <Mic size={14} aria-hidden="true" /> 语音
            </button>
            <button
              type="button"
              className={`mr-tool${quick.toolPanel === 'upload' ? ' is-active' : ''}`}
              onClick={() => dispatch({ type: 'quick-toggle-tool', tool: 'upload' })}
            >
              <Paperclip size={14} aria-hidden="true" /> 上传
            </button>
            <button
              type="button"
              className={`mr-tool${quick.linkOpen ? ' is-active' : ''}`}
              onClick={() => dispatch({ type: 'quick-toggle-link' })}
            >
              <Link2 size={14} aria-hidden="true" /> 链接
            </button>
          </div>
          <button type="button" className="mr-quick__idea" onClick={() => dispatch({ type: 'quick-pick-idea' })}>
            <Sparkles size={14} aria-hidden="true" /> 没有想法？让 AI 帮我选
          </button>
        </div>
      </div>

      <div className="mr-quick__submit-row">
        <button
          type="button"
          className="mr-btn mr-btn--primary"
          onClick={() => dispatch({ type: 'quick-generate' })}
          disabled={quick.generating}
        >
          {quick.generating ? (
            <>
              <Loader2 size={15} className="mr-spin" aria-hidden="true" /> 示例整理中…
            </>
          ) : (
            '生成朋友圈文案'
          )}
        </button>
        <button type="button" className="mr-link-btn" onClick={() => dispatch({ type: 'open-overview' })}>
          <Settings2 size={14} aria-hidden="true" /> 高级设置（原朋友圈流程）
        </button>
      </div>

      <p className="mr-hint">
        本页仅为 UI 预览：生成结果来自本地预置示例，不调用模型、不上传文件，也不会读取链接正文；发布前请核对事实。
      </p>

      {quick.error ? (
        <p className="mr-inline-error" role="alert">
          {quick.error}
        </p>
      ) : null}

      {quick.generating ? (
        <div className="mr-processing" role="status" aria-live="polite">
          <Loader2 size={17} className="mr-spin" aria-hidden="true" />
          <div>
            <strong>正在整理示例文案…</strong>
            <p>稍候会显示本地预置的三个版本；不会发送任何请求，也不消耗模型额度。</p>
          </div>
        </div>
      ) : null}

      {quick.result ? (
        <div className="mr-result" aria-live="polite">
          <div className="mr-result__head">
            <div>
              <div className="mr-result__title">
                {quick.result.productName} · 朋友圈文案 · {quick.result.frameworkName}
              </div>
              <div className="mr-result__note">
                示例结果 · 由本地预置样例整理，未调用模型 · 发布前请核对事实
              </div>
            </div>
            <button
              type="button"
              className="mr-btn mr-btn--outline mr-btn--sm"
              onClick={() => dispatch({ type: 'quick-save-work' })}
            >
              <Save size={14} aria-hidden="true" /> 存为示例作品
            </button>
          </div>

          {quick.result.variants.map((variant, index) => (
            <div key={variant.id} className="mr-variant">
              <div className="mr-variant__head">
                <span>
                  版本 {index + 1} · {variant.angleTitle}
                </span>
                <button
                  type="button"
                  className="mr-text-btn"
                  onClick={() => dispatch({ type: 'preview-copy', label: '复制示例文案', target: `版本 ${index + 1}` })}
                >
                  <Copy size={13} aria-hidden="true" /> 复制
                </button>
              </div>
              <p className="mr-variant__text">{variant.text}</p>
              {variant.imageSuggestion ? <p className="mr-variant__image">配图建议：{variant.imageSuggestion}</p> : null}
            </div>
          ))}

          {quick.result.personaUsed || quick.result.materialCount > 0 || quick.result.productId ? (
            <div className="mr-result__meta">
              已结合（示例）：
              {[
                quick.result.productId ? `产品记忆「${quick.result.productName}」` : '',
                quick.result.personaUsed ? `人设「${quick.result.personaName}」` : '',
                quick.result.materialCount > 0 ? `${quick.result.materialCount} 条素材` : '',
              ]
                .filter(Boolean)
                .join(' + ')}
            </div>
          ) : null}

          <details className="mr-context">
            <summary>查看本次示例使用的创作资料</summary>
            <pre className="mr-context__text">{quick.result.contextText}</pre>
          </details>
        </div>
      ) : null}

      {quick.works.length > 0 ? (
        <section className="mr-works" aria-label="作品记录（示例）">
          <div className="mr-works__title">最近的作品记录（示例）（{quick.works.length}）</div>
          <ul className="mr-works__list">
            {quick.works.slice(0, 5).map((work) => (
              <li key={work.id} className="mr-work">
                <span className="mr-work__name">
                  {work.productName} · {work.input ? work.input.slice(0, 24) : '未写想法'}
                  <span className="mr-work__time">{work.createdAtLabel}</span>
                </span>
                <span className="mr-work__actions">
                  <button
                    type="button"
                    className="mr-text-btn"
                    onClick={() => dispatch({ type: 'preview-copy', label: '复制作品', target: work.productName })}
                  >
                    <Copy size={13} aria-hidden="true" /> 复制
                  </button>
                  <button
                    type="button"
                    className="mr-text-btn"
                    onClick={() => dispatch({ type: 'quick-delete-work', id: work.id })}
                  >
                    <Trash2 size={13} aria-hidden="true" /> 删除
                  </button>
                </span>
              </li>
            ))}
          </ul>
          <p className="mr-hint">作品记录为页面初始预置示例与本次本地操作结果，不会写入真实收藏。</p>
        </section>
      ) : (
        <p className="mr-hint">还没有示例作品记录，生成后可点「存为示例作品」。</p>
      )}
    </section>
  )
}
