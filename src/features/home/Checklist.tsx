import { useState } from 'react'
import { Button } from '@no996/ui/button'
import { Input } from '@no996/ui/input'
import { Textarea } from '@no996/ui/textarea'
import { Pencil } from 'lucide-react'

export type Checklist = { id: string; name: string; steps: string[]; done: string[]; enabled: boolean }
const key = 'team-demo:checklists'

export function useChecklists() {
  const [panels, setPanels] = useState<Checklist[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? '[]')
      if (
        Array.isArray(saved) &&
        saved.every((p) => typeof p?.name === 'string' && Array.isArray(p.steps) && Array.isArray(p.done))
      )
        return saved
    } catch {
      /* Local storage is optional for this demo. */
    }
    return []
  })
  const [error, setError] = useState('')
  function update(item: Checklist) {
    const next = panels.some((p) => p.id === item.id)
      ? panels.map((p) => (p.id === item.id ? item : p))
      : [item, ...panels]
    setPanels(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setError('')
    } catch {
      setError('浏览器存储不可用，本次改动仅在当前页面有效。')
    }
  }
  return { panels, update, error }
}

export function PanelEditor({
  item,
  names,
  onSave,
}: {
  item?: Checklist
  names: string[]
  onSave: (item: Checklist) => void
}) {
  const [name, setName] = useState(item?.name ?? '')
  const [text, setText] = useState(item?.steps.join('\n') ?? '核对产品卖点\n检查宣传用语\n确认海报和文案')
  const steps = [
    ...new Set(
      text
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ]
  const duplicate = names.includes(name.trim())
  return (
    <>
      <label>
        面板名称
        <Input
          placeholder="例如：上新检查表"
          maxLength={18}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      {duplicate && <p role="alert">请换一个未被使用的名称。</p>}
      <label>
        检查事项，每行一项
        <Textarea value={text} rows={4} maxLength={800} onChange={(e) => setText(e.target.value)} />
      </label>
      <strong>启用预览 · {steps.length} 项</strong>
      <ul className="th-preview">
        {steps.map((step) => (
          <li key={step}>
            {item?.done.includes(step) ? '☑' : '☐'}　{step}
          </li>
        ))}
      </ul>
      <p>仅在本机保存；同名事项合并，修改事项后需重新勾选。</p>
      <Button
        variant="generate"
        disabled={!name.trim() || duplicate || !steps.length}
        onClick={() =>
          onSave({
            id: item?.id ?? crypto.randomUUID(),
            name: name.trim(),
            steps,
            done: steps.filter((s) => item?.done.includes(s)),
            enabled: true,
          })
        }
      >
        确认启用
      </Button>
    </>
  )
}

export function ChecklistView({
  item,
  onChange,
  edit,
}: {
  item: Checklist
  onChange: (item: Checklist) => void
  edit: () => void
}) {
  return (
    <>
      <p>
        已完成 {item.done.length} / {item.steps.length} · 本机演示
      </p>
      {item.steps.map((step) => (
        <label key={step} className="th-choice">
          <input
            type="checkbox"
            checked={item.done.includes(step)}
            onChange={(e) =>
              onChange({
                ...item,
                done: e.target.checked ? [...item.done, step] : item.done.filter((s) => s !== step),
              })
            }
          />
          <span>{step}</span>
        </label>
      ))}
      <div className="th-actions">
        <Button variant="ghost" onClick={() => onChange({ ...item, enabled: false })}>
          停用面板
        </Button>
        <Button onClick={edit}>
          <Pencil />
          修改面板
        </Button>
      </div>
    </>
  )
}
