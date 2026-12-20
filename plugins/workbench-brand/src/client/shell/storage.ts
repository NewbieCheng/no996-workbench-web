/** Safe access to browser local storage; access can throw under privacy modes. */
import type { StorageLike } from '../sidebar/nav.ts'

export function browserStorage(): StorageLike | null {
  try {
    if (typeof localStorage === 'undefined') return null
    return localStorage
  } catch {
    return null
  }
}
