import { parseIpv6Address, parseIpv6Prefix, isIpv6InPrefix, looksLikeIpv6 } from '../server/utils/ipv6'

function codeOf(fn: () => unknown): unknown {
  try {
    fn()
  } catch (e) {
    return (e as { data?: { code?: string } }).data?.code ?? 'NO_CODE'
  }
  return 'NO_THROW'
}

const LONG_ADDR = 'abcd:ef01:2345:6789:abcd:ef01:2345:6789' // 39 chars, canonical
const LONG_ADDR_UPPER = LONG_ADDR.toUpperCase()

describe('parseIpv6Address canonical form', () => {
  it('lowercases and compresses', () => {
    expect(parseIpv6Address('2001:DB8:0:0:0:0:0:1')).toBe('2001:db8::1')
    expect(parseIpv6Address('2001:0db8:0000:0000:0000:0000:0000:0001')).toBe('2001:db8::1')
    expect(parseIpv6Address('::')).toBe('::')
    expect(parseIpv6Address('::1')).toBe('::1')
  })

  it('RFC 5952: compresses the longest zero run, first run on a tie', () => {
    expect(parseIpv6Address('2001:0:0:1:0:0:0:1')).toBe('2001:0:0:1::1')
    expect(parseIpv6Address('2001:db8:0:0:1:0:0:1')).toBe('2001:db8::1:0:0:1')
  })

  it('RFC 5952: a single zero group is not compressed', () => {
    expect(parseIpv6Address('2001:db8:0:1:1:1:1:1')).toBe('2001:db8:0:1:1:1:1:1')
  })

  it('same value in different spellings yields equal canonical strings', () => {
    expect(parseIpv6Address('2001:DB8::1')).toBe(parseIpv6Address('2001:0db8:0:0:0:0:0:1'))
  })

  it('accepts longest address (39 chars) canonical and non-canonical', () => {
    expect(LONG_ADDR).toHaveLength(39)
    expect(parseIpv6Address(LONG_ADDR)).toBe(LONG_ADDR)
    expect(parseIpv6Address(LONG_ADDR_UPPER)).toBe(LONG_ADDR)
    expect(parseIpv6Address('2001:0db8:0000:0000:0000:0000:0000:0001')).toBe('2001:db8::1')
  })
})

describe('parseIpv6Address rejects', () => {
  const invalid: Record<string, string> = {
    zone: 'fe80::1%eth0',
    'embedded ipv4': '::ffff:192.0.2.1',
    brackets: '[2001:db8::1]',
    port: '[2001:db8::1]:443',
    empty: '',
    whitespace: ' ',
    'leading space': ' 2001:db8::1',
    'trailing space': '2001:db8::1 ',
    ipv4: '192.0.2.1',
    'double compression': '2001::db8::1',
    'too many groups': '1:2:3:4:5:6:7:8:9',
    'too few groups': '1:2:3:4:5:6:7',
    'group too long': '12345::1',
    'non hex': 'gggg::1',
    'with prefix': '2001:db8::1/64',
    'single colon edge': ':1:2:3:4:5:6:7',
    '40 chars': `0${LONG_ADDR}`,
    '5000 chars': 'a'.repeat(5000)
  }
  for (const [name, value] of Object.entries(invalid)) {
    it(`${name}`, () => {
      expect(codeOf(() => parseIpv6Address(value))).toBe('IPV6_INVALID_ADDRESS')
    })
  }
})

