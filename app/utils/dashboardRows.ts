interface FavoriteRow { name: string, is_favorite: boolean }

const DASHBOARD_ROWS = 8

/** Favorites first, then the fullest, then by name. Returns a new array. */
export function sortByFavoriteAndUsage<T extends FavoriteRow>(rows: T[], usage: (row: T) => number): T[] {
  return [...rows].sort((a, b) =>
    Number(b.is_favorite) - Number(a.is_favorite) || usage(b) - usage(a) || a.name.localeCompare(b.name)
  )
}

/** Rows shown before "Show all"; favorites are never cut off. */
export function dashboardRowLimit(rows: FavoriteRow[]): number {
  return Math.max(DASHBOARD_ROWS, rows.filter(row => row.is_favorite).length)
}
