import type { ActivityEntry } from '../../types/activity'
import type { DashboardActivity } from '../../types/dashboard'

/** Merge consecutive entries with the same object and action (newest first) into at most `limit` rows. */
export function foldActivity(entries: ActivityEntry[], limit: number): DashboardActivity[] {
  const rows: DashboardActivity[] = []
  for (const entry of entries) {
    const last = rows.at(-1)
    if (last && last.entity_type === entry.entity_type && last.entity_id === entry.entity_id && last.action === entry.action) {
      last.count++
      continue
    }
    if (rows.length === limit) break
    rows.push({ ...entry, count: 1 })
  }
  return rows
}
