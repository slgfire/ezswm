import { describe, expect, it } from 'vitest'
import en from '../i18n/locales/en.json'
import de from '../i18n/locales/de.json'

const leaves = (value: unknown, path = ''): Array<[string, unknown]> =>
  value && typeof value === 'object'
    ? Object.entries(value).flatMap(([key, child]) => leaves(child, path ? `${path}.${key}` : key))
    : [[path, value]]

// Parity only; translation quality is reviewed by a person.
describe('IPv6 translations', () => {
  const namespace = (messages: unknown) => leaves((messages as { networks: { ipv6?: unknown } }).networks.ipv6 ?? {})

  it('exist in English and German with the same keys and no empty text', () => {
    expect(namespace(en).length).toBeGreaterThan(0)
    expect(namespace(de).map(([key]) => key).sort()).toEqual(namespace(en).map(([key]) => key).sort())
    for (const [key, text] of [...namespace(en), ...namespace(de)]) expect(text, key).toMatch(/\S/)
  })
})
