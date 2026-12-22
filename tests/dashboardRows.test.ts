import { describe, expect, it } from 'vitest'
import { dashboardRowLimit, sortByFavoriteAndUsage } from '../app/utils/dashboardRows'

const row = (name: string, usage: number, is_favorite = false) => ({ name, usage, is_favorite })

describe('dashboard rows', () => {
  it('lists favorites first, then the fullest, then by name', () => {
    const rows = [row('b', 0.5), row('low', 0.1, true), row('a', 0.5), row('full', 1), row('high', 0.9, true)]
    expect(sortByFavoriteAndUsage(rows, r => r.usage).map(r => r.name)).toEqual(['high', 'low', 'full', 'a', 'b'])
    expect(rows[0]!.name).toBe('b')
  })

  it('never cuts off a favorite', () => {
    expect(dashboardRowLimit([row('a', 0)])).toBe(8)
    expect(dashboardRowLimit(Array.from({ length: 10 }, (_, i) => row(`${i}`, 0, true)))).toBe(10)
  })
})
