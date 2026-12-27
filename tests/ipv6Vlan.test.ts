import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { randomUUID } from 'node:crypto'
import type { PrismaClient } from '@prisma/client'

import { createTestPrisma, seedSite } from './testHelpers'
import { vlanRepository } from '../server/repositories/vlanRepository'

describe('VLAN delete with IPv6 networks', () => {
  let ctx: Awaited<ReturnType<typeof createTestPrisma>>
  let prisma: PrismaClient
  let site: string
  let vlan: string

  beforeAll(async () => {
    ctx = await createTestPrisma()
    prisma = ctx.prisma
    globalThis.__prismaTestClient = prisma
  })
  afterAll(async () => {
    globalThis.__prismaTestClient = undefined
    await ctx.cleanup()
  })
  beforeEach(async () => {
    await ctx.resetDb()
    site = (await seedSite(prisma)).id
    vlan = (await vlanRepository.create({ site_id: site, vlan_id: 10, name: 'v10', status: 'active', color: 'blue' } as never)).id
  })

  const seed = async (subnet: string, vlanId: string | null, address_family = 6) => {
    const id = randomUUID()
    const now = new Date().toISOString()
    await prisma.network.create({ data: { id, site_id: site, slug: id, name: `n-${subnet}`, vlan_id: vlanId, subnet, address_family, dns_servers: '[]', created_at: now, updated_at: now } })
    return id
  }
  const state = async () => ({ vlans: await prisma.vlan.findMany(), networks: await prisma.network.findMany({ orderBy: { id: 'asc' } }) })

  it('blocks preview and delete alike when an IPv6 prefix would be duplicated, and changes nothing', async () => {
    await seed('2001:db8:10::/64', null)
    const id = await seed('2001:db8:10::/64', vlan)
    const conflicts = [{ id, name: 'n-2001:db8:10::/64', subnet: '2001:db8:10::/64' }]
    const before = await state()

    expect((await vlanRepository.getDeleteImpact(vlan))?.conflicts).toEqual(conflicts)
    const blocked = { statusCode: 409, data: { code: 'VLAN_NETWORK_SUBNET_CONFLICT', conflicts } }
    await expect(vlanRepository.deleteGuarded(vlan)).rejects.toMatchObject(blocked)
    await expect(vlanRepository.delete(vlan)).rejects.toMatchObject(blocked)
    expect(await state()).toEqual(before)
  })

  it('untags IPv6 networks that do not collide, including an overlapping prefix', async () => {
    await seed('2001:db8:10::/64', null)
    const id = await seed('2001:db8:10::/65', vlan)
    const impact = await vlanRepository.getDeleteImpact(vlan)
    expect(impact?.conflicts).toEqual([])
    // The preview entry keeps the shipped fields.
    expect(impact?.networks).toEqual([{ id, name: 'n-2001:db8:10::/65', subnet: '2001:db8:10::/65', site_id: site }])
    expect((await vlanRepository.deleteGuarded(vlan)).kind).toBe('deleted')
    expect(await prisma.network.findUnique({ where: { id }, select: { vlan_id: true, address_family: true } })).toEqual({ vlan_id: null, address_family: 6 })
  })

  it('reports IPv4 and IPv6 blockers together', async () => {
    for (const [subnet, family] of [['192.0.2.0/24', 4], ['2001:db8:10::/64', 6]] as const) {
      await seed(subnet, null, family)
      await seed(subnet, vlan, family)
    }
    expect((await vlanRepository.getDeleteImpact(vlan))?.conflicts.map(c => c.subnet).sort()).toEqual(['192.0.2.0/24', '2001:db8:10::/64'])
  })
})
