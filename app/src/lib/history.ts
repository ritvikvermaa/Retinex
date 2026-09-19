const HISTORY_KEY = 'retinex_real_history'
const VISIT_HISTORY_KEY = 'retinex_real_visit_history'
const MAX_ENTRIES = 20

export interface RealHistoryEntry {
  image_id: string
  uploaded_at: string
  quality: 'adequate' | 'borderline' | 'reject'
  grade_name: string | null
}

export interface RealVisitHistoryEntry {
  visit_id: string
  uploaded_at: string
  od_quality: 'adequate' | 'borderline' | 'reject' | null
  os_quality: 'adequate' | 'borderline' | 'reject' | null
}

/** Reads a JSON array from localStorage, defaulting to []. Shared by both history lists. */
function readList<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T[]) : []
  } catch {
    return []
  }
}

/** Prepends an entry (most recent first), de-duping by `id`, capped at MAX_ENTRIES. */
function prependEntry<T>(key: string, entry: T, id: (e: T) => string) {
  try {
    const existing = readList<T>(key).filter((e) => id(e) !== id(entry))
    const next = [entry, ...existing].slice(0, MAX_ENTRIES)
    localStorage.setItem(key, JSON.stringify(next))
  } catch {
    /* ignore */
  }
}

export function getHistory(): RealHistoryEntry[] {
  return readList<RealHistoryEntry>(HISTORY_KEY)
}

export function addHistoryEntry(entry: RealHistoryEntry) {
  prependEntry(HISTORY_KEY, entry, (e) => e.image_id)
}

export function getVisitHistory(): RealVisitHistoryEntry[] {
  return readList<RealVisitHistoryEntry>(VISIT_HISTORY_KEY)
}

export function addVisitHistoryEntry(entry: RealVisitHistoryEntry) {
  prependEntry(VISIT_HISTORY_KEY, entry, (e) => e.visit_id)
}
