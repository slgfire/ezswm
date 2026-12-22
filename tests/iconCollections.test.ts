import { readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

// Icons from collections that are not installed are fetched from api.iconify.design at runtime
// and stay invisible on hosts without internet access.
const require = createRequire(import.meta.url)
const APP = resolve(import.meta.dirname, '..', 'app')
const COLLECTIONS = ['heroicons', 'lucide', 'tabler']

type IconSet = { icons: Record<string, unknown>, aliases?: Record<string, unknown> }

const used = new Map<string, string>()
for (const file of readdirSync(APP, { recursive: true, encoding: 'utf8' })) {
  if (!/\.(vue|ts)$/.test(file)) continue
  for (const [, name] of readFileSync(join(APP, file), 'utf8').matchAll(/['"`\s]i-([a-z][a-z0-9]*(?:-[a-z0-9]+)+)(?=['"`\s])/g)) used.set(name!, file)
}

describe('icon collections', () => {
  it('finds the icons used by the app', () => {
    expect(used.size).toBeGreaterThan(50)
  })

  it('bundles every used icon locally', () => {
    const available = new Set(COLLECTIONS.flatMap((prefix) => {
      const set = require(`@iconify-json/${prefix}/icons.json`) as IconSet
      return [...Object.keys(set.icons), ...Object.keys(set.aliases ?? {})].map(name => `${prefix}-${name}`)
    }))
    expect([...used].filter(([name]) => !available.has(name)).map(([name, file]) => `${name} (${file})`)).toEqual([])
  })
})
