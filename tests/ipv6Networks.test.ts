import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { PrismaClient } from '@prisma/client'

import { createTestPrisma, seedSite } from './testHelpers'
import { asCookie, dispatch, installH3Globals, resetOidcRuntime, seedLocalUser, setOidcRuntime, tokenFor } from './helpers/h3Harness'
import { networkRepository } from '../server/repositories/networkRepository'
import { vlanRepository } from '../server/repositories/vlanRepository'

type Body = Record<string, unknown>

describe('IPv6 networks (routes and repository)', () => {
  let ctx: Awaited<ReturnType<typeof createTestPrisma>>
  let prisma: PrismaClient
  let site: string
  let otherSite: string
  let admin: Record<string, string>
  let viewer: Record<string, string>

  beforeAll(async () => {
    installH3Globals()
    ctx = await createTestPrisma()
    prisma = ctx.prisma
    globalThis.__prismaTestClient = prisma
    setOidcRuntime({})
  })
  afterAll(async () => {
    resetOidcRuntime()
    globalThis.__prismaTestClient = undefined
    await ctx.cleanup()
  })
  beforeEach(async () => {
    await ctx.resetDb()
    site = (await seedSite(prisma)).id
    otherSite = (await seedSite(prisma)).id
    admin = asCookie(tokenFor(await seedLocalUser(prisma, { username: 'admin' })))
    viewer = asCookie(tokenFor(await seedLocalUser(prisma, { username: 'viewer', role: 'viewer' })))
  })

  const post = (body: Body, cookies: Record<string, string> = admin) =>
    dispatch({ method: 'POST', path: '/api/networks', cookies, body: { site_id: site, name: 'Lab v6', ...body } })
  const put = (id: string, body: Body, cookies: Record<string, string> = admin) =>
    dispatch({ method: 'PUT', path: `/api/networks/${id}`, cookies, body })
  const get = (id: string, cookies: Record<string, string> = admin) =>
    dispatch({ path: `/api/networks/${id}`, cookies })
  const create = async (body: Body) => {
    const res = await post(body)
    expect(res.status, res.error?.message).toBe(201)
    return res.body as Body & { id: string }
  }
  const mkVlan = (siteId: string, tag: number) => vlanRepository.create({
    site_id: siteId, vlan_id: tag, name: `v${tag}`, status: 'active', color: `c${siteId}${tag}`
  } as never)
  const state = async () => ({
    networks: await prisma.network.findMany({ orderBy: { id: 'asc' } }),
    activity: await prisma.activityEntry.count()
  })
  /** The request is refused as given and neither a network nor an activity row changes. */
  const expectRefused = async (request: () => ReturnType<typeof dispatch>, status: number, code?: string) => {
    const before = await state()
    const res = await request()
    expect(res.status).toBe(status)
    if (code) expect(res.error?.data).toMatchObject({ code })
    expect(await state()).toEqual(before)
  }

  describe('create and read', () => {
    it('stores an untagged and a VLAN-scoped prefix and returns them in list and detail', async () => {
      const vlan = await mkVlan(site, 20)
      const plain = await create({ subnet: '2001:db8:10::/64' })
      const tagged = await create({ subnet: '2001:db8:20::/64', vlan_id: vlan.id })
      expect(plain).toMatchObject({ site_id: site, subnet: '2001:db8:10::/64', address_family: 6 })
      expect(plain.vlan_id).toBeUndefined()
      expect(tagged).toMatchObject({ site_id: site, vlan_id: vlan.id, subnet: '2001:db8:20::/64', address_family: 6 })

      const list = await dispatch({ path: `/api/networks?site_id=${site}`, cookies: viewer })
      expect((list.body as { data: Body[] }).data.map(n => n.subnet).sort()).toEqual(['2001:db8:10::/64', '2001:db8:20::/64'])
      expect((await get(tagged.id, viewer)).body).toEqual(tagged)
    })

    it('keeps prefix and scope after the database is reopened', async () => {
      const vlan = await mkVlan(site, 20)
      const created = await create({ subnet: '2001:db8:20::/64', vlan_id: vlan.id })
      const [main] = await prisma.$queryRawUnsafe<Array<{ file: string }>>('PRAGMA database_list')
      const reopened = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: `file:${main!.file}` }) })
      globalThis.__prismaTestClient = reopened
      try {
        expect((await get(created.id)).body).toEqual(created)
      } finally {
        globalThis.__prismaTestClient = prisma
        await reopened.$disconnect()
      }
    })

    it.each([
      ['2001:db8:10::5/64', '2001:db8:10::/64'],
      ['2001:0DB8:0010:0000:0000:0000:0000:0000/64', '2001:db8:10::/64'],
      ['::/0', '::/0'],
      ['2001:db8:10::20/128', '2001:db8:10::20/128'],
      ['2001:0db8:1111:2222:3333:4444:5555:6666/128', '2001:db8:1111:2222:3333:4444:5555:6666/128']
    ])('accepts %s as %s', async (input, stored) => {
      expect((await create({ subnet: input })).subnet).toBe(stored)
      expect(await prisma.network.findMany({ select: { subnet: true, address_family: true } })).toEqual([{ subnet: stored, address_family: 6 }])
    })

    it('ignores a client address_family and omits the field on IPv4 networks', async () => {
      expect(await create({ subnet: '2001:db8:10::/64', address_family: 4 })).toMatchObject({ address_family: 6 })
      const v4 = await create({ subnet: '192.0.2.0/24', address_family: 6 })
      expect(v4).not.toHaveProperty('address_family')
      expect((await get(v4.id)).body).not.toHaveProperty('address_family')
      expect(await prisma.network.findUnique({ where: { id: v4.id }, select: { address_family: true } })).toEqual({ address_family: 4 })
    })
  })

  describe('uniqueness', () => {
    it.each(['2001:db8:10::/64', '2001:0db8:0010:0000:0000:0000:0000:0000/64', '2001:DB8:10::5/64'])('rejects %s as a duplicate in the same scope', async (subnet) => {
      const vlan = await mkVlan(site, 20)
      await create({ subnet: '2001:db8:10::/64', name: 'First' })
      await create({ subnet: '2001:db8:10::/64', vlan_id: vlan.id })
      await expectRefused(() => post({ subnet }), 409, 'NETWORK_SUBNET_CONFLICT')
      await expectRefused(() => post({ subnet, vlan_id: vlan.id }), 409, 'NETWORK_SUBNET_CONFLICT')
      expect((await post({ subnet })).error?.message).toContain('First')
    })

    it('accepts a distinct overlapping prefix and the same prefix in another VLAN or site', async () => {
      await create({ subnet: '2001:db8:10::/64' })
      await create({ subnet: '2001:db8:10::/65' })
      await create({ subnet: '2001:db8:10::/64', vlan_id: (await mkVlan(site, 20)).id })
      await create({ subnet: '2001:db8:10::/64', site_id: otherSite })
      expect(await prisma.network.count()).toBe(4)
    })

    it('stores one of several concurrent duplicates and answers 409 to the rest', async () => {
      const results = await Promise.all(Array.from({ length: 10 }, () => post({ subnet: '2001:db8:10::/64' })))
      expect(results.map(r => r.status).sort()).toEqual([201, ...Array<number>(9).fill(409)])
      for (const r of results.filter(r => r.status === 409)) expect(r.error?.data).toMatchObject({ code: 'NETWORK_SUBNET_CONFLICT' })
      expect(await prisma.network.count()).toBe(1)
    })
  })

  describe('rejected input changes nothing', () => {
    it.each([
      '2001:db8::/129', '2001:db8::g1/64', '2001:db8::/-1', '2001:db8:::1/64', '2001:db8::/064', '2001:db8::',
      'fe80::1%eth0/64', '::ffff:192.0.2.1/96', '[2001:db8::1]/64', ' 2001:db8::/64', '2001:db8:: /64',
      '02001:0db8:1111:2222:3333:4444:5555:6666/128', `${'2001:db8:'.repeat(200)}/64`
    ])('invalid prefix %s', async (subnet) => {
      await create({ subnet: '2001:db8:10::/64' })
      await expectRefused(() => post({ subnet }), 400, 'IPV6_INVALID_PREFIX')
    })

    it('gateway or DNS servers', async () => {
      await expectRefused(() => post({ subnet: '2001:db8:10::/64', gateway: '2001:db8:10::1' }), 400, 'IPV6_NOT_SUPPORTED')
      await expectRefused(() => post({ subnet: '2001:db8:10::/64', dns_servers: ['192.0.2.53'] }), 400, 'IPV6_NOT_SUPPORTED')
      await create({ subnet: '2001:db8:10::/64', gateway: '', dns_servers: [] })
    })

    it('a VLAN of another site or an unknown VLAN', async () => {
      const foreign = await mkVlan(otherSite, 20)
      await expectRefused(() => post({ subnet: '2001:db8:10::/64', vlan_id: foreign.id }), 400)
      await expectRefused(() => post({ subnet: '2001:db8:10::/64', vlan_id: 'missing' }), 400)
    })

    it('viewer 403 and unauthenticated 401', async () => {
      const { id } = await create({ subnet: '2001:db8:10::/64' })
      await expectRefused(() => post({ subnet: '2001:db8:11::/64' }, viewer), 403)
      await expectRefused(() => put(id, { name: 'x' }, viewer), 403)
      await expectRefused(() => post({ subnet: '2001:db8:11::/64' }, {}), 401)
      expect((await get(id, {})).status).toBe(401)
    })
  })

  describe('edit', () => {
    it('changes descriptive fields only', async () => {
      const { id } = await create({ subnet: '2001:db8:10::/64' })
      const res = await put(id, { name: 'Renamed', description: 'text', is_favorite: true, exclude_from_utilization: true })
      expect(res.status, res.error?.message).toBe(200)
      expect(res.body).toMatchObject({ name: 'Renamed', description: 'text', is_favorite: true, exclude_from_utilization: true, subnet: '2001:db8:10::/64', address_family: 6 })
    })

    it('refuses prefix, scope, gateway and DNS, even unchanged or empty', async () => {
      const { id } = await create({ subnet: '2001:db8:10::/64' })
      for (const body of [{ subnet: '2001:db8:10::/64' }, { site_id: site }, { vlan_id: null }, { gateway: null }, { dns_servers: [] }]) {
        await expectRefused(() => put(id, { name: 'Renamed', ...body }), 400, 'IPV6_NOT_SUPPORTED')
      }
    })

    it('does not turn an IPv4 network into an IPv6 one', async () => {
      const { id } = await create({ subnet: '192.0.2.0/24' })
      await expectRefused(() => put(id, { subnet: '2001:db8:10::/64' }), 400)
      await expect(networkRepository.update(id, { subnet: '2001:db8:10::/64' })).rejects.toMatchObject({ message: 'Invalid CIDR notation' })
    })
  })
})
