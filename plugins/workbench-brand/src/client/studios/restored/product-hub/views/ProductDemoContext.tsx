/** 产品中心文档示例上下文：只读回放，不是官方会话，也没有输入框或发送器。 */
import { useState } from 'react'
import { Pressable } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { DemoGalleryContext } from '../../../../../../../../shared/demo-lingzhi.ts'

export function ProductDemoContext({ contexts }: {
  readonly contexts?: readonly DemoGalleryContext[]
}) {
  const [selectedId, setSelectedId] = useState('')
  if (!contexts || contexts.length === 0) return null
  const current = contexts.find((item) => item.conversationId === selectedId) ?? contexts[0]!
  return (
    <section className="ph-demoContext" data-product-demo-context="" aria-label="产品文档示例上下文（只读回放）">
      <div className="ph-demoHead">
        <p className="ph-demoTitle">示例上下文 · 只读回放</p>
        <span className="ph-demoPill">文档导入</span>
      </div>
      <p className="ph-hint">
        根据用户提供的 Word 文档整理的演示上下文，不是原始会话逐字记录，也不是官方 DSH 会话；没有 sessionId，不能从这里“继续对话”。
      </p>
      <div className="ph-demoTabs" role="group" aria-label="切换产品文档示例上下文">
        {contexts.map((item) => (
          <Pressable
            key={item.conversationId}
            type="button"
            className={`ph-demoTab${item.conversationId === current.conversationId ? ' is-active' : ''}`}
            aria-pressed={item.conversationId === current.conversationId}
            data-product-demo-work={item.conversationId}
            onClick={() => setSelectedId(item.conversationId)}
          >
            {item.title.replace(/^简易上下文\s*·\s*/, '')}
          </Pressable>
        ))}
      </div>
      <div className="ph-demoMessages" data-product-demo-messages={current.messages.length}>
        {current.messages.map((message, index) => (
          <div key={`${current.conversationId}-${index}`} className="ph-demoMessage" data-product-demo-message={message.role}>
            <span className="ph-demoRole">{message.role === 'user' ? '用户（派生）' : '助手说明（非系统结果）'}</span>
            <p>{message.text}</p>
          </div>
        ))}
      </div>
      <p className="ph-hint" data-product-demo-session="not-provided">
        原会话未提供。完整 Markdown／确认回执未随本示例提供；这里的文字是文档说明摘要，真实续聊请新建官方会话。
      </p>
    </section>
  )
}
