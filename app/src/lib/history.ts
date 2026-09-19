const HISTORY_KEY = 'retinex_real_history'
const MAX_ENTRIES = 20

export interface RealHistoryEntry {
  image_id: string
  uploaded_at: string
  quality: 'adequate' | 'borderline' | 'reject'
  grade_name: string | null
}

export function getHistory(): RealHistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    return raw ? (JSON.parse(raw) as RealHistoryEntry[]) : []
  } catch {
    return []
  }
}

/** Prepends a new entry (most recent first) and caps the stored list at MAX_ENTRIES. */
export function addHistoryEntry(entry: RealHistoryEntry) {
  try {
    const existing = getHistory().filter((e) => e.image_id !== entry.image_id)
    const next = [entry, ...existing].slice(0, MAX_ENTRIES)
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
  } catch {
    /* ignore */
  }
}
