/**
 * 脚本页提示状态：页面内提示条与宿主 notify 同步。
 */
import { useState } from 'react'
import type { StudioPageProps } from '../../../types.ts'
import { notify } from '../../shared/restored.tsx'
import type { NoticeTone } from '../types.ts'

export function useScriptNotice(actions: StudioPageProps['actions']) {
  const [notice, setNotice] = useState<{ tone: NoticeTone; text: string } | null>(null)
  function announce(text: string, tone: NoticeTone = 'info') {
    setNotice({ tone, text })
    notify(actions, text, tone)
  }
  return { notice, announce, clearNotice: () => setNotice(null) }
}
