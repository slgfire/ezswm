import type { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { ipAllocationRepository } from '../../server/repositories/ipAllocationRepository'
import { networkRepository } from '../../server/repositories/networkRepository'
import { createTestPrisma, seedSite } from '../testHelpers'
import { asCookie, dispatch, installH3Globals, resetOidcRuntime, seedLocalUser, setOidcRuntime, tokenFor } from './h3Harness'

const HASH = bcrypt.hashSync('ipv6-fixture-password', 4)

/** Database, admin session and seed helpers shared by the IPv6 export, import and backup suites. */
export async function createIpv6Context() {
  installH3Globals()
  const ctx = await createTestPrisma()
  const prisma: PrismaClient = ctx.prisma
  globalThis.__prismaTestClient = prisma
  setOidcRuntime({})
  let cookies: Record<string, string> = {}
  const self = {
    prisma,
    site: '',
    async reset() {
      await ctx.resetDb()
      self.site = (await seedSite(prisma)).id
      cookies = asCookie(tokenFor(await seedLocalUser(prisma, { username: 'admin', passwordHash: HASH })))
    },
    async cleanup() {
      resetOidcRuntime()
      globalThis.__prismaTestClient = undefined
      await ctx.cleanup()
    },
    request: (method: string, path: string, body?: unknown) => dispatch({ method, path, cookies, body }),
    network: async (subnet: string, extra: Record<string, unknown> = {}) =>
      (await networkRepository.create({ site_id: self.site, name: subnet, subnet, dns_servers: [], ...extra } as never)).id,
    allocation: async (networkId: string, ip_address: string) =>
      (await ipAllocationRepository.create(networkId, { ip_address, status: 'active' }, { manualIpv6: true })).id,
    /** Everything a rejected request must leave alone. */
    state: async () => ({
      sites: await prisma.site.findMany({ orderBy: { id: 'asc' } }),
      vlans: await prisma.vlan.findMany({ orderBy: { id: 'asc' } }),
      networks: await prisma.network.findMany({ orderBy: { id: 'asc' } }),
      allocations: await prisma.ipAllocation.findMany({ orderBy: { id: 'asc' } }),
      ranges: await prisma.ipRange.findMany({ orderBy: { id: 'asc' } }),
      activity: await prisma.activityEntry.findMany({ orderBy: { id: 'asc' } })
    })
  }
  return self
}
