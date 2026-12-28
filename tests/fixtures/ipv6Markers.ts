/**
 * Shared marker cases for every path that must not store IPv6 as IPv4 (legacy migration, restore,
 * entity import). Recognition is `looksLikeIpv6` or `address_family: 6`, never "contains a colon".
 */
export const IPV6_ADDRESS_TEXTS = [
  '2001:db8::1',
  '2001:DB8::1',
  '2001:0db8:0000:0000:0000:0000:0000:0001',
  'fe80::1%eth0',
  '::ffff:192.0.2.1'
]

export const IPV6_PREFIX_TEXTS = [
  '2001:db8::/64',
  '2001:0db8:0000:0000:0000:0000:0000:0000/64',
  'fe80::1%eth0/64',
  '::ffff:192.0.2.0/120'
]

/** Genuine malformed legacy IPv4 text and other colon text: kept as is, never rejected as IPv6. */
export const MALFORMED_IPV4_PREFIX_TEXTS = ['10.0.0.1:80/24', '10.0.0/24', '192.0.2.256/24', 'server:vlan', '']
export const MALFORMED_IPV4_ADDRESS_TEXTS = ['10.0.0.1:80', '192.0.2.256', 'aa:bb:cc:dd:ee:ff', 'printer']
