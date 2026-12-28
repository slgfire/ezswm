import { switchRepository } from '../../repositories/switchRepository'
import { vlanRepository } from '../../repositories/vlanRepository'
import { networkRepository } from '../../repositories/networkRepository'
import { ipAllocationRepository } from '../../repositories/ipAllocationRepository'
import { ipRangeRepository } from '../../repositories/ipRangeRepository'
import { activityRepository } from '../../repositories/activityRepository'
import { dismissedWarningRepository } from '../../repositories/dismissedWarningRepository'
import { foldActivity } from '../../utils/foldActivity'
import { requireJwtAuth } from '../../utils/requireAdmin'
import { parseSubnet, ipToLong } from '../../utils/ipv4'
import { resolveSiteIdQuery } from '../../utils/resolveSiteParam'
import type { DashboardStats } from '../../../types/dashboard'

const ACTIVITY_ROWS = 5
// Entries read before folding; bounds how many repeated changes one row can stand for.
const ACTIVITY_WINDOW = 100

export default defineEventHandler(async (event): Promise<DashboardStats> => {
  const { userId } = requireJwtAuth(event)
  const query = getQuery(event)
  const siteId = await resolveSiteIdQuery(query.site_id as string | undefined)

  let switches = await switchRepository.list()
  let vlans = await vlanRepository.list()
  let networks = await networkRepository.list()
  const allocations = await ipAllocationRepository.list()
  const ranges = await ipRangeRepository.list()
  const recentActivity = siteId === null
    ? []
    : foldActivity((await activityRepository.list(ACTIVITY_WINDOW, 0, siteId)).entries, ACTIVITY_ROWS)

  if (siteId === null) {
    switches = []; vlans = []; networks = []
  } else if (siteId) {
    switches = switches.filter(s => s.site_id === siteId)
    vlans = vlans.filter(v => v.site_id === siteId)
    networks = networks.filter(n => n.site_id === siteId)
  }

  // Port status counts
  const switchPorts = switches.map((sw) => {
    const up = sw.ports.filter(p => p.status === 'up').length
    const down = sw.ports.filter(p => p.status === 'down').length
    return {
      id: sw.id,
      name: sw.name,
      role: sw.role ?? null,
      is_favorite: sw.is_favorite,
      up,
      down,
      disabled: sw.ports.length - up - down,
      total: sw.ports.length
    }
  })
  const sumPorts = (key: 'up' | 'down' | 'disabled') => switchPorts.reduce((sum, sw) => sum + sw[key], 0)

  // Network utilization (IPv4 only; IPv6 networks have none, but are counted as networks)
  const ipv4Networks = networks.filter(n => n.address_family !== 6)
  const vlanMap = new Map(vlans.map(v => [v.id, v]))
  const networkUtilization = ipv4Networks
    .filter(n => !n.exclude_from_utilization)
    .map(n => {
    const info = parseSubnet(n.subnet)
    const allocated = allocations.filter(a => a.network_id === n.id).length
    const networkRanges = ranges.filter(r => r.network_id === n.id)
    const percentage = info.usable_hosts > 0 ? Math.round((allocated / info.usable_hosts) * 100) : 0
    const vlan = n.vlan_id ? vlanMap.get(n.vlan_id) : null

    let dhcpIps = 0
    let reservedIps = 0
    for (const r of networkRanges) {
      const count = ipToLong(r.end_ip) - ipToLong(r.start_ip) + 1
      if (r.type === 'dhcp') dhcpIps += count
      else if (r.type === 'reserved') reservedIps += count
    }
    const dhcpPercent = info.usable_hosts > 0 ? Math.round((dhcpIps / info.usable_hosts) * 100) : 0
    const reservedPercent = info.usable_hosts > 0 ? Math.round((reservedIps / info.usable_hosts) * 100) : 0

    return {
      id: n.id,
      slug: n.slug,
      is_favorite: n.is_favorite,
      name: n.name,
      subnet: n.subnet,
      total_hosts: info.usable_hosts,
      allocated,
      ranges: networkRanges.length,
      percentage,
      dhcp_percent: dhcpPercent,
      reserved_percent: reservedPercent,
      vlan_color: vlan?.color || null,
      vlan_name: vlan?.name || null,
      vlan_id: vlan?.vlan_id || null
    }
    })

  // Orphan VLANs (no networks)
  const vlansWithNetworks = new Set(networks.filter(n => n.vlan_id).map(n => n.vlan_id))
  const orphanVlans = vlans.filter(v => !vlansWithNetworks.has(v.id))

  // High usage networks (>80%)
  const highUsageNetworks = networkUtilization.filter(n => n.percentage > 80)

  // Duplicate IPs
  // Same IP in different networks is valid; only repeats within one network count.
  const selectedNetworkIds = new Set(networks.map(n => n.id))
  const ipCounts = new Map<string, { ip: string, count: number }>()
  for (const a of allocations) {
    if (!selectedNetworkIds.has(a.network_id)) continue
    const key = `${a.network_id}\u0000${a.ip_address}`
    const entry = ipCounts.get(key) ?? { ip: a.ip_address, count: 0 }
    entry.count++
    ipCounts.set(key, entry)
  }
  const duplicateIps = [...new Set([...ipCounts.values()].filter(e => e.count > 1).map(e => e.ip))]

  await dismissedWarningRepository.pruneResolved({
    high_usage: { active: new Set(highUsageNetworks.map(n => n.id)), evaluated: siteId === undefined ? undefined : selectedNetworkIds },
    orphan_vlan: { active: new Set(orphanVlans.map(v => v.id)), evaluated: siteId === undefined ? undefined : new Set(vlans.map(v => v.id)) }
  })

  return {
    counts: {
      switches: switches.length,
      vlans: vlans.length,
      networks: networks.length,
      allocations: allocations.filter(a => selectedNetworkIds.has(a.network_id)).length,
      addresses: ipv4Networks.reduce((sum, n) => sum + parseSubnet(n.subnet).usable_hosts, 0)
    },
    portStatus: { up: sumPorts('up'), down: sumPorts('down'), disabled: sumPorts('disabled') },
    switchPorts,
    networkUtilization,
    orphanVlans: orphanVlans.map(v => ({ id: v.id, vlan_id: v.vlan_id, name: v.name })),
    highUsageNetworks,
    duplicateIps,
    dismissedWarnings: await dismissedWarningRepository.listForUser(userId),
    untrackedFavorites: networks.filter(n => n.is_favorite && n.exclude_from_utilization)
      .map(n => ({ id: n.id, slug: n.slug, name: n.name, subnet: n.subnet })),
    recentActivity
  }
})
