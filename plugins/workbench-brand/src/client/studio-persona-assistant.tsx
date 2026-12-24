import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { nativeRpc } from './stage3/api.ts'
import { getStudioRecipe } from './studios/studio-recipes.ts'
import type { StudioExecutionBridge } from './studios/studio-execution-bridge.ts'
import { Button } from '../../../../shared/workbench-ui/client/ui.tsx'

export function PersonaAssistantHost({ bridge }: { bridge: StudioExecutionBridge }) {
  const run = useSyncExternalStore(bridge.subscribe, bridge.getSnapshot, bridge.getSnapshot)
  const [opening, setOpening] = useState(false)
  const [error, setError] = useState('')
  const conversation = useRef<string | null>(null)
  const pending = useRef<AbortController | null>(null)
  useEffect(() => () => { pending.current?.abort() }, [bridge])

  async function open() {
    const controller = new AbortController()
    pending.current = controller
    setOpening(true)
    setError('')
    try {
      if (!run.sessionId && !conversation.current) {
        const { sessionId } = await nativeRpc<{ sessionId: string }>('session/create', {
          request: { agentPreset: getStudioRecipe('persona').presetId },
        }, controller.signal)
        if (controller.signal.aborted) return
        conversation.current = sessionId
      }
      const current = bridge.getSnapshot()
      const target = current.sessionId ?? conversation.current
      if (!target || (!current.sessionId && current.phase === 'running') || !bridge.openSession(target)) {
        throw Error('会话尚未就绪，请重试')
      }
    } catch {
      if (!controller.signal.aborted) setError('无法打开对话，请重试')
    } finally {
      setOpening(false)
    }
  }

  return <>
    <Button variant="outline" size="sm" className="persona-btn persona-btn--outline persona-btn--sm"
      data-persona-chat-toggle="" disabled={opening || (run.phase === 'running' && !run.sessionId)}
      onClick={open}>{opening ? '打开中…' : 'AI 对话'}</Button>
    {error && <span role="alert">{error}</span>}
  </>
}
