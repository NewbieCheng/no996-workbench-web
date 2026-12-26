/** Read-only replay of the document-derived context; never a composer or official session. */
import { Pressable } from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { DemoGallery } from '../../../../../../../shared/demo-lingzhi.ts'

export function VisualDemoContext(props: {
  readonly demo: DemoGallery
  readonly workId: string
  readonly onSelectWork: (workId: string) => void
}) {
  const { demo, workId, onSelectWork } = props
  const work = demo.works.find((item) => item.workId === workId) ?? demo.works[0]
  if (!work) return null
  return (
    <section className="vc-demoContext" data-vc-demo-context="" aria-label="文档示例上下文（只读回放）">
      <div className="vc-demoHead">
        <span className="vc-cardLabel">示例上下文 · 只读回放</span>
        <span className="vc-pill">文档导入</span>
      </div>
      <p className="vc-fine" data-vc-demo-notice="">{demo.notice}</p>
      <div className="vc-demoTabs" role="group" aria-label="切换示例成果上下文">
        {demo.works.map((item) => (
          <Pressable
            key={item.workId}
            type="button"
            className={`vc-linkBtn${item.workId === work.workId ? ' is-active' : ''}`}
            aria-pressed={item.workId === work.workId}
            data-vc-demo-work={item.workId}
            title={`${item.title}${item.completeness ? ` · ${item.completeness}` : ''}`}
            onClick={() => onSelectWork(item.workId)}
          >
            {item.title}
          </Pressable>
        ))}
      </div>
      <p className="vc-demoDisclosure">{work.context?.disclosure ?? '原会话未提供；以下仅为文档说明。'}</p>
      <div className="vc-demoMessages">
        {(work.context?.messages ?? []).map((message, index) => (
          <div key={`${work.workId}-${index}`} className="vc-demoMessage" data-vc-demo-message={message.role}>
            <span className="vc-demoRole">{message.role === 'user' ? '用户（派生）' : '助手说明（非系统结果）'}</span>
            <p>{message.text}</p>
            {message.assetIds && message.assetIds.length > 0 ? (
              <span className="vc-demoAssets">关联示例图：{message.assetIds.join('、')}（见右侧画廊）</span>
            ) : null}
          </div>
        ))}
      </div>
      <p className="vc-fine" data-vc-demo-session="not-provided">
        原会话：未提供。没有 sessionId，不能从“继续对话”回到这份示例；真实续聊请新建官方会话。
      </p>
      {work.limitations.length > 0 ? (
        <ul className="vc-demoLimits">{work.limitations.map((item) => <li key={item}>{item}</li>)}</ul>
      ) : null}
    </section>
  )
}
