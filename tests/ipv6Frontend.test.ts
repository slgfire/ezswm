import { describe, expect, it } from 'vitest'
import { compareAddresses, compareSubnets, ipToLong, isIpv6PrefixText, parseSubnetInfo } from '../app/utils/subnetCalculations'
import { addressBlocks, buildAddressCells, suggestFreeIp, supportsAddressMap } from '../app/utils/addressMap'

const V6 = ['2001:db8:10::/64', '2001:db8::/32', '::/0', '2001:db8:10::20/128', '2001:db8::/24']

describe('IPv4 calculations given an IPv6 prefix', () => {
  it.each(V6)('%s is reported as not supported, without numbers', (prefix) => {
    expect(parseSubnetInfo(prefix)).toEqual({ network: '-', broadcast: '-', mask: '-', totalHosts: 0, usableHosts: 0, prefix: 0, unsupported: true })
  })

  it('IPv4 and malformed input carry no such marker', () => {
    for (const subnet of ['192.0.2.0/24', '', 'nonsense', '192.0.2.0/99']) expect(parseSubnetInfo(subnet)).not.toHaveProperty('unsupported')
  })

  it.each(V6)('%s has no address map and no suggested address', (prefix) => {
    expect(supportsAddressMap(prefix)).toBe(false)
    expect(addressBlocks(prefix)).toEqual([])
    expect(buildAddressCells(prefix, undefined, [], [], 0)).toEqual([])
    expect(suggestFreeIp(prefix, undefined, [], [])).toBe('')
  })
})

describe('isIpv6PrefixText', () => {
  it.each(['2001:db8:10::/64', '2001:DB8::5/64', '::/0', '2001:db8::1/128'])('accepts %s', value => expect(isIpv6PrefixText(value)).toBe(true))
  it.each(['2001:db8::', '2001:db8::/129', '2001:db8::/-1', '2001:db8::/064', '2001:db8::g1/64', 'fe80::1%eth0/64', '192.0.2.0/24', ''])('rejects %s', value => expect(isIpv6PrefixText(value)).toBe(false))
})

describe('compareSubnets', () => {
  it('orders IPv4 numerically, then IPv6 numerically, shorter prefixes first', () => {
    const sorted = ['::/0', '10.0.0.0/8', '10.0.0.0/16', '192.0.2.0/24', '2001:db8:9::/64', '2001:db8:10::/64', '2001:db8:10::/65', 'fd00::/8']
    expect([...sorted].reverse().sort(compareSubnets)).toEqual(['10.0.0.0/8', '10.0.0.0/16', '192.0.2.0/24', '::/0', '2001:db8:9::/64', '2001:db8:10::/64', '2001:db8:10::/65', 'fd00::/8'])
  })
})

describe('compareAddresses', () => {
  it('keeps the IPv4 order', () => {
    const ips = ['192.0.2.10', '10.0.0.1', '192.0.2.9', '172.16.0.1', '192.0.2.100']
    expect([...ips].sort(compareAddresses)).toEqual([...ips].sort((a, b) => ipToLong(a) - ipToLong(b)))
  })
  it('puts IPv6 after IPv4, numerically', () => {
    const sorted = ['10.0.0.1', '192.0.2.10', '::', '::1', '2001:db8:10::9', '2001:db8:10::10', '2001:db8:10::a00', '2001:db8:10:0:1::', 'fd00::1']
    expect([...sorted].reverse().sort(compareAddresses)).toEqual(sorted)
  })
})
