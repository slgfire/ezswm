import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { randomUUID } from 'node:crypto'
import type { PrismaClient } from '@prisma/client'

import { createTestPrisma, seedSite, seedNetwork } from './testHelpers'
import { findNetworkConflict } from '../server/utils/networkConflicts'
import { ipAllocationRepository } from '../server/repositories/ipAllocationRepository'
import { switchRepository } from '../server/repositories/switchRepository'
import dashboardStats from '../server/api/dashboard/stats.get'

// Paired fixtures: the same IPv4 scenario without and with a same-site IPv6 ::/0 network.
// IPv4 results must be equal. Red until the T011-T014 family guards exist (T009 adds the column);
// the seed helper also works before T009 (inserts without address_family) so the pre-fix IPv4 math is reached.

const now = () => new Date().toISOString()

describe('pure networkConflicts', () => {
  const v4dups = [
    { id: 'a', name: 'A', site_id: 's1', vlan_id: null, subnet: '10.0.0.0/24' },
    { id: 'b', name: 'B', site_id: 's1', vlan_id: null, subnet: '10.0.0.7/24' }
  ]
  const v6Default = { id: 'z', name: 'Z', site_id: 's1', vlan_id: null, subnet: '::/0', address_family: 6 }

  it('control: IPv4 duplicates are reported', () => {
    expect(findNetworkConflict(v4dups)).toMatch(/duplicates/)
  })

  it('same-site ::/0 does not change the IPv4 result (conflict and no-conflict fixtures)', () => {
    expect(findNetworkConflict([...v4dups, v6Default])).toBe(findNetworkConflict(v4dups))
    const clean = v4dups.slice(0, 1)
    expect(findNetworkConflict([...clean, v6Default])).toBeNull()
    expect(findNetworkConflict([v6Default, { ...v6Default, id: 'z2' }])).toBeNull()
  })

  it('skips rows marked address_family 6 even when their text would look like an IPv4 duplicate', () => {
    // Synthetic row: proves the skip is by family marker (T011), not only by isValidCIDR.
    const marked = { id: 'm', name: 'M', site_id: 's1', vlan_id: null, subnet: '10.0.0.0/24', address_family: 6 }
    expect(findNetworkConflict([v4dups[0]!, marked])).toBeNull()
  })
})

