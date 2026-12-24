/**
 * Lets a delivery click switch the mounted page to its history tab. The
 * history component owns focusing the concrete persisted entry, so no page
 * receives fake result data or a second chat state.
 */
import { useEffect, useRef } from 'react'
import {
  STUDIO_DELIVERY_FOCUS_EVENT,
  type StudioDeliveryFocusDetail,
} from '../../../../../../../../shared/studio-delivery.ts'

export function useStudioDeliveryHistoryFocus(pageId: string, showHistory: () => void): void {
  const showRef = useRef(showHistory)
  showRef.current = showHistory
  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const onFocus = (event: Event): void => {
      const detail = (event as CustomEvent<Partial<StudioDeliveryFocusDetail>>).detail
      if (!detail || detail.pageId !== pageId) return
      showRef.current()
    }
    window.addEventListener(STUDIO_DELIVERY_FOCUS_EVENT, onFocus)
    return () => window.removeEventListener(STUDIO_DELIVERY_FOCUS_EVENT, onFocus)
  }, [pageId])
}
