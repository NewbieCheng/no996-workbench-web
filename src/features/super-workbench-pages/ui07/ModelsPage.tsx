import { useState } from 'react'
import {
  AudioLines,
  Check,
  ChevronRight,
  Image as ImageIcon,
  Info,
  MessagesSquare,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import {
  DEFAULT_MODEL_SELECTION,
  MODEL_CAPABILITIES,
  MODEL_SERVICES,
  type ModelCapability,
  type ModelSelection,
  type ModelService,
} from './data.ts'
import { modelsForCapability, resolveModelService, selectModelService } from './logic.ts'
import { Note, PageLead, PageRoot, Pair, Pill, StatusLine } from './Shared.tsx'

const CAPABILITY_ICONS: Readonly<Record<ModelCapability, LucideIcon>> = {
  text: MessagesSquare,
  image: ImageIcon,
  audio: AudioLines,
}

/**
 * UI-07 · 模型与服务。
 *
 * 文本、图片、音频能力分开展示与选择；所有服务均为示例卡片，选择只改本页状态，
 * 不读取真实 provider 配置、不保存设置、不调用模型或 SDK。
 */
export function ModelsPage({ appearance, notify }: SuperPageProps) {
  const [capability, setCapability] = useState<ModelCapability>('text')
  const [selection, setSelection] = useState<ModelSelection>(DEFAULT_MODEL_SELECTION)

  const meta = MODEL_CAPABILITIES.find((item) => item.id === capability) ?? MODEL_CAPABILITIES[0]!
  const services = modelsForCapability(MODEL_SERVICES, capability)
  const selected = resolveModelService(MODEL_SERVICES, selection, capability)
  const CapabilityIcon = CAPABILITY_ICONS[capability]

  function chooseService(service: ModelService): void {
    if (selection[service.capability] === service.id) {
      notify(`UI 预览：「${service.name}」已是当前示例选择，未保存配置，也未调用任何模型或服务。`)
      return
    }
    setSelection((previous) => selectModelService(previous, MODEL_SERVICES, service.capability, service.id))
    const category = MODEL_CAPABILITIES.find((item) => item.id === service.capability)
    notify(
      `UI 预览：已把「${category?.label ?? service.capability}」的示例选择切到「${service.name}」；`
      + '仅本页状态变化，未写入配置、未调用模型或 SDK。',
    )
  }

  return (
    <PageRoot page="models" appearance={appearance}>
      <PageLead
        eyebrow="模型能力 · 离线示例卡片"
        title="按任务选择服务"
        text="文本、图片与音频模型分别选择；图片模型独立于文本模型，未配置时明确显示原因，不静默切换或用聊天文本代替图片生成。"
      >
        <Pill tone="muted" icon={<ShieldCheck size={13} aria-hidden="true" />}>未连接模型服务</Pill>
      </PageLead>

      <div className="u07-layout">
        <div className="u07-main-stack">
          <div className="u07-tabs" role="tablist" aria-label="模型能力分类">
            {MODEL_CAPABILITIES.map((item) => {
              const Icon = CAPABILITY_ICONS[item.id]
              const active = item.id === capability
              const picked = resolveModelService(MODEL_SERVICES, selection, item.id)
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  id={`u07-model-tab-${item.id}`}
                  aria-selected={active}
                  aria-controls="u07-model-panel"
                  className="u07-tab"
                  data-ui07-capability={item.id}
                  onClick={() => setCapability(item.id)}
                >
                  <span className="u07-tab-icon" aria-hidden="true"><Icon size={17} /></span>
                  <span className="u07-tab-copy">
                    <b>{item.label}</b>
                    <small>{picked?.name ?? '暂无示例服务'}</small>
                  </span>
                </button>
              )
            })}
          </div>

          <section
            className="u07-pane"
            id="u07-model-panel"
            role="tabpanel"
            aria-labelledby={`u07-model-tab-${capability}`}
            aria-label={`${meta.label}示例服务列表`}
          >
            <div className="u07-pane-head">
              <div className="u07-pane-copy">
                <h3 className="u07-pane-title">{meta.label}<span className="u07-title-sep">·</span>示例服务</h3>
                <p className="u07-pane-desc">{meta.eyebrow}。{meta.description}</p>
              </div>
              <Pill tone="accent">示例数据</Pill>
            </div>

            <div className="u07-list" role="radiogroup" aria-label={`${meta.label}可用示例服务`}>
              {services.map((service) => {
                const active = selected?.id === service.id
                return (
                  <button
                    key={service.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`u07-row ${active ? 'is-selected' : ''}`}
                    data-ui07-service={service.id}
                    onClick={() => chooseService(service)}
                  >
                    <span className="u07-row-glyph" aria-hidden="true">
                      {active ? <Check size={17} /> : <CapabilityIcon size={17} />}
                    </span>
                    <span className="u07-row-copy">
                      <span className="u07-row-title-line">
                        <span className="u07-row-title">{service.name}</span>
                        <Pill tone={service.tone}>{service.stateLabel}</Pill>
                      </span>
                      <span className="u07-row-sub">{service.summary}</span>
                      <span className="u07-row-meta">
                        {service.provider} · {service.modelId} · {service.traits.join(' / ')}
                      </span>
                    </span>
                    <span className="u07-row-side">
                      {active
                        ? <Pill tone="accent" icon={<Check size={12} aria-hidden="true" />}>当前示例选择</Pill>
                        : <ChevronRight size={16} aria-hidden="true" />}
                    </span>
                  </button>
                )
              })}
            </div>

            <Note tone="info">
              选择只影响本页展示：不写配置、不调用 SDK、不请求模型。正式接入时由服务端校验当前空间与能力，当前能力不足须明确说明替代项。
            </Note>
          </section>
        </div>

        <aside className="u07-pane u07-inspector" aria-label="所选模型服务详情">
          {selected ? (
            <>
              <div className="u07-pane-head">
                <div className="u07-pane-copy">
                  <h3 className="u07-pane-title">服务详情</h3>
                  <p className="u07-pane-desc">展示当前分类下所选的示例卡片，不代表真实可用模型。</p>
                </div>
                <Pill tone="muted">仅示例</Pill>
              </div>

              <div className="u07-ins-block" data-ui07-model-detail={selected.id}>
                <Pair label="能力分类">{meta.label}</Pair>
                <Pair label="服务名称">{selected.name}</Pair>
                <Pair label="提供方">{selected.provider}</Pair>
                <Pair label="模型 / 工具">{selected.modelId}</Pair>
                <Pair label="适用与特点">{selected.traits.join(' · ')}</Pair>
                <Pair label="当前状态">{selected.stateLabel}</Pair>
              </div>

              <Note tone="accent">{selected.constraint}</Note>
              <Note tone="info">
                分类说明：{meta.description}
              </Note>
            </>
          ) : (
            <Note tone="warn">此分类暂无示例服务；未配置时不会自动切换到其他模型。</Note>
          )}

          <StatusLine state="unsaved-preview">
            当前选择只保留在本页内存，未保存配置、未调用 SDK、未发起模型请求。
          </StatusLine>

          <div className="u07-row-inline">
            <span className="u07-tag-note" aria-hidden="true"><Info size={13} /></span>
            <span className="u07-tag-note">示例选择：{selection.text} / {selection.image} / {selection.audio}</span>
          </div>
        </aside>
      </div>
    </PageRoot>
  )
}
