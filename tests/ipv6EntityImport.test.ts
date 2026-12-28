import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createIpv6Context } from './helpers/ipv6Context'
import { IPV6_ADDRESS_TEXTS, IPV6_PREFIX_TEXTS, MALFORMED_IPV4_ADDRESS_TEXTS, MALFORMED_IPV4_PREFIX_TEXTS } from './fixtures/ipv6Markers'

type Row = Record<string, unknown>
const ROUTES = {
  'data/import': (type: string, rows: Row[]) => ['/api/data/import', { type, data: rows }] as const,
  'import/:entity': (type: string, rows: Row[]) => [`/api/import/${type}`, rows] as const
}

describe.each(Object.keys(ROUTES) as Array<keyof typeof ROUTES>)('entity import through /api/%s', (route) => {
  let t: Awaited<ReturnType<typeof createIpv6Context>>
  let v4: string
  let v6: string
  beforeAll(async () => { t = await createIpv6Context() })
  afterAll(() => t.cleanup())
  beforeEach(async () => {
    await t.reset()
    v4 = await t.network('192.0.2.0/24')
    v6 = await t.network('2001:db8:10::/64')
  })

  const send = (type: string, rows: Row[]) => {
    const [path, body] = ROUTES[route](type, rows)
    return t.request('POST', path, body)
  }
  /** A valid row before the bad one proves that nothing of the batch is written. */
  const expectRefused = async (type: string, good: Row, bad: Row) => {
    const before = await t.state()
    const res = await send(type, [good, bad])
    expect(res.status).toBe(400)
    expect(res.error?.data).toMatchObject({ code: 'IPV6_NOT_SUPPORTED' })
    expect(res.error?.message).toContain('Row 2')
    expect(await t.state()).toEqual(before)
  }
  const net = (subnet: string, extra: Row = {}): Row => ({ site_id: t.site, name: 'n', subnet, ...extra })
  const good = { allocations: () => ({ network_id: v4, ip_address: '192.0.2.10' }), ranges: () => ({ network_id: v4, start_ip: '192.0.2.20', end_ip: '192.0.2.30', type: 'static' }) }

  it.each(IPV6_PREFIX_TEXTS)('refuses the network %s', text => expectRefused('networks', net('10.0.0.0/24'), net(text)))
  it.each([6, '6'])('refuses address_family %j even with IPv4 values', family =>
    expectRefused('networks', net('10.0.0.0/24'), net('10.0.1.0/24', { address_family: family })))
  it.each(IPV6_ADDRESS_TEXTS)('refuses the address %s', text =>
    expectRefused('allocations', good.allocations(), { network_id: v4, ip_address: text }))
  it('refuses addresses and ranges that target an IPv6 network', async () => {
    await expectRefused('allocations', good.allocations(), { network_id: v6, ip_address: '192.0.2.11' })
    await expectRefused('ranges', good.ranges(), { network_id: v6, start_ip: '192.0.2.1', end_ip: '192.0.2.2' })
  })

  const outcome = (body: unknown) => {
    const { imported, errors } = body as { imported: number, errors: Array<string | { message: string }> }
    return { imported, errors: errors.map(e => typeof e === 'string' ? e : e.message) }
  }
  it.each(MALFORMED_IPV4_PREFIX_TEXTS.filter(Boolean))('reports the malformed network "%s" per row', async (text) => {
    const res = await send('networks', [net(text), net('10.0.0.0/24')])
    expect(res.status).toBe(200)
    expect(outcome(res.body)).toEqual({ imported: 1, errors: ['Invalid CIDR notation'] })
  })
  it.each(MALFORMED_IPV4_ADDRESS_TEXTS)('reports the malformed address "%s" per row', async (text) => {
    const res = await send('allocations', [{ network_id: v4, ip_address: text }, good.allocations()])
    expect(res.status).toBe(200)
    expect(outcome(res.body)).toEqual({ imported: 1, errors: ['Invalid IP address'] })
  })
  it('accepts an explicit address_family 4', async () => {
    expect(outcome((await send('networks', [net('10.0.0.0/24', { address_family: 4 })])).body)).toEqual({ imported: 1, errors: [] })
  })
})