describe('parseIpv6Prefix', () => {
  it('canonicalizes and clears host bits', () => {
    expect(parseIpv6Prefix('2001:DB8::1/64')).toBe('2001:db8::/64')
    expect(parseIpv6Prefix('2001:db8:0:0:ffff:ffff:ffff:ffff/32')).toBe('2001:db8::/32')
    expect(parseIpv6Prefix('2001:db8::/64')).toBe('2001:db8::/64')
  })

  it('supports /0 and /128', () => {
    expect(parseIpv6Prefix('::/0')).toBe('::/0')
    expect(parseIpv6Prefix('2001:db8::1/0')).toBe('::/0')
    expect(parseIpv6Prefix('2001:DB8::1/128')).toBe('2001:db8::1/128')
  })

  it('accepts longest prefix (43 chars) canonical and non-canonical', () => {
    expect(`${LONG_ADDR}/128`).toHaveLength(43)
    expect(parseIpv6Prefix(`${LONG_ADDR}/128`)).toBe(`${LONG_ADDR}/128`)
    expect(parseIpv6Prefix(`${LONG_ADDR_UPPER}/128`)).toBe(`${LONG_ADDR}/128`)
    expect(parseIpv6Prefix('2001:0db8:0000:0000:0000:0000:0000:0001/128')).toBe('2001:db8::1/128')
  })

  it('canonicalizes equivalent spellings and prefixes with host bits to the same value', () => {
    expect(parseIpv6Prefix('2001:0db8:0010:0000:0000:0000:0000:0000/64')).toBe('2001:db8:10::/64')
    expect(parseIpv6Prefix('2001:db8:10::5/64')).toBe('2001:db8:10::/64')
  })

  const invalid: Record<string, string> = {
    zone: 'fe80::1%eth0/64',
    'embedded ipv4': '::ffff:192.0.2.1/96',
    brackets: '[2001:db8::1]/64',
    port: '[2001:db8::1]:443/64',
    empty: '',
    whitespace: ' ',
    'no length': '2001:db8::',
    'empty length': '2001:db8::/',
    'length 129': '2001:db8::/129',
    'length 1000': '2001:db8::/1000',
    'negative length': '2001:db8::/-1',
    'plus length': '2001:db8::/+64',
    'leading zero /064': '2001:db8::/064',
    'leading zero /00': '2001:db8::/00',
    'non digit length': '2001:db8::/6a',
    'decimal length': '2001:db8::/64.0',
    'space in length': '2001:db8::/ 64',
    'two slashes': '2001:db8::/64/64',
    ipv4: '192.0.2.0/24',
    'bad address': '2001:db8::g1/64',
    'triple colon': '2001:db8:::1/64',
    '44 chars': `${LONG_ADDR}/0128`,
    '5000 chars': `${'a'.repeat(4997)}/64`
  }
  for (const [name, value] of Object.entries(invalid)) {
    it(`rejects ${name}`, () => {
      expect(codeOf(() => parseIpv6Prefix(value))).toBe('IPV6_INVALID_PREFIX')
    })
  }
})

describe('isIpv6InPrefix', () => {
  it('first, last and outside addresses of a /64', () => {
    const p = '2001:db8:0:1::/64'
    expect(isIpv6InPrefix('2001:db8:0:1::', p)).toBe(true)
    expect(isIpv6InPrefix('2001:db8:0:1:ffff:ffff:ffff:ffff', p)).toBe(true)
    expect(isIpv6InPrefix('2001:db8:0:2::', p)).toBe(false)
    expect(isIpv6InPrefix('2001:db8::ffff:ffff:ffff:ffff', p)).toBe(false)
  })

  it('masks host bits and checks membership across a /65 boundary', () => {
    const p = parseIpv6Prefix('2001:db8:0:1:abcd::1/65')
    expect(p).toBe('2001:db8:0:1:8000::/65')
    expect(isIpv6InPrefix('2001:db8:0:1:7fff:ffff:ffff:ffff', p)).toBe(false)
    expect(isIpv6InPrefix('2001:db8:0:1:8000::', p)).toBe(true)
  })

  it('::/0 contains everything', () => {
    expect(isIpv6InPrefix('::', '::/0')).toBe(true)
    expect(isIpv6InPrefix('ffff:ffff:ffff:ffff:ffff:ffff:ffff:ffff', '::/0')).toBe(true)
  })

  it('/128 contains only itself', () => {
    expect(isIpv6InPrefix('2001:db8::1', '2001:db8::1/128')).toBe(true)
    expect(isIpv6InPrefix('2001:db8::2', '2001:db8::1/128')).toBe(false)
    expect(isIpv6InPrefix('2001:db8::', '2001:db8::1/128')).toBe(false)
  })

  it('accepts non-canonical spellings', () => {
    expect(isIpv6InPrefix('2001:0DB8:0:0:0:0:0:1', '2001:DB8::/32')).toBe(true)
  })
})

describe('looksLikeIpv6 (recognition, not validity)', () => {
  it.each(['::', '2001:db8::/32', '2001:DB8::1/999', 'fe80::1%eth0/64', '::ffff:192.0.2.1'])('recognizes %s', (text) => {
    expect(looksLikeIpv6(text)).toBe(true)
  })

  it.each(['', '10.0.0.0/24', '10.0.0.1:80/24', '[2001:db8::1]/64', 'nonsense', 'a:b'])('does not recognize %j', (text) => {
    expect(looksLikeIpv6(text)).toBe(false)
  })
})
