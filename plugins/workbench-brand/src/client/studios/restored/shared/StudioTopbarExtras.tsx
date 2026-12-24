import { createContext, useContext, type ReactNode } from 'react'

/**
 * Lightweight context allowing `studio-main.tsx` to inject compact host tools
 * (e.g. `知识库资料` picker trigger) directly into the single-row `RestoredHeader`
 * action bar across all 17 studio pages instead of stacking an extra row above
 * the page title.
 */
const StudioTopbarExtrasContext = createContext<ReactNode>(null)

export function StudioTopbarExtrasProvider({
  extras,
  children,
}: {
  readonly extras: ReactNode
  readonly children: ReactNode
}) {
  return (
    <StudioTopbarExtrasContext.Provider value={extras}>
      {children}
    </StudioTopbarExtrasContext.Provider>
  )
}

export function useStudioTopbarExtras(): ReactNode {
  return useContext(StudioTopbarExtrasContext)
}
