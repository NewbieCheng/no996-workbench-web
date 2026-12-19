import { useId, useState } from 'react'
import {
  Crosshair,
  FilePenLine,
  Package,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import {
  POSITION_SAMPLE,
  PRODUCT_HUB_SAMPLE,
  UI05_MEMORY_REFS,
  buildPositionDraft,
  buildProductHubDraft,
  countChars,
  positionChecks,
  productCompleteness,
  type CheckItem,
  type PositionData,
  type ProductHubData,
} from './content-data.ts'
import {
  AsideCard,
  Checklist,
  ConfirmButton,
  DraftReferenceCard,
  MemoryReferences,
  PageShell,
  TextAreaField,
  TextField,
  citeBlock,
  useUi05Feedback,
} from './shared.tsx'

/* ------------------------------------------------------------------ */
/* 产品中心                                                            */
/* ------------------------------------------------------------------ */

type HubTab = 'basics' | 'selling' | 'master'

const HUB_TABS: ReadonlyArray<{ id: HubTab; label: string; hint: string }> = [
  { id: 'basics', label: '基础资料', hint: '名称、规格、价格口径、配方与冲泡方式，所有内容都可直接修改。' },
  { id: 'selling', label: '卖点与受众', hint: '把「对谁有用」和「为什么值得」写成可以进脚本与详情页的短句。' },
  { id: 'master', label: '母文档', hint: '供团队引用的产品一页纸。建议按「是什么 / 为什么 / 怎么用 / 怎么讲 / 不能说什么」组织。' },
]

function hubChecks(data: ProductHubData): CheckItem[] {
  const filledPoints = data.sellingPoints.filter((point) => point.trim().length > 0).length
  return [
    {
      id: 'basics',
      label: '产品名、品类与规格已填写',
      ok: data.name.trim().length > 0 && data.category.trim().length > 0 && data.spec.trim().length > 0,
      detail: data.name.trim() || '产品名待补充',
    },
    {
      id: 'price',
      label: '建议零售价口径已写明',
      ok: data.price.trim().length > 0,
      detail: data.price.trim() || '待补充',
    },
    {
      id: 'points',
      label: '至少 2 条核心卖点',
      ok: filledPoints >= 2,
      detail: `当前 ${filledPoints} 条`,
    },
    {
      id: 'master',
      label: '母文档不少于 120 字',
      ok: countChars(data.masterDoc) >= 120,
      detail: `${countChars(data.masterDoc)} 字`,
    },
    {
      id: 'caution',
      label: '写明表达注意与禁用词',
      ok: data.caution.trim().length >= 8,
      detail: data.caution.trim() ? '已填写表达注意' : '待补充',
    },
  ]
}

export function ProductHubStudio(props: SuperPageProps) {
  const [data, setData] = useState<ProductHubData>(PRODUCT_HUB_SAMPLE)
  const [tab, setTab] = useState<HubTab>('basics')
  const { feedback, announce } = useUi05Feedback(props.notify)
  const tabBase = useId()
  const previewId = useId()
  const filledPoints = data.sellingPoints.filter((point) => point.trim().length > 0)
  const completeness = productCompleteness(data)
  const activeTab = HUB_TABS.find((item) => item.id === tab) ?? HUB_TABS[0]

  function patch(next: Partial<ProductHubData>) {
    setData((previous) => ({ ...previous, ...next }))
  }

  function switchTab(next: HubTab) {
    const target = HUB_TABS.find((item) => item.id === next)
    setTab(next)
    announce(`已切换到「${target?.label ?? '资料'}」字段，其他分组里已填写的内容会保留。`)
  }

  function updatePoint(index: number, value: string) {
    setData((previous) => ({
      ...previous,
      sellingPoints: previous.sellingPoints.map((point, current) => (current === index ? value : point)),
    }))
  }

  function addPoint() {
    if (data.sellingPoints.length >= 6) {
      announce('本页样例最多保留 6 条卖点，请先合并或移除不用的条目。')
      return
    }
    setData((previous) => ({ ...previous, sellingPoints: [...previous.sellingPoints, ''] }))
    announce('已添加一条空白卖点，请填写后再引用到草稿。')
  }

  function removePoint(index: number) {
    if (data.sellingPoints.length <= 1) return
    setData((previous) => ({
      ...previous,
      sellingPoints: previous.sellingPoints.filter((_, current) => current !== index),
    }))
    announce('已移除一条卖点（只影响本页内存）。')
  }

  function resetSample() {
    setData(PRODUCT_HUB_SAMPLE)
    setTab('basics')
    announce('已恢复产品中心示例资料，本页手动修改被清除。')
  }

  function citeDraft() {
    citeBlock(props, announce, buildProductHubDraft(data), '产品资料卡')
  }

  const actions = (
    <>
      <ConfirmButton
        className="ui05-btn ui05-btn-ghost"
        confirmLabel="再点一次确认重置"
        onArm={() => announce('再次点击将恢复示例内容，本页手动修改会被清除。')}
        onConfirm={resetSample}
      >
        <RotateCcw size={15} strokeWidth={1.75} aria-hidden="true" /> 重置示例
      </ConfirmButton>
      <button type="button" className="ui05-btn ui05-btn-primary" onClick={citeDraft}>
        <FilePenLine size={15} strokeWidth={1.75} aria-hidden="true" /> 引用到草稿
      </button>
    </>
  )

  const aside = (
    <>
      <AsideCard
        title="资料检查"
        badge="实时"
        hint="随字段实时更新，只提示本页资料是否齐全，不代表真实业务审核或合规通过。"
      >
        <Checklist items={hubChecks(data)} />
      </AsideCard>
      <DraftReferenceCard
        draft={props.draft}
        setDraft={props.setDraft}
        assistant={props.assistant}
        announce={announce}
      />
      <MemoryReferences items={UI05_MEMORY_REFS['product-hub']} />
    </>
  )

  return (
    <PageShell
      pageId="product-hub"
      variant="hub"
      eyebrow="内容创作 · 产品资料"
      icon={Package}
      title="先把产品讲清楚，再交给每个渠道"
      description="基础资料、卖点与母文档分组维护；切换字段不会丢内容，摘要卡实时预览。所有内容均为离线样例，不代表正式定价或检测结论。"
      actions={actions}
      feedback={feedback}
      aside={aside}
      asideLabel="产品资料条件栏与记忆引用"
    >
      <section className="ui05-card ui05-product-preview" aria-labelledby={previewId}>
        <div className="ui05-card-head">
          <div>
            <span className="ui05-kicker">实时预览</span>
            <h3 id={previewId}>产品摘要卡</h3>
          </div>
          <span className="ui05-pill">已填写 {completeness.filled}/{completeness.total} 项</span>
        </div>

        <div className="ui05-product-hero">
          <span className="ui05-product-mark" aria-hidden="true">柑</span>
          <div className="ui05-profile-copy">
            <span className="ui05-kicker">{data.category.trim() || '品类待补充'}</span>
            <h4>{data.name.trim() || '未命名产品'}</h4>
            <p>{data.audience.trim() || '适用人群待补充'}</p>
          </div>
        </div>

        <div className="ui05-spec-row">
          <div>
            <span>规格</span>
            <b>{data.spec.trim() || '待补充'}</b>
          </div>
          <div>
            <span>建议零售价</span>
            <b>{data.price.trim() || '待补充'}</b>
          </div>
        </div>

        <div className="ui05-points-block">
          <span className="ui05-kicker">核心卖点预览 · {filledPoints.length} 条</span>
          {filledPoints.length > 0 ? (
            <ol className="ui05-points-list">
              {filledPoints.map((point, index) => (
                <li key={`${index}-${point}`}>
                  <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  <p>{point}</p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="ui05-muted-line">还没有已填写的卖点，切换到「卖点与受众」补充。</p>
          )}
        </div>

        <p className="ui05-caution">
          <ShieldCheck size={14} strokeWidth={1.75} aria-hidden="true" />
          <span><b>表达注意：</b>{data.caution.trim() || '待补充。'}</span>
        </p>
      </section>

      <section className="ui05-card">
        <div className="ui05-card-head">
          <div>
            <span className="ui05-kicker">可编辑字段</span>
            <h3>分组编辑</h3>
          </div>
          <span className="ui05-pill">本地草稿 · 未保存</span>
        </div>

        <div className="ui05-tabs" role="tablist" aria-label="产品中心字段分组">
          {HUB_TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`${tabBase}-${item.id}`}
              className={tab === item.id ? 'is-active' : ''}
              aria-selected={tab === item.id}
              aria-controls={`${tabBase}-panel`}
              tabIndex={tab === item.id ? 0 : -1}
              onClick={() => switchTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div
          className="ui05-tabpanel"
          role="tabpanel"
          id={`${tabBase}-panel`}
          aria-labelledby={`${tabBase}-${tab}`}
          tabIndex={0}
        >
          <p className="ui05-tab-hint">{activeTab.hint}</p>

          {tab === 'basics' ? (
            <div className="ui05-form-grid">
              <TextField
                label="产品名"
                value={data.name}
                onChange={(next) => patch({ name: next })}
                placeholder="产品全名"
              />
              <TextField
                label="品类"
                value={data.category}
                onChange={(next) => patch({ category: next })}
                placeholder="例如：无糖冷泡茶（袋泡）"
              />
              <TextField
                label="规格"
                value={data.spec}
                onChange={(next) => patch({ spec: next })}
                placeholder="净含量、包装方式与每盒数量"
              />
              <TextField
                label="建议零售价"
                value={data.price}
                onChange={(next) => patch({ price: next })}
                placeholder="写清价格口径；正式定价以真实资料为准"
              />
              <TextAreaField
                label="配方与成分"
                value={data.ingredients}
                onChange={(next) => patch({ ingredients: next })}
                rows={2}
                placeholder="主要原料、是否含糖与过敏原提示"
              />
              <TextAreaField
                label="工艺与冲泡"
                value={data.craft}
                onChange={(next) => patch({ craft: next })}
                rows={2}
                placeholder="工艺特点、推荐水量、浸泡时间与温度"
              />
            </div>
          ) : null}

          {tab === 'selling' ? (
            <div className="ui05-form-grid">
              <TextAreaField
                label="适用人群"
                value={data.audience}
                onChange={(next) => patch({ audience: next })}
                rows={2}
                placeholder="谁在什么时刻最需要它"
              />

              <div className="ui05-field ui05-field-wide">
                <div className="ui05-field-label">
                  <span>核心卖点 · {data.sellingPoints.length}/6 条</span>
                  <em>建议每条不超过 40 字，写具体利益</em>
                </div>
                <ol className="ui05-point-editor">
                  {data.sellingPoints.map((point, index) => (
                    <li className="ui05-point-row" key={index}>
                      <span className="ui05-point-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                      <input
                        className="ui05-input"
                        type="text"
                        value={point}
                        aria-label={`核心卖点 ${index + 1}`}
                        placeholder="一个具体、可验证的卖点"
                        onChange={(event) => updatePoint(index, event.target.value)}
                      />
                      <button
                        type="button"
                        className="ui05-icon-btn"
                        aria-label={`移除卖点 ${index + 1}`}
                        disabled={data.sellingPoints.length <= 1}
                        onClick={() => removePoint(index)}
                      >
                        <Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ol>
                <div className="ui05-point-tools">
                  <button type="button" className="ui05-btn ui05-btn-soft" onClick={addPoint}>
                    <Plus size={15} strokeWidth={1.75} aria-hidden="true" /> 添加卖点
                  </button>
                  <small>只改动本页列表；空行不会写入引用草稿。</small>
                </div>
              </div>

              <TextAreaField
                label="表达注意 / 禁用词"
                value={data.caution}
                onChange={(next) => patch({ caution: next })}
                rows={3}
                placeholder="不能承诺的功效、需要核实的数据、必须标注的信息"
              />
            </div>
          ) : null}

          {tab === 'master' ? (
            <div className="ui05-form-grid">
              <TextAreaField
                label="产品母文档"
                value={data.masterDoc}
                onChange={(next) => patch({ masterDoc: next })}
                rows={13}
                hint="母文档是团队引用产品信息的唯一入口示例；这里只保存本页内存，不写入知识库。"
                placeholder="按「是什么 / 为什么 / 怎么用 / 怎么讲 / 不能说什么」组织产品一页纸"
              />
            </div>
          ) : null}
        </div>
      </section>
    </PageShell>
  )
}

/* ------------------------------------------------------------------ */
/* 产品定位                                                            */
/* ------------------------------------------------------------------ */

type PositionTab = 'audience' | 'scene' | 'difference' | 'statement'

const POSITION_TABS: ReadonlyArray<{ id: PositionTab; label: string; hint: string }> = [
  { id: 'audience', label: '人群与痛点', hint: '先写清楚「谁最需要它」，以及他们现在正在忍受什么。' },
  { id: 'scene', label: '场景与替代', hint: '在什么具体时刻会想到它？现在他们用什么办法解决？' },
  { id: 'difference', label: '差异与支撑', hint: '与替代方案相比不同在哪，凭什么让人相信。证据未执行时只能写计划。' },
  { id: 'statement', label: '定位主张', hint: '压成一句话，同时写清对外表达的边界，避免功效化承诺。' },
]

export function PositionStudio(props: SuperPageProps) {
  const [data, setData] = useState<PositionData>(POSITION_SAMPLE)
  const [tab, setTab] = useState<PositionTab>('audience')
  const { feedback, announce } = useUi05Feedback(props.notify)
  const tabBase = useId()
  const previewId = useId()
  const activeTab = POSITION_TABS.find((item) => item.id === tab) ?? POSITION_TABS[0]
  const checks = positionChecks(data)

  function patch(next: Partial<PositionData>) {
    setData((previous) => ({ ...previous, ...next }))
  }

  function switchTab(next: PositionTab) {
    const target = POSITION_TABS.find((item) => item.id === next)
    setTab(next)
    announce(`已切换到「${target?.label ?? '定位'}」字段，其他分组里已填写的内容会保留。`)
  }

  function resetSample() {
    setData(POSITION_SAMPLE)
    setTab('audience')
    announce('已恢复产品定位示例内容，本页手动修改被清除。')
  }

  function citeDraft() {
    citeBlock(props, announce, buildPositionDraft(data), '产品定位一页纸')
  }

  const actions = (
    <>
      <ConfirmButton
        className="ui05-btn ui05-btn-ghost"
        confirmLabel="再点一次确认重置"
        onArm={() => announce('再次点击将恢复示例内容，本页手动修改会被清除。')}
        onConfirm={resetSample}
      >
        <RotateCcw size={15} strokeWidth={1.75} aria-hidden="true" /> 重置示例
      </ConfirmButton>
      <button type="button" className="ui05-btn ui05-btn-primary" onClick={citeDraft}>
        <FilePenLine size={15} strokeWidth={1.75} aria-hidden="true" /> 引用到草稿
      </button>
    </>
  )

  const aside = (
    <>
      <AsideCard
        title="定位检查"
        badge="实时"
        hint="随字段实时更新，用于提醒定位是否写完整，不代表真实市场验证或合规审核。"
      >
        <Checklist items={checks} />
      </AsideCard>
      <DraftReferenceCard
        draft={props.draft}
        setDraft={props.setDraft}
        assistant={props.assistant}
        announce={announce}
      />
      <MemoryReferences items={UI05_MEMORY_REFS.position} />
    </>
  )

  return (
    <PageShell
      pageId="position"
      variant="position"
      eyebrow="内容创作 · 产品定位"
      icon={Crosshair}
      title="一句话说清：为谁，在什么时候，解决什么"
      description="从人群、场景、差异到一句话主张，四个字段分组可以来回切换而不丢内容。页面里的证据均为计划示例，不代表已经验证。"
      actions={actions}
      feedback={feedback}
      aside={aside}
      asideLabel="产品定位条件栏与记忆引用"
    >
      <section className="ui05-card ui05-position-preview" aria-labelledby={previewId}>
        <div className="ui05-card-head">
          <div>
            <span className="ui05-kicker">实时预览</span>
            <h3 id={previewId}>定位一页纸</h3>
          </div>
          <span className="ui05-pill">本地工作稿 · 示例</span>
        </div>

        <blockquote className="ui05-claim">
          <span>一句话定位</span>
          <p>{data.claim.trim() || '还没写主张：用一句话说清「为谁、在什么时刻、提供什么独特利益」。'}</p>
        </blockquote>

        <div className="ui05-position-cells">
          <div>
            <span className="ui05-kicker">核心人群</span>
            <p>{data.coreAudience.trim() || '待补充'}</p>
          </div>
          <div>
            <span className="ui05-kicker">典型场景</span>
            <p>{data.scenes.trim() || '待补充'}</p>
          </div>
          <div>
            <span className="ui05-kicker">差异点</span>
            <p>{data.differences.trim() || '待补充'}</p>
          </div>
        </div>

        <p className="ui05-caution">
          <ShieldCheck size={14} strokeWidth={1.75} aria-hidden="true" />
          <span><b>表达边界：</b>{data.guardrail.trim() || '待补充。'}</span>
        </p>
      </section>

      <section className="ui05-card">
        <div className="ui05-card-head">
          <div>
            <span className="ui05-kicker">可编辑字段</span>
            <h3>定位四问</h3>
          </div>
          <span className="ui05-pill">本地草稿 · 未保存</span>
        </div>

        <div className="ui05-tabs" role="tablist" aria-label="产品定位字段分组">
          {POSITION_TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`${tabBase}-${item.id}`}
              className={tab === item.id ? 'is-active' : ''}
              aria-selected={tab === item.id}
              aria-controls={`${tabBase}-panel`}
              tabIndex={tab === item.id ? 0 : -1}
              onClick={() => switchTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div
          className="ui05-tabpanel"
          role="tabpanel"
          id={`${tabBase}-panel`}
          aria-labelledby={`${tabBase}-${tab}`}
          tabIndex={0}
        >
          <p className="ui05-tab-hint">{activeTab.hint}</p>

          {tab === 'audience' ? (
            <div className="ui05-form-grid">
              <TextAreaField
                label="核心人群"
                value={data.coreAudience}
                onChange={(next) => patch({ coreAudience: next })}
                rows={3}
                placeholder="不要只写年龄，写下他们的生活状态与处境"
              />
              <TextAreaField
                label="人群痛点"
                value={data.painPoints}
                onChange={(next) => patch({ painPoints: next })}
                rows={3}
                placeholder="他们嘴上在抱怨什么，真正没被满足的是什么"
              />
            </div>
          ) : null}

          {tab === 'scene' ? (
            <div className="ui05-form-grid">
              <TextAreaField
                label="典型场景"
                value={data.scenes}
                onChange={(next) => patch({ scenes: next })}
                rows={3}
                hint="写具体的时间、地点与动作，至少两个场景，方便后续直接改写成脚本或笔记开头。"
                placeholder="例如：下午三点的工位、出差酒店、通勤地铁上"
              />
              <TextAreaField
                label="现有替代方案"
                value={data.alternatives}
                onChange={(next) => patch({ alternatives: next })}
                rows={3}
                placeholder="消费者现在用什么解决？写得越具体，差异点越清楚"
              />
            </div>
          ) : null}

          {tab === 'difference' ? (
            <div className="ui05-form-grid">
              <TextAreaField
                label="差异点"
                value={data.differences}
                onChange={(next) => patch({ differences: next })}
                rows={4}
                hint="每条差异最好都带上参照对象：与谁比、不同在哪。"
                placeholder="与含糖茶饮比…；与热泡茶比…；与普通无糖茶比…"
              />
              <TextAreaField
                label="支撑证据"
                value={data.proof}
                onChange={(next) => patch({ proof: next })}
                rows={4}
                hint="尚未执行的检测或测评只能写成计划，不能写成真实结论。"
                placeholder="已完成的证据 + 待执行的验证计划"
              />
            </div>
          ) : null}

          {tab === 'statement' ? (
            <div className="ui05-form-grid">
              <TextAreaField
                label="一句话定位"
                value={data.claim}
                onChange={(next) => patch({ claim: next })}
                rows={3}
                maxLength={60}
                hint="建议 40 字以内，同时出现人群或场景与核心利益，避免堆砌形容词。"
                placeholder="给谁，在什么时刻，一杯什么样的东西，省掉什么麻烦"
              />
              <TextAreaField
                label="表达边界 / 合规提醒"
                value={data.guardrail}
                onChange={(next) => patch({ guardrail: next })}
                rows={3}
                placeholder="对外不使用的功效词，以及需要真实证据支撑的说法"
              />
            </div>
          ) : null}
        </div>
      </section>
    </PageShell>
  )
}
