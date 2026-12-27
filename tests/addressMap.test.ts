import { describe, expect, it } from 'vitest'
import { addressBlocks, buildAddressCells, suggestFreeIp, supportsAddressMap } from '../app/utils/addressMap'

const alloc = (...ips: string[]) => ips.map(ip_address => ({ ip_address }))
const range = (start_ip: string, end_ip: string, type: string) => ({ start_ip, end_ip, type })

describe('supportsAddressMap', () => {
  it.each([['10.0.0.0/17', true], ['10.0.0.0/24', true], ['10.0.0.0/32', true], ['10.0.0.0/16', false], ['10.0.0.0/8', false], ['', false], ['nonsense', false]])('%s → %s', (subnet, expected) => {
    expect(supportsAddressMap(subnet)).toBe(expected)
  })
})

describe('addressBlocks', () => {
  it('splits a subnet into /24 blocks', () => {
    expect(addressBlocks('10.0.40.0/22')).toEqual(['10.0.40.0', '10.0.41.0', '10.0.42.0', '10.0.43.0'])
    expect(addressBlocks('10.0.0.128/26')).toEqual(['10.0.0.128'])
    expect(addressBlocks('10.0.0.0/16')).toEqual([])
  })
})

describe('buildAddressCells', () => {
  const kinds = (subnet: string, gateway?: string, a = alloc(), r: ReturnType<typeof range>[] = [], block = 0) =>
    buildAddressCells(subnet, gateway, a, r, block).map(c => c.kind)

  it('marks every documented use', () => {
    expect(kinds('10.0.0.0/29', '10.0.0.1', alloc('10.0.0.2'), [range('10.0.0.3', '10.0.0.3', 'static'), range('10.0.0.4', '10.0.0.4', 'dhcp'), range('10.0.0.5', '10.0.0.5', 'reserved')]))
      .toEqual(['network', 'gateway', 'allocated', 'static', 'dhcp', 'reserved', 'free', 'broadcast'])
  })

  it('lets an allocation win over the gateway and ranges', () => {
    const cells = buildAddressCells('10.0.0.0/30', '10.0.0.1', alloc('10.0.0.1', '10.0.0.2'), [range('10.0.0.2', '10.0.0.2', 'reserved')], 0)
    expect(cells.map(c => c.allocation?.ip_address ?? c.kind)).toEqual(['network', '10.0.0.1', '10.0.0.2', 'broadcast'])
  })

  it('has no network or broadcast address in /31 and /32', () => {
    expect(kinds('10.0.0.0/31')).toEqual(['free', 'free'])
    expect(kinds('10.0.0.7/32')).toEqual(['free'])
  })

  it('returns only the selected block and nothing past the last one', () => {
    const last = buildAddressCells('10.0.40.0/22', undefined, alloc(), [], 3)
    expect(last).toHaveLength(256)
    expect(last[0]).toMatchObject({ ip: '10.0.43.0', kind: 'free' })
    expect(last[255]).toMatchObject({ ip: '10.0.43.255', kind: 'broadcast' })
    expect(buildAddressCells('10.0.40.0/22', undefined, alloc(), [], 4)).toEqual([])
  })

  it('handles addresses above 128.0.0.0', () => {
    expect(buildAddressCells('192.168.1.0/24', '192.168.1.1', alloc(), [], 0)[1]).toMatchObject({ ip: '192.168.1.1', kind: 'gateway' })
  })
})

describe('suggestFreeIp', () => {
  it('skips the network address, gateway and allocations', () => {
    expect(suggestFreeIp('10.0.0.0/24', '10.0.0.1', alloc('10.0.0.2'), [])).toBe('10.0.0.3')
  })

  it('prefers a static range', () => {
    const ranges = [range('10.0.0.50', '10.0.0.60', 'static'), range('10.0.0.10', '10.0.0.11', 'static')]
    expect(suggestFreeIp('10.0.0.0/24', '10.0.0.1', alloc('10.0.0.10'), ranges)).toBe('10.0.0.11')
    expect(suggestFreeIp('10.0.0.0/24', '10.0.0.1', alloc('10.0.0.10', '10.0.0.11'), ranges)).toBe('10.0.0.50')
  })

  it('falls back outside all ranges when the static range is full', () => {
    expect(suggestFreeIp('10.0.0.0/24', '10.0.0.1', alloc('10.0.0.2'), [range('10.0.0.2', '10.0.0.2', 'static'), range('10.0.0.3', '10.0.0.9', 'dhcp'), range('10.0.0.10', '10.0.0.19', 'reserved')])).toBe('10.0.0.20')
  })

  it('never suggests a DHCP address, even where a static range overlaps', () => {
    expect(suggestFreeIp('10.0.0.0/24', undefined, alloc(), [range('10.0.0.1', '10.0.0.9', 'static'), range('10.0.0.1', '10.0.0.5', 'dhcp')])).toBe('10.0.0.6')
  })

  it('returns an empty string when nothing is free or the subnet is invalid', () => {
    expect(suggestFreeIp('10.0.0.0/30', '10.0.0.1', alloc('10.0.0.2'), [])).toBe('')
    expect(suggestFreeIp('', undefined, alloc(), [])).toBe('')
  })

  it('uses both addresses of a /31 and the one of a /32', () => {
    expect(suggestFreeIp('10.0.0.0/31', undefined, alloc('10.0.0.0'), [])).toBe('10.0.0.1')
    expect(suggestFreeIp('10.0.0.7/32', undefined, alloc(), [])).toBe('10.0.0.7')
  })

  it('stays fast in a /8 with a huge range', () => {
    const started = Date.now()
    expect(suggestFreeIp('10.0.0.0/8', undefined, alloc(), [range('10.0.0.1', '10.250.255.254', 'dhcp')])).toBe('10.250.255.255')
    expect(Date.now() - started).toBeLessThan(200)
  })
})
