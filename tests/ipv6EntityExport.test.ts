import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createIpv6Context } from './helpers/ipv6Context'

const HEADER = 'x-export-omitted-ipv6'

describe('per-entity export with IPv6 data', () => {
  let t: Awaited<ReturnType<typeof createIpv6Context>>
  beforeAll(async () => { t = await createIpv6Context() })
  afterAll(() => t.cleanup())
  beforeEach(async () => {
    await t.reset()
    await t.allocation(await t.network('192.0.2.0/24'), '192.0.2.10')
  })

  const get = async (type: string, format: string) => {
    const res = await t.request('GET', `/api/export/entity?type=${type}&format=${format}`)
    expect(res.status, res.error?.message).toBe(200)
    return res
  }

  it.each(['networks', 'allocations'])('%s: IPv6 is left out, counted in a header, and IPv4 output is identical', async (type) => {
    const before = { json: await get(type, 'json'), csv: await get(type, 'csv') }
    for (const res of Object.values(before)) expect(res.headers).not.toHaveProperty(HEADER)
    expect(before.json.body).toHaveLength(1)
    expect((before.json.body as object[])[0]).not.toHaveProperty('address_family')
    expect(before.csv.body).not.toContain('address_family')

    const six = await t.network('2001:db8:10::/64')
    await t.allocation(six, '2001:db8:10::10')
    await t.allocation(six, '2001:db8:10::11')
    for (const format of ['json', 'csv'] as const) {
      const after = await get(type, format)
      expect(after.body).toEqual(before[format].body)
      expect(after.headers).toEqual({ ...before[format].headers, [HEADER]: 'networks=1,allocations=2' })
    }
  })
  it('sets no header where nothing was left out', async () => {
    await t.network('2001:db8:10::/64')
    expect((await get('networks', 'json')).headers[HEADER]).toBe('networks=1,allocations=0')
    expect((await get('allocations', 'json')).headers).not.toHaveProperty(HEADER)
    expect((await get('vlans', 'json')).headers).not.toHaveProperty(HEADER)
    expect((await t.request('GET', '/api/data/export')).headers).not.toHaveProperty(HEADER)
  })
})
