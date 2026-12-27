import { ipToLong, parseSubnetInfo } from './subnetCalculations'

/** One map block covers a /24: 256 addresses. */
export const ADDRESS_BLOCK_SIZE = 256

/** Subnets of this prefix length or larger ones (/16, /15, ...) are shown as a list only. */
const LARGEST_LIST_ONLY_PREFIX = 16

export type AddressKind = 'allocated' | 'gateway' | 'network' | 'broadcast' | 'dhcp' | 'reserved' | 'static' | 'free'

export interface AddressCell<A> {
  ip: string
  kind: AddressKind
  allocation: A | null
}

interface Allocation { ip_address: string }
interface Range { start_ip: string, end_ip: string, type: string }

export function longToIp(value: number): string {
  return [24, 16, 8, 0].map(shift => (value >>> shift) & 255).join('.')
}

export function supportsAddressMap(subnet: string): boolean {
  const info = parseSubnetInfo(subnet)
  return info.network !== '-' && info.prefix > LARGEST_LIST_ONLY_PREFIX
}

/** First address of every /24 block; subnets smaller than a /24 have exactly one block. */
export function addressBlocks(subnet: string): string[] {
  if (!supportsAddressMap(subnet)) return []
  const info = parseSubnetInfo(subnet)
  const start = ipToLong(info.network)
  return Array.from({ length: Math.ceil(info.totalHosts / ADDRESS_BLOCK_SIZE) }, (_, i) => longToIp(start + i * ADDRESS_BLOCK_SIZE))
}

/**
 * The addresses of one block with their documented use. An allocation wins over everything
 * else, so a gateway that is also an allocation stays editable.
 */
export function buildAddressCells<A extends Allocation>(
  subnet: string,
  gateway: string | undefined,
  allocations: A[],
  ranges: Range[],
  block: number
): AddressCell<A>[] {
  if (!addressBlocks(subnet)[block]) return []
  const info = parseSubnetInfo(subnet)
  const network = ipToLong(info.network)
  const broadcast = ipToLong(info.broadcast)
  const first = network + block * ADDRESS_BLOCK_SIZE
  const last = Math.min(first + ADDRESS_BLOCK_SIZE - 1, broadcast)
  const byIp = new Map(allocations.map(a => [ipToLong(a.ip_address), a]))
  const spans = ranges.map(r => ({ start: ipToLong(r.start_ip), end: ipToLong(r.end_ip), type: r.type }))
  const gatewayValue = gateway ? ipToLong(gateway) : -1

  const kindOf = (value: number): AddressKind => {
    if (byIp.has(value)) return 'allocated'
    if (value === gatewayValue) return 'gateway'
    // /31 and /32 have no network or broadcast address (RFC 3021)
    if (info.prefix < 31 && value === network) return 'network'
    if (info.prefix < 31 && value === broadcast) return 'broadcast'
    return (spans.find(s => value >= s.start && value <= s.end)?.type as AddressKind | undefined) ?? 'free'
  }

  return Array.from({ length: last - first + 1 }, (_, i) => {
    const value = first + i
    return { ip: longToIp(value), kind: kindOf(value), allocation: byIp.get(value) ?? null }
  })
}

/**
 * The address to suggest for a new allocation: the first free one in a static range, else the
 * first free one outside every range. Never the network, broadcast or gateway address. Returns
 * '' when nothing fits. Whole ranges are skipped, so the cost does not grow with the subnet.
 */
export function suggestFreeIp(
  subnet: string,
  gateway: string | undefined,
  allocations: Allocation[],
  ranges: Range[]
): string {
  const info = parseSubnetInfo(subnet)
  if (info.network === '-') return ''
  const edge = info.prefix < 31 ? 1 : 0
  const first = ipToLong(info.network) + edge
  const last = ipToLong(info.broadcast) - edge

  const taken = new Set(allocations.map(a => ipToLong(a.ip_address)))
  if (gateway) taken.add(ipToLong(gateway))
  const spans = ranges
    .map(r => ({ start: ipToLong(r.start_ip), end: ipToLong(r.end_ip), type: r.type }))
    .sort((a, b) => a.start - b.start)

  const firstFree = (from: number, to: number, blocked: typeof spans): string => {
    let value = Math.max(from, first)
    const end = Math.min(to, last)
    while (value <= end) {
      const span = blocked.find(s => value >= s.start && value <= s.end)
      if (span) value = span.end + 1
      else if (taken.has(value)) value++
      else return longToIp(value)
    }
    return ''
  }

  const notStatic = spans.filter(s => s.type !== 'static')
  for (const span of spans.filter(s => s.type === 'static')) {
    const ip = firstFree(span.start, span.end, notStatic)
    if (ip) return ip
  }
  return firstFree(first, last, spans)
}
