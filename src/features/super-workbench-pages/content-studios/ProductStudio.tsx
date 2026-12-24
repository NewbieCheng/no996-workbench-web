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
import { Button, IconButton, Input, Pressable, TextArea } from '../../../../shared/workbench-ui/client/ui.tsx'
import {
  POSITION_SAMPLE,
  PRODUCT_HUB_SAMPLE,
  CONTENT_STUDIOS_MEMORY_REFS,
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
  citeBlock,
  useContentStudiosFeedback,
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
  const { feedback, announce } = useContentStudiosFeedback(props.notify)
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
        className="content-studios-btn content-studios-btn-ghost"
        confirmLabel="再点一次确认重置"
        icon={<RotateCcw size={15} strokeWidth={1.75} aria-hidden="true" />}
        onArm={() => announce('再次点击将恢复示例内容，本页手动修改会被清除。')}
        onConfirm={resetSample}
      >
        重置示例
      </ConfirmButton>
      <Button
        className="content-studios-btn content-studios-btn-primary"
        icon={<FilePenLine size={15} strokeWidth={1.75} aria-hidden="true" />}
        onClick={citeDraft}
      >
        引用到草稿
      </Button>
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
      <MemoryReferences items={CONTENT_STUDIOS_MEMORY_REFS['product-hub']} />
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
      <section className="content-studios-card content-studios-product-preview" aria-labelledby={previewId}>
        <div className="content-studios-card-head">
          <div>
            <span className="content-studios-kicker">实时预览</span>
            <h3 id={previewId}>产品摘要卡</h3>
          </div>
          <span className="content-studios-pill">已填写 {completeness.filled}/{completeness.total} 项</span>
        </div>

        <div className="content-studios-product-hero">
          <span className="content-studios-product-mark" aria-hidden="true">柑</span>
          <div className="content-studios-profile-copy">
            <span className="content-studios-kicker">{data.category.trim() || '品类待补充'}</span>
            <h4>{data.name.trim() || '未命名产品'}</h4>
            <p>{data.audience.trim() || '适用人群待补充'}</p>
          </div>
        </div>

        <div className="content-studios-spec-row">
          <div>
            <span>规格</span>
            <b>{data.spec.trim() || '待补充'}</b>
          </div>
          <div>
            <span>建议零售价</span>
            <b>{data.price.trim() || '待补充'}</b>
          </div>
        </div>

        <div className="content-studios-points-block">
          <span className="content-studios-kicker">核心卖点预览 · {filledPoints.length} 条</span>
          {filledPoints.length > 0 ? (
            <ol className="content-studios-points-list">
              {filledPoints.map((point, index) => (
                <li key={`${index}-${point}`}>
                  <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  <p>{point}</p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="content-studios-muted-line">还没有已填写的卖点，切换到「卖点与受众」补充。</p>
          )}
        </div>

        <p className="content-studios-caution">
          <ShieldCheck size={14} strokeWidth={1.75} aria-hidden="true" />
          <span><b>表达注意：</b>{data.caution.trim() || '待补充。'}</span>
        </p>
      </section>

      <section className="content-studios-card">
        <div className="content-studios-card-head">
          <div>
            <span className="content-studios-kicker">可编辑字段</span>
            <h3>分组编辑</h3>
          </div>
          <span className="content-studios-pill">本地草稿 · 未保存</span>
        </div>

        <div className="content-studios-tabs" role="tablist" aria-label="产品中心字段分组">
          {HUB_TABS.map((item) => (
            <Pressable
              key={item.id}
              role="tab"
              id={`${tabBase}-${item.id}`}
              className={tab === item.id ? 'is-active' : ''}
              aria-selected={tab === item.id}
              aria-controls={`${tabBase}-panel`}
              tabIndex={tab === item.id ? 0 : -1}
              onClick={() => switchTab(item.id)}
            >
              {item.label}
            </Pressable>
          ))}
        </div>

        <div
          className="content-studios-tabpanel"
          role="tabpanel"
          id={`${tabBase}-panel`}
          aria-labelledby={`${tabBase}-${tab}`}
          tabIndex={0}
        >
          <p className="content-studios-tab-hint">{activeTab.hint}</p>

          {tab === 'basics' ? (
            <div className="content-studios-form-grid">
              <Input
                containerClassName="content-studios-field"
                label="产品名"
                className="content-studios-input"
                value={data.name}
                onChange={(event) => patch({ name: event.target.value })}
                placeholder="产品全名"
              />
              <Input
                containerClassName="content-studios-field"
                label="品类"
                className="content-studios-input"
                value={data.category}
                onChange={(event) => patch({ category: event.target.value })}
                placeholder="例如：无糖冷泡茶（袋泡）"
              />
              <Input
                containerClassName="content-studios-field"
                label="规格"
                className="content-studios-input"
                value={data.spec}
                onChange={(event) => patch({ spec: event.target.value })}
                placeholder="净含量、包装方式与每盒数量"
              />
              <Input
                containerClassName="content-studios-field"
                label="建议零售价"
                className="content-studios-input"
                value={data.price}
                onChange={(event) => patch({ price: event.target.value })}
                placeholder="写清价格口径；正式定价以真实资料为准"
              />
              <TextArea
                containerClassName="content-studios-field content-studios-field-wide"
                label="配方与成分"
                className="content-studios-textarea"
                value={data.ingredients}
                onChange={(event) => patch({ ingredients: event.target.value })}
                rows={2}
                placeholder="主要原料、是否含糖与过敏原提示"
              />
              <TextArea
                containerClassName="content-studios-field content-studios-field-wide"
                label="工艺与冲泡"
                className="content-studios-textarea"
                value={data.craft}
                onChange={(event) => patch({ craft: event.target.value })}
                rows={2}
                placeholder="工艺特点、推荐水量、浸泡时间与温度"
              />
            </div>
          ) : null}

          {tab === 'selling' ? (
            <div className="content-studios-form-grid">
              <TextArea
                containerClassName="content-studios-field content-studios-field-wide"
                label="适用人群"
                className="content-studios-textarea"
                value={data.audience}
                onChange={(event) => patch({ audience: event.target.value })}
                rows={2}
                placeholder="谁在什么时刻最需要它"
              />

              <div className="content-studios-field content-studios-field-wide">
                <div className="content-studios-field-label">
                  <span>核心卖点 · {data.sellingPoints.length}/6 条</span>
                  <em>建议每条不超过 40 字，写具体利益</em>
                </div>
                <ol className="content-studios-point-editor">
                  {data.sellingPoints.map((point, index) => (
                    <li className="content-studios-point-row" key={index}>
                      <span className="content-studios-point-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                      <Input
                        className="content-studios-input"
                        type="text"
                        value={point}
                        aria-label={`核心卖点 ${index + 1}`}
                        placeholder="一个具体、可验证的卖点"
                        onChange={(event) => updatePoint(index, event.target.value)}
                      />
                      <IconButton
                        className="content-studios-icon-btn"
                        label={`移除卖点 ${index + 1}`}
                        icon={<Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />}
                        disabled={data.sellingPoints.length <= 1}
                        onClick={() => removePoint(index)}
                      />
                    </li>
                  ))}
                </ol>
                <div className="content-studios-point-tools">
                  <Button
                    className="content-studios-btn content-studios-btn-soft"
                    icon={<Plus size={15} strokeWidth={1.75} aria-hidden="true" />}
                    onClick={addPoint}
                  >
                    添加卖点
                  </Button>
                  <small>只改动本页列表；空行不会写入引用草稿。</small>
                </div>
              </div>

              <TextArea
                containerClassName="content-studios-field content-studios-field-wide"
                label="表达注意 / 禁用词"
                className="content-studios-textarea"
                value={data.caution}
                onChange={(event) => patch({ caution: event.target.value })}
                rows={3}
                placeholder="不能承诺的功效、需要核实的数据、必须标注的信息"
              />
            </div>
          ) : null}

          {tab === 'master' ? (
            <div className="content-studios-form-grid">
              <TextArea
                containerClassName="content-studios-field content-studios-field-wide"
                label="产品母文档"
                className="content-studios-textarea"
                value={data.masterDoc}
                onChange={(event) => patch({ masterDoc: event.target.value })}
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
  const { feedback, announce } = useContentStudiosFeedback(props.notify)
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
        className="content-studios-btn content-studios-btn-ghost"
        confirmLabel="再点一次确认重置"
        icon={<RotateCcw size={15} strokeWidth={1.75} aria-hidden="true" />}
        onArm={() => announce('再次点击将恢复示例内容，本页手动修改会被清除。')}
        onConfirm={resetSample}
      >
        重置示例
      </ConfirmButton>
      <Button
        className="content-studios-btn content-studios-btn-primary"
        icon={<FilePenLine size={15} strokeWidth={1.75} aria-hidden="true" />}
        onClick={citeDraft}
      >
        引用到草稿
      </Button>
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
      <MemoryReferences items={CONTENT_STUDIOS_MEMORY_REFS.position} />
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
      <section className="content-studios-card content-studios-position-preview" aria-labelledby={previewId}>
        <div className="content-studios-card-head">
          <div>
            <span className="content-studios-kicker">实时预览</span>
            <h3 id={previewId}>定位一页纸</h3>
          </div>
          <span className="content-studios-pill">本地工作稿 · 示例</span>
        </div>

        <blockquote className="content-studios-claim">
          <span>一句话定位</span>
          <p>{data.claim.trim() || '还没写主张：用一句话说清「为谁、在什么时刻、提供什么独特利益」。'}</p>
        </blockquote>

        <div className="content-studios-position-cells">
          <div>
            <span className="content-studios-kicker">核心人群</span>
            <p>{data.coreAudience.trim() || '待补充'}</p>
          </div>
          <div>
            <span className="content-studios-kicker">典型场景</span>
            <p>{data.scenes.trim() || '待补充'}</p>
          </div>
          <div>
            <span className="content-studios-kicker">差异点</span>
            <p>{data.differences.trim() || '待补充'}</p>
          </div>
        </div>

        <p className="content-studios-caution">
          <ShieldCheck size={14} strokeWidth={1.75} aria-hidden="true" />
          <span><b>表达边界：</b>{data.guardrail.trim() || '待补充。'}</span>
        </p>
      </section>

      <section className="content-studios-card">
        <div className="content-studios-card-head">
          <div>
            <span className="content-studios-kicker">可编辑字段</span>
            <h3>定位四问</h3>
          </div>
          <span className="content-studios-pill">本地草稿 · 未保存</span>
        </div>

        <div className="content-studios-tabs" role="tablist" aria-label="产品定位字段分组">
          {POSITION_TABS.map((item) => (
            <Pressable
              key={item.id}
              role="tab"
              id={`${tabBase}-${item.id}`}
              className={tab === item.id ? 'is-active' : ''}
              aria-selected={tab === item.id}
              aria-controls={`${tabBase}-panel`}
              tabIndex={tab === item.id ? 0 : -1}
              onClick={() => switchTab(item.id)}
            >
              {item.label}
            </Pressable>
          ))}
        </div>

        <div
          className="content-studios-tabpanel"
          role="tabpanel"
          id={`${tabBase}-panel`}
          aria-labelledby={`${tabBase}-${tab}`}
          tabIndex={0}
        >
          <p className="content-studios-tab-hint">{activeTab.hint}</p>

          {tab === 'audience' ? (
            <div className="content-studios-form-grid">
              <TextArea
                containerClassName="content-studios-field content-studios-field-wide"
                label="核心人群"
                className="content-studios-textarea"
                value={data.coreAudience}
                onChange={(event) => patch({ coreAudience: event.target.value })}
                rows={3}
                placeholder="不要只写年龄，写下他们的生活状态与处境"
              />
              <TextArea
                containerClassName="content-studios-field content-studios-field-wide"
                label="人群痛点"
                className="content-studios-textarea"
                value={data.painPoints}
                onChange={(event) => patch({ painPoints: event.target.value })}
                rows={3}
                placeholder="他们嘴上在抱怨什么，真正没被满足的是什么"
              />
            </div>
          ) : null}

          {tab === 'scene' ? (
            <div className="content-studios-form-grid">
              <TextArea
                containerClassName="content-studios-field content-studios-field-wide"
                label="典型场景"
                className="content-studios-textarea"
                value={data.scenes}
                onChange={(event) => patch({ scenes: event.target.value })}
                rows={3}
                hint="写具体的时间、地点与动作，至少两个场景，方便后续直接改写成脚本或笔记开头。"
                placeholder="例如：下午三点的工位、出差酒店、通勤地铁上"
              />
              <TextArea
                containerClassName="content-studios-field content-studios-field-wide"
                label="现有替代方案"
                className="content-studios-textarea"
                value={data.alternatives}
                onChange={(event) => patch({ alternatives: event.target.value })}
                rows={3}
                placeholder="消费者现在用什么解决？写得越具体，差异点越清楚"
              />
            </div>
          ) : null}

          {tab === 'difference' ? (
            <div className="content-studios-form-grid">
              <TextArea
                containerClassName="content-studios-field content-studios-field-wide"
                label="差异点"
                className="content-studios-textarea"
                value={data.differences}
                onChange={(event) => patch({ differences: event.target.value })}
                rows={4}
                hint="每条差异最好都带上参照对象：与谁比、不同在哪。"
                placeholder="与含糖茶饮比…；与热泡茶比…；与普通无糖茶比…"
              />
              <TextArea
                containerClassName="content-studios-field content-studios-field-wide"
                label="支撑证据"
                className="content-studios-textarea"
                value={data.proof}
                onChange={(event) => patch({ proof: event.target.value })}
                rows={4}
                hint="尚未执行的检测或测评只能写成计划，不能写成真实结论。"
                placeholder="已完成的证据 + 待执行的验证计划"
              />
            </div>
          ) : null}

          {tab === 'statement' ? (
            <div className="content-studios-form-grid">
              <TextArea
                containerClassName="content-studios-field content-studios-field-wide"
                label={<><span>一句话定位</span><em>{data.claim.length}/60</em></>}
                className="content-studios-textarea"
                value={data.claim}
                onChange={(event) => patch({ claim: event.target.value })}
                rows={3}
                maxLength={60}
                hint="建议 40 字以内，同时出现人群或场景与核心利益，避免堆砌形容词。"
                placeholder="给谁，在什么时刻，一杯什么样的东西，省掉什么麻烦"
              />
              <TextArea
                containerClassName="content-studios-field content-studios-field-wide"
                label="表达边界 / 合规提醒"
                className="content-studios-textarea"
                value={data.guardrail}
                onChange={(event) => patch({ guardrail: event.target.value })}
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
