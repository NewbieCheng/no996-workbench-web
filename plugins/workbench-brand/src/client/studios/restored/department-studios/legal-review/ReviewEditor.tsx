import { useRef } from 'react'
import { Button, Input, TextArea } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { Form, Update } from './model.ts'

const SAMPLE_BUTTONS = [
  { id: 'tea', label: '花草茶推广' },
  { id: 'vitamin', label: '保健食品' },
  { id: 'course', label: '摄影课招生' },
]

type Props = {
  form: Form
  update: Update
  error: string
  notify: (text: string) => void
  onImportText: (text: string) => void
  onClear: () => void
  onApplySample: (index: number) => void
}

export function ReviewEditor({ form, update, error, notify, onImportText, onClear, onApplySample }: Props) {
  const file = useRef<HTMLInputElement>(null)
  const importTextRef = useRef(onImportText)
  importTextRef.current = onImportText

  async function importFile(f: File) {
    if (!/\.(txt|md)$/i.test(f.name) || f.size > 500000) {
      return notify('请选择小于 500 KB 的 UTF-8 文本文件')
    }
    try {
      const text = await f.text()
      if (text.includes('\uFFFD')) return notify('请将文件保存为 UTF-8 后再导入')
      importTextRef.current(text)
    } catch {
      notify('文件读取失败，请直接粘贴正文')
    }
  }

  return (
    <section className="box compose">
      <div className="row">
        <h2 className="box-title">待审文案</h2>
        <Button id="import" variant="ghost" size="sm" className="end" onClick={() => file.current?.click()}>
          导入 TXT / MD
        </Button>
        {/* 例外：隐藏原生文件选择器只负责取出本地 TXT/MD 文件，校验与覆盖确认仍走页面控制器。 */}
        <input
          ref={file}
          type="file"
          id="file"
          accept=".txt,.md"
          hidden
          onChange={(event) => {
            const picked = event.target.files?.[0]
            event.target.value = ''
            if (picked) void importFile(picked)
          }}
        />
      </div>
      <div className="editor">
        <Input
          id="title"
          aria-label="文案标题"
          placeholder="输入标题（选填）"
          value={form.title}
          onChange={(event) => update({ title: event.target.value })}
        />
        <TextArea
          id="body"
          aria-label="待审正文"
          placeholder="在这里粘贴你的文案、笔记正文、视频口播或直播话术……"
          value={form.body}
          onChange={(event) => update({ body: event.target.value })}
          textareaClassName="editor-textarea"
        />
        <div className="counter">
          正文 {form.body.length} 字
          <Button id="clear" variant="ghost" size="sm" className="end" onClick={onClear}>
            清空文案
          </Button>
        </div>
      </div>
      <div className="row samples">
        <small className="review-small">试用示例</small>
        {SAMPLE_BUTTONS.map((item, index) => (
          <Button
            key={item.id}
            id={item.id}
            variant="outline"
            size="sm"
            onClick={() => onApplySample(index)}
          >
            {item.label}
          </Button>
        ))}
      </div>
      <p id="err" className="error" role="alert">
        {error}
      </p>
    </section>
  )
}