describe('IPv4 results with and without a same-site IPv6 ::/0 network', () => {
  let prisma: PrismaClient
  let resetDb: () => Promise<void>
  let cleanup: () => Promise<void>
  let hasFamilyColumn = false

  beforeAll(async () => {
    const ctx = await createTestPrisma()
    prisma = ctx.prisma
    resetDb = ctx.resetDb
    cleanup = ctx.cleanup
    globalThis.__prismaTestClient = prisma
    const cols = await prisma.$queryRawUnsafe<Array<{ name: string }>>('PRAGMA table_info(Network)')
    hasFamilyColumn = cols.some(c => c.name === 'address_family')
  })
  afterAll(async () => {
    globalThis.__prismaTestClient = undefined
    await cleanup()
  })
  beforeEach(async () => {
    await resetDb()
  })

  // Raw insert: works with and without the T009 column.
  async function seedV6Default(siteId: string): Promise<string> {
    const id = randomUUID()
    const cols = ['id', 'site_id', 'slug', 'name', 'vlan_id', 'subnet', 'dns_servers', 'is_favorite', 'exclude_from_utilization', 'created_at', 'updated_at']
    const vals: unknown[] = [id, siteId, `v6-${id.slice(0, 6)}`, 'V6 default', null, '::/0', '[]', 0, 0, now(), now()]
    if (hasFamilyColumn) { cols.push('address_family'); vals.push(6) }
    await prisma.$executeRawUnsafe(
      `INSERT INTO Network (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`, ...vals)
    return id
  }

  const seedAlloc = (network_id: string, ip: string, extra: Record<string, unknown> = {}) =>
    prisma.ipAllocation.create({
      data: { id: randomUUID(), network_id, ip_address: ip, status: 'active', created_at: now(), updated_at: now(), ...extra }
    })

  async function paired<T>(scenario: (siteId: string, withV6: boolean, v6Id: string | null) => Promise<T>): Promise<{ without: T, withV6: T }> {
    const out: Partial<{ without: T, withV6: T }> = {}
    for (const withV6 of [false, true]) {
      await resetDb()
      const siteId = (await seedSite(prisma, { slug: 'hq' })).id
      const v6Id = withV6 ? await seedV6Default(siteId) : null
      out[withV6 ? 'withV6' : 'without'] = await scenario(siteId, withV6, v6Id)
    }
    return out as { without: T, withV6: T }
  }

  it('allocation move candidates are the same IPv4 networks only', async () => {
    const { without, withV6 } = await paired(async (siteId) => {
      const a = await seedNetwork(prisma, { site_id: siteId, name: 'A', subnet: '10.1.0.0/24' })
      await seedNetwork(prisma, { site_id: siteId, name: 'B', subnet: '10.2.0.0/24' })
      const alloc = await seedAlloc(a.id, '10.1.0.5')
      const probe = async (ip: string) => {
        try {
          await ipAllocationRepository.update(alloc.id, { ip_address: ip } as never)
          return { ok: true }
        } catch (e) {
          const err = e as { statusCode?: number, message?: string, data?: { code?: string, candidates?: Array<{ name: string, subnet: string }> } }
          return {
            status: err.statusCode,
            code: err.data?.code ?? null,
            message: err.statusCode === 400 ? err.message : null,
            candidates: err.data?.candidates?.map(c => `${c.name}:${c.subnet}`).sort() ?? null
          }
        }
      }
      return { inOther: await probe('10.2.0.9'), nowhere: await probe('10.9.0.5') }
    })
    // positive control: baseline really finds the other IPv4 network
    expect(without.inOther).toMatchObject({ status: 409, code: 'IP_NETWORK_MOVE_REQUIRED', candidates: ['B:10.2.0.0/24'] })
    expect(without.nowhere).toMatchObject({ status: 400 })
    expect(withV6).toEqual(without)
  })

  it('switch management IP: match and marker cleanup stay IPv4-only, IPv6 untouched', async () => {
    const run = async (siteId: string, withV6: boolean, v6Id: string | null) => {
      const net = await seedNetwork(prisma, { site_id: siteId, name: 'Mgmt', subnet: '10.20.0.0/24' })
      let v6Marker: { id: string } | null = null
      if (withV6) {
        // Synthetic marker-shaped row under the IPv6 network; cleanup must never remove IPv6 rows.
        v6Marker = await seedAlloc(v6Id!, '10.20.0.5', { description: 'Management IP for switch: sw', hostname: 'sw', device_type: 'switch' })
      }
      const sw = await switchRepository.create({ site_id: siteId, name: 'sw', management_ip: '10.20.0.5', tags: [], configured_vlans: [] } as never)
      const v4Rows = async () => (await prisma.ipAllocation.findMany({ where: { network_id: net.id }, orderBy: { ip_address: 'asc' } }))
        .map(a => `${a.ip_address}|${a.hostname}|${a.device_type}`)
      const afterCreate = await v4Rows()
      await switchRepository.update(sw.id, { management_ip: '10.20.0.6' })
      const afterMove = await v4Rows()
      const v6Rows = v6Id ? await prisma.ipAllocation.count({ where: { network_id: v6Id } }) : 0
      const v6MarkerKept = v6Marker ? (await prisma.ipAllocation.findUnique({ where: { id: v6Marker.id } })) !== null : null
      return { afterCreate, afterMove, v6Rows, v6MarkerKept }
    }
    const { without, withV6 } = await paired(run)
    // positive controls: IPv4 marker created, then old one removed and new one created
    expect(without.afterCreate).toEqual(['10.20.0.5|sw|switch'])
    expect(without.afterMove).toEqual(['10.20.0.6|sw|switch'])
    expect(withV6.afterCreate).toEqual(without.afterCreate)
    expect(withV6.afterMove).toEqual(without.afterMove)
    // nothing created in or removed from the IPv6 network
    expect(withV6.v6Rows).toBe(1)
    expect(withV6.v6MarkerKept).toBe(true)
  })

  it('dashboard: counts include IPv6, IPv4 utilization is unchanged', async () => {
    const { without, withV6 } = await paired(async (siteId, hasV6, v6Id) => {
      const a = await seedNetwork(prisma, { site_id: siteId, name: 'A', subnet: '10.0.0.0/29' })
      await seedAlloc(a.id, '10.0.0.2')
      await seedAlloc(a.id, '10.0.0.3')
      if (hasV6) await seedAlloc(v6Id!, '2001:db8::5')
      const s = await dashboardStats({ query: { site_id: siteId }, context: { auth: { userId: 'test-user', role: 'admin', authType: 'jwt' } } } as never) as {
        counts: { networks: number, allocations: number }
        networkUtilization: Array<{ name: string, subnet: string, total_hosts: number, allocated: number, percentage: number }>
        highUsageNetworks: Array<{ name: string }>
      }
      return {
        counts: s.counts,
        util: s.networkUtilization.map(n => `${n.name}|${n.subnet}|${n.total_hosts}|${n.allocated}|${n.percentage}`),
        high: s.highUsageNetworks.map(n => n.name)
      }
    })
    expect(without.counts).toMatchObject({ networks: 1, allocations: 2 })
    expect(without.util).toEqual(['A|10.0.0.0/29|6|2|33'])
    expect(withV6.counts).toMatchObject({ networks: 2, allocations: 3 })
    expect(withV6.util).toEqual(without.util)
    expect(withV6.high).toEqual(without.high)
  })
})
