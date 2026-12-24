/**
 * Subscribe to a NavController snapshot for the component lifetime.
 */
import { useEffect, useState } from 'react'
import type { NavController, NavSnapshot } from '../nav-controller.ts'

export function useNavSnapshot(nav: NavController): NavSnapshot {
  const [snapshot, setSnapshot] = useState<NavSnapshot>(() => nav.getSnapshot())
  useEffect(() => {
    setSnapshot(nav.getSnapshot())
    return nav.subscribe(() => setSnapshot(nav.getSnapshot()))
  }, [nav])
  return snapshot
}
