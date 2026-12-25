/**
 * Per-user active firm key in localStorage. The stored ID is never trusted for
 * authorization — it only chooses among memberships returned by the server.
 */
export function activeFirmStorageKey(uid: string): string {
  return `firmflow.activeFirm.${uid}`
}

export function readStoredActiveFirm(uid: string): string | null {
  try {
    return window.localStorage.getItem(activeFirmStorageKey(uid))
  } catch {
    return null
  }
}

export function storeActiveFirm(uid: string, firmId: string | null): void {
  try {
    if (firmId) window.localStorage.setItem(activeFirmStorageKey(uid), firmId)
    else window.localStorage.removeItem(activeFirmStorageKey(uid))
  } catch {
    // localStorage can be unavailable in private browsing; selection still works in memory.
  }
}
