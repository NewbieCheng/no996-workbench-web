import { useEffect, useLayoutEffect } from 'react'

/** Layout effect on the client; plain effect during SSR to avoid server warnings. */
export const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect
