/** Keep the example-work focus valid when a draft/history version is restored. */
import { useEffect, type Dispatch, type SetStateAction } from 'react'

export function useDemoFocusSync(
  demoKey: string,
  workIds: readonly string[],
  setFocus: Dispatch<SetStateAction<string>>,
  resetImageSelection: () => void,
): void {
  useEffect(() => {
    if (!demoKey) {
      setFocus('')
      return
    }
    setFocus((current) => (workIds.includes(current) ? current : workIds[0] ?? ''))
    resetImageSelection()
    // demoKey changes exactly when the draft/history demo identity changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoKey])
}
