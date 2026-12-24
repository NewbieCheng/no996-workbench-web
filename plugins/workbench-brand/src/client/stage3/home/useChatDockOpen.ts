import { useEffect, useState } from 'react'
import type { NativeChatDockLike } from './types.ts'

/** Mirror the official chat dock open state and release its subscription on change/unmount. */
export function useChatDockOpen(chatDock: NativeChatDockLike | null | undefined): boolean {
  const [chatDockOpen, setChatDockOpen] = useState(() => (chatDock?.getSnapshot().mode ?? 'closed') !== 'closed')
  useEffect(() => {
    if (!chatDock) { setChatDockOpen(false); return undefined }
    const sync = () => setChatDockOpen(chatDock.getSnapshot().mode !== 'closed')
    sync()
    return chatDock.subscribe?.(sync)
  }, [chatDock])
  return chatDockOpen
}
