import { isIPv6 } from 'node:net'

export type Ipv6ErrorCode = 'IPV6_INVALID_PREFIX' | 'IPV6_INVALID_ADDRESS' | 'IPV6_NOT_SUPPORTED' | 'ADDRESS_FAMILY_MISMATCH' | 'ADDRESS_OUTSIDE_NETWORK'

/** Longest spelling without zone or embedded IPv4: 8 groups of 4 digits. */
const MAX_ADDRESS_LENGTH = 39
/** Address, slash and up to three length digits. */
const MAX_CIDR_LENGTH = 43

const BITS = 128
const ALL_ONES = (1n << 128n) - 1n

const MESSAGES: Record<Ipv6ErrorCode, string> = {
  IPV6_INVALID_PREFIX: 'Invalid IPv6 prefix',
  IPV6_INVALID_ADDRESS: 'Invalid IPv6 address',
  IPV6_NOT_SUPPORTED: 'Not supported for IPv6 networks',
  ADDRESS_FAMILY_MISMATCH: 'The address family does not match the network',
  ADDRESS_OUTSIDE_NETWORK: 'The address is outside the network'
}

export function ipv6Error(code: Ipv6ErrorCode, message = MESSAGES[code]) {
  return createError({ statusCode: 400, message, data: { code } })
}

/** Guard for everything that stays IPv4 only: ranges, free addresses, utilization. */
export function assertIpv4Network(network: { address_family?: number }): void {
  if (network.address_family === 6) throw ipv6Error('IPV6_NOT_SUPPORTED')
}

/** Numeric value of a plain IPv6 address, or null. Zone IDs and embedded IPv4 are not accepted. */
function toValue(input: string): bigint | null {
  if (input.length > MAX_ADDRESS_LENGTH || !/^[0-9a-fA-F:]+$/.test(input) || !isIPv6(input)) return null
  const [head = '', tail] = input.split('::')
  const left = head ? head.split(':') : []
  const right = tail ? tail.split(':') : []
  const groups = [...left, ...Array<string>(8 - left.length - right.length).fill('0'), ...right]
  return groups.reduce((value, group) => (value << 16n) | BigInt(`0x${group}`), 0n)
}

/** RFC 5952: lowercase, no leading zeros, the first longest run of two or more zero groups compressed. */
function toText(value: bigint): string {
  const groups = Array.from({ length: 8 }, (_, i) => Number((value >> BigInt(112 - i * 16)) & 0xffffn))
  let bestStart = -1
  let bestLength = 1
  for (let i = 0; i < 8; i++) {
    let end = i
    while (end < 8 && groups[end] === 0) end++
    if (end - i > bestLength) {
      bestStart = i
      bestLength = end - i
    }
    if (end > i) i = end
  }
  const hex = groups.map(group => group.toString(16))
  if (bestStart < 0) return hex.join(':')
  return `${hex.slice(0, bestStart).join(':')}::${hex.slice(bestStart + bestLength).join(':')}`
}

function parsePrefix(input: string): { network: bigint, mask: bigint, length: number } {
  const match = input.length <= MAX_CIDR_LENGTH ? /^([^/]+)\/(0|[1-9]\d{0,2})$/.exec(input) : null
  const address = match ? toValue(match[1]!) : null
  const length = Number(match?.[2])
  if (address === null || length > BITS) throw ipv6Error('IPV6_INVALID_PREFIX')
  const hostBits = BigInt(BITS - length)
  const mask = (ALL_ONES >> hostBits) << hostBits
  return { network: address & mask, mask, length }
}

/** Canonical address text; throws IPV6_INVALID_ADDRESS. */
export function parseIpv6Address(input: string): string {
  const value = toValue(input)
  if (value === null) throw ipv6Error('IPV6_INVALID_ADDRESS')
  return toText(value)
}

/** Canonical `<address>/<length>` with host bits cleared; throws IPV6_INVALID_PREFIX. */
export function parseIpv6Prefix(input: string): string {
  const { network, length } = parsePrefix(input)
  return `${toText(network)}/${length}`
}

/** Membership test; every address of the prefix counts, including the first and last. */
export function isIpv6InPrefix(address: string, prefix: string): boolean {
  const { network, mask } = parsePrefix(prefix)
  const value = toValue(address)
  if (value === null) throw ipv6Error('IPV6_INVALID_ADDRESS')
  return (value & mask) === network
}

/**
 * True when the part before the first `/` is IPv6 text, including zone-id and embedded-IPv4
 * spellings that are never valid for storage. Recognition only, not validation.
 */
export function looksLikeIpv6(text: string): boolean {
  return isIPv6(text.split('/', 1)[0]!)
}
