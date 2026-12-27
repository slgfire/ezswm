import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createIpv6Context } from './helpers/ipv6Context'

/** US3: rejected input leaves every table and the activity log alone and names its reason. */
describe('rejected IPv6 input', () => {
  let t: Awaited<ReturnType<typeof createIpv6Context>>
  let v4: string
  let v6: string
  let row6: string
  beforeAll(async () => { t = await createIpv6Context() })
  afterAll(() => t.cleanup())
  beforeEach(async () => {
    await t.reset()
    v4 = await t.network('192.0.2.0/24')
    v6 = await t.network('2001:db8:10::/64')
    row6 = await t.allocation(v6, '2001:db8:10::10')
  })

  const expectRefused = async (method: string, path: string, body: Record<string, unknown>, status: number, code: string | undefined, message?: string) => {
    const before = await t.state()
    const res = await t.request(method, path, body)
    expect(res.status, res.error?.message).toBe(status)
    expect((res.error?.data as { code?: string } | undefined)?.code).toBe(code)
    if (message) expect(res.error?.message).toBe(message)
    expect(res.error?.message).toMatch(/\S/)
    expect(await t.state()).toEqual(before)
  }

  it.each([
    ['2001:db8:11::1', 'ADDRESS_OUTSIDE_NETWORK'], ['::', 'ADDRESS_OUTSIDE_NETWORK'],
    ['192.0.2.10', 'ADDRESS_FAMILY_MISMATCH'], ['2001:db8:10::10', 'IP_ALLOCATION_CONFLICT', 409],
    ['2001:DB8:10:0::0010', 'IP_ALLOCATION_CONFLICT', 409],
    ['2001:db8:10::xyz', 'IPV6_INVALID_ADDRESS'], ['fe80::1%eth0', 'IPV6_INVALID_ADDRESS'],
    ['::ffff:192.0.2.1', 'IPV6_INVALID_ADDRESS'], ['[2001:db8:10::1]', 'IPV6_INVALID_ADDRESS'],
    [' 2001:db8:10::1', 'IPV6_INVALID_ADDRESS'], ['2001:db8:10::1/64', 'IPV6_INVALID_ADDRESS'], ['printer', 'IPV6_INVALID_ADDRESS']
  ] as Array<[string, string, number?]>)('address %j in an IPv6 network: %s', (ip_address, code, status = 400) =>
    expectRefused('POST', `/api/networks/${v6}/allocations`, { ip_address }, status, code))

  it('an IPv6 address in an IPv4 network, and malformed IPv4 text as before', async () => {
    await expectRefused('POST', `/api/networks/${v4}/allocations`, { ip_address: '2001:db8:10::1' }, 400, 'ADDRESS_FAMILY_MISMATCH')
    await expectRefused('POST', `/api/networks/${v4}/allocations`, { ip_address: '192.0.2.256' }, 400, undefined, 'Invalid IP address')
  })

  it.each([
    [{ subnet: '2001:db8::/129' }, 'IPV6_INVALID_PREFIX'], [{ subnet: '2001:db8::/064' }, 'IPV6_INVALID_PREFIX'],
    [{ subnet: '2001:db8::' }, 'IPV6_INVALID_PREFIX'], [{ subnet: 'fe80::%eth0/64' }, 'IPV6_INVALID_PREFIX'],
    [{ subnet: '2001:db8:10::/64' }, 'NETWORK_SUBNET_CONFLICT', 409], [{ subnet: '2001:DB8:10::99/64' }, 'NETWORK_SUBNET_CONFLICT', 409],
    [{ subnet: '2001:db8:20::/64', gateway: '2001:db8:20::1' }, 'IPV6_NOT_SUPPORTED'],
    [{ subnet: '2001:db8:20::/64', dns_servers: ['2001:db8::53'] }, 'IPV6_NOT_SUPPORTED']
  ] as Array<[Record<string, unknown>, string, number?]>)('network %j: %s', (body, code, status = 400) =>
    expectRefused('POST', '/api/networks', { site_id: t.site, name: 'n', ...body }, status, code))

  it('fixed fields and ranges', async () => {
    await expectRefused('PUT', `/api/networks/${v6}`, { subnet: '2001:db8:20::/64' }, 400, 'IPV6_NOT_SUPPORTED')
    await expectRefused('PUT', `/api/networks/${v6}/allocations/${row6}`, { ip_address: '2001:db8:10::11' }, 400, 'IPV6_NOT_SUPPORTED')
    await expectRefused('POST', `/api/networks/${v6}/ranges`, { start_ip: '2001:db8:10::1', end_ip: '2001:db8:10::9', type: 'static' }, 400, 'IPV6_NOT_SUPPORTED')
  })
})
