/**
 * Frontend-only subnet calculation utilities.
 * These mirror server/utils/ipv4.ts for use in Vue components (auto-imported by Nuxt).
 */

/**
 * Converts a dotted-decimal IPv4 address to a 32-bit unsigned integer.
 */
export function ipToLong(ip: string): number {
  const parts = ip.split('.').map(Number)
  return ((parts[0]! << 24) | (parts[1]! << 16) | (parts[2]! << 8) | parts[3]!) >>> 0
}

/**
 * Result type returned by parseSubnetInfo.
 */
export interface SubnetInfo {
  network: string
  broadcast: string
  mask: string
  totalHosts: number
  usableHosts: number
  prefix: number
  /** Set for an IPv6 prefix: these calculations are IPv4 only. */
  unsupported?: true
}

const ZEROED_SUBNET_INFO: SubnetInfo = {
  network: '-',
  broadcast: '-',
  mask: '-',
  totalHosts: 0,
  usableHosts: 0,
  prefix: 0,
}

/**
 * Computes subnet details from a CIDR notation string (e.g. "192.168.1.0/24").
 * Returns a zeroed result for invalid input.
 */
export function parseSubnetInfo(subnet: string): SubnetInfo {
  if (!subnet) return { ...ZEROED_SUBNET_INFO }
  if (subnet.includes(':')) return { ...ZEROED_SUBNET_INFO, unsupported: true }

  const parts = subnet.split('/')
  if (parts.length !== 2) return { ...ZEROED_SUBNET_INFO }

  const prefix = parseInt(parts[1]!, 10)
  if (isNaN(prefix) || prefix < 0 || prefix > 32) return { ...ZEROED_SUBNET_INFO }

  const ipParts = parts[0]!.split('.').map(Number)
  if (ipParts.length !== 4 || ipParts.some(p => isNaN(p) || p < 0 || p > 255)) {
    return { ...ZEROED_SUBNET_INFO }
  }

  const numToIp = (n: number) =>
    `${(n >>> 24) & 255}.${(n >>> 16) & 255}.${(n >>> 8) & 255}.${n & 255}`

  const ipNum = ((ipParts[0]! << 24) | (ipParts[1]! << 16) | (ipParts[2]! << 8) | ipParts[3]!) >>> 0
  const maskNum = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0
  const networkNum = (ipNum & maskNum) >>> 0
  const broadcastNum = (networkNum | (~maskNum >>> 0)) >>> 0
  const totalHosts = Math.pow(2, 32 - prefix)
  const usableHosts = prefix <= 30 ? totalHosts - 2 : totalHosts

  return {
    network: numToIp(networkNum),
    broadcast: numToIp(broadcastNum),
    mask: numToIp(maskNum),
    totalHosts,
    usableHosts: Math.max(0, usableHosts),
    prefix,
  }
}

/**
 * Rough check for the form: hex groups and a length up to 128. The server decides whether the
 * prefix is valid and stores the canonical spelling.
 */
export function isIpv6PrefixText(value: string): boolean {
  const match = /^[0-9a-f:]{2,39}\/(0|[1-9]\d{0,2})$/i.exec(value)
  return !!match && Number(match[1]) <= 128
}

/** Fixed-width text of a canonical subnet, so text order is numeric order; IPv4 sorts before IPv6. */
function subnetSortKey(subnet: string): string {
  const [address = '', length = ''] = subnet.split('/')
  const suffix = length.padStart(3, '0')
  if (!address.includes(':')) return `4${address.split('.').map(part => part.padStart(3, '0')).join('')}${suffix}`
  const [head = '', tail] = address.split('::')
  const left = head ? head.split(':') : []
  const right = tail ? tail.split(':') : []
  const zeros = Array<string>(Math.max(0, 8 - left.length - right.length)).fill('0')
  return `6${[...left, ...zeros, ...right].map(group => group.padStart(4, '0')).join('')}${suffix}`
}

/** Orders subnets by address, then prefix length, with IPv4 before IPv6. */
export function compareSubnets(a: string, b: string): number {
  const [keyA, keyB] = [subnetSortKey(a), subnetSortKey(b)]
  return keyA < keyB ? -1 : keyA > keyB ? 1 : 0
}

/** Orders addresses numerically, with IPv4 before IPv6. */
export function compareAddresses(a: string, b: string): number {
  if (!a.includes(':') && !b.includes(':')) return ipToLong(a) - ipToLong(b)
  return compareSubnets(a, b)
}

/**
 * Abbreviates an end IP address when it shares leading octets with the start IP.
 * Example: abbreviateEndIp('10.0.1.1', '10.0.1.50') → '.50'
 */
export function abbreviateEndIp(startIp: string, endIp: string): string {
  const startParts = startIp.split('.')
  const endParts = endIp.split('.')
  let common = 0
  for (let i = 0; i < 4; i++) {
    if (startParts[i] === endParts[i]) common++
    else break
  }
  if (common >= 3) return '.' + endParts.slice(3).join('.')
  if (common >= 2) return '.' + endParts.slice(2).join('.')
  return endIp
}

/**
 * Returns the number of IP addresses in a range (inclusive).
 * Example: rangeIpCount('10.0.0.1', '10.0.0.10') → 10
 */
export function rangeIpCount(startIp: string, endIp: string): number {
  return ipToLong(endIp) - ipToLong(startIp) + 1
}

/**
 * Validates a dotted-decimal IPv4 address (rejects partial/octet-out-of-range input).
 */
export function isValidIPv4(ip: string): boolean {
  const parts = ip.split('.')
  if (parts.length !== 4) return false
  return parts.every((part) => {
    const num = Number(part)
    return Number.isInteger(num) && num >= 0 && num <= 255 && part === String(num)
  })
}

/**
 * Returns true when the IP falls within the given CIDR subnet.
 */
export function isIPInSubnet(ip: string, cidr: string): boolean {
  const [subnetIp, prefixStr] = cidr.split('/')
  if (!subnetIp || prefixStr === undefined) return false
  const prefix = Number(prefixStr)
  const mask = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0
  const network = (ipToLong(subnetIp) & mask) >>> 0
  return ((ipToLong(ip) & mask) >>> 0) === network
}

/**
 * Finds the first network whose subnet contains the given IP, or null.
 * Returns null for invalid IPs so partial input never matches.
 */
export function findNetworkForIP<T extends { id: string; subnet: string }>(
  ip: string,
  networks: T[]
): T | null {
  if (!isValidIPv4(ip)) return null
  for (const net of networks) {
    if (net.subnet && isIPInSubnet(ip, net.subnet)) return net
  }
  return null
}
