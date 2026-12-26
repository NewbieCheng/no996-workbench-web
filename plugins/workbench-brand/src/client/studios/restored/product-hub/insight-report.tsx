/**
 * 结构化洞察报告：只展示官方会话返回并经契约校验的字段。
 * 不是从自由文本关键词切出来的“字段”；缺失的维度如实显示“本次未产出”。
 */
import {
  INSIGHT_COMMUNICATION_LABELS,
  INSIGHT_CORE_LABELS,
  INSIGHT_MISSING_TEXT,
} from './options.ts'
import type { InsightReport } from './types.ts'

type CoreKey = keyof typeof INSIGHT_CORE_LABELS
type CommunicationKey = keyof typeof INSIGHT_COMMUNICATION_LABELS

const CORE_KEYS = Object.keys(INSIGHT_CORE_LABELS) as CoreKey[]
const COMMUNICATION_KEYS = Object.keys(INSIGHT_COMMUNICATION_LABELS) as CommunicationKey[]

export function InsightReportView(props: { readonly report?: InsightReport }) {
  const { report } = props
  const core = report?.core
  const communication = report?.communication
  const audiences = report?.priorityAudiences ?? []
  const coreProduced = CORE_KEYS.some((key) => Boolean(core?.[key]?.trim()))
  const communicationProduced = COMMUNICATION_KEYS.some((key) => Boolean(communication?.[key]?.trim()))
  return (
    <section
      className="ph-insightReport"
      data-insight-report={report ? 'validated' : 'empty'}
      data-insight-report-readonly="true"
      aria-label="结构化洞察报告"
    >
      <div className="ph-insightHead">
        <h4 className="ph-subTitle">结构化洞察报告</h4>
        <span className="ph-insightNote">
          {report
            ? '只读：仅展示经契约校验的字段；缺失维度如实显示“本次未产出”。不能在此逐项编辑；如需更正，请编辑上方洞察正文并重新确认本阶段。'
            : '只读：本次未产出经校验的结构化字段；上方文档全文可逐字核对。如需更正，请编辑上方正文并重新确认本阶段。'}
        </span>
      </div>

      <details className="ph-insightBlock" data-insight-block="core" open={coreProduced}>
        <summary>核心洞察摘要</summary>
        <dl className="ph-insightGrid">
          {CORE_KEYS.map((key) => {
            const value = core?.[key]?.trim()
            return (
              <div
                className="ph-insightItem"
                key={key}
                data-insight-field={key}
                data-insight-produced={value ? 'true' : 'false'}
              >
                <dt className="ph-insightLabel">{INSIGHT_CORE_LABELS[key]}</dt>
                <dd className="ph-insightValue">
                  {value ?? <span className="ph-insightMissing">{INSIGHT_MISSING_TEXT}</span>}
                </dd>
              </div>
            )
          })}
        </dl>
      </details>

      <details className="ph-insightBlock" data-insight-block="audiences" open={audiences.length > 0}>
        <summary>优先人群及需求 / 痛点</summary>
        {audiences.length > 0 ? (
          <ol className="ph-insightAudiences">
            {audiences.map((item) => (
              <li key={item.name} className="ph-insightAudience" data-insight-audience="">
                <strong>{item.name}</strong>
                <span><span className="ph-insightLabel">需求：</span>{item.needs}</span>
                <span><span className="ph-insightLabel">痛点：</span>{item.pains}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="ph-insightMissing" data-insight-missing="audiences">{INSIGHT_MISSING_TEXT}</p>
        )}
      </details>

      <details
        className="ph-insightBlock"
        data-insight-block="communication"
        open={communicationProduced}
      >
        <summary>消费场景、价值与沟通卖点、阻力与沟通主线</summary>
        <dl className="ph-insightGrid">
          {COMMUNICATION_KEYS.map((key) => {
            const value = communication?.[key]?.trim()
            return (
              <div
                className="ph-insightItem"
                key={key}
                data-insight-field={key}
                data-insight-produced={value ? 'true' : 'false'}
              >
                <dt className="ph-insightLabel">{INSIGHT_COMMUNICATION_LABELS[key]}</dt>
                <dd className="ph-insightValue">
                  {value ?? <span className="ph-insightMissing">{INSIGHT_MISSING_TEXT}</span>}
                </dd>
              </div>
            )
          })}
        </dl>
      </details>
    </section>
  )
}
