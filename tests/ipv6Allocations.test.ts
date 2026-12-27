import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { PrismaClient } from '@prisma/client'

import { createTestPrisma, seedSite } from './testHelpers'
import { asCookie, dispatch, installH3Globals, resetOidcRuntime, seedLocalUser, setOidcRuntime, tokenFor } from './helpers/h3Harness'
import { networkRepository } from '../server/repositories/networkRepository'
import { ipAllocationRepository } from '../server/repositories/ipAllocationRepository'

type Body = Record<string, unknown>

describe('IPv6 allocations (routes and repository)', () => {
  let ctx: Awaited<ReturnType<typeof createTestPrisma>>
  let prisma: PrismaClient
  let site: string
  let v6: string
  let v4: string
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
  const mkNet = async (subnet: string, siteId = site) =>
    (await networkRepository.create({ site_id: siteId, name: subnet, subnet, dns_servers: [] })).id
  beforeEach(async () => {
    await ctx.resetDb()
    site = (await seedSite(prisma)).id
    v6 = await mkNet('2001:db8:10::/64')
    v4 = await mkNet('192.0.2.0/24')
    admin = asCookie(tokenFor(await seedLocalUser(prisma, { username: 'admin' })))
    viewer = asCookie(tokenFor(await seedLocalUser(prisma, { username: 'viewer', role: 'viewer' })))
  })

  const post = (network: string, body: Body, cookies = admin) =>
    dispatch({ method: 'POST', path: `/api/networks/${network}/allocations`, cookies, body })
  const put = (network: string, id: string, body: Body, cookies = admin) =>
    dispatch({ method: 'PUT', path: `/api/networks/${network}/allocations/${id}`, cookies, body })
  const list = async (network: string, cookies = admin) => {
    const res = await dispatch({ path: `/api/networks/${network}/allocations`, cookies })
    expect(res.status).toBe(200)
    const body = res.body as { data?: Body[] } | Body[]
    return Array.isArray(body) ? body : body.data!
  }
  const create = async (network: string, body: Body) => {
    const res = await post(network, body)
    expect(res.status, res.error?.message).toBe(201)
    return res.body as Body & { id: string }
  }
  const state = async () => ({
    allocations: await prisma.ipAllocation.findMany({ orderBy: { id: 'asc' } }),
    activity: await prisma.activityEntry.count()
  })
  const expectRefused = async (request: () => ReturnType<typeof dispatch>, status: number, code?: string, message?: string) => {
    const before = await state()
    const res = await request()
    expect(res.status, res.error?.message).toBe(status)
    if (code) expect(res.error?.data).toMatchObject({ code })
    if (message) expect(res.error?.message).toBe(message)
    expect(await state()).toEqual(before)
  }

  describe('create', () => {
    it('saves a canonical address with the descriptive fields and lists it once', async () => {
      const created = await create(v6, {
        ip_address: '2001:0DB8:0010:0000:0000:0000:0000:0011',
        hostname: 'pilot-host', mac_address: '00:11:22:33:44:55', device_type: 'server', description: 'Pilot', status: 'reserved'
      })
      expect(created).toMatchObject({ ip_address: '2001:db8:10::11', network_id: v6 })
      const rows = await list(v6, viewer)
      expect(rows).toHaveLength(1)
      expect(rows[0]).toMatchObject({
        ip_address: '2001:db8:10::11', hostname: 'pilot-host', mac_address: '00:11:22:33:44:55',
        device_type: 'server', description: 'Pilot', status: 'reserved'
      })
    })

    it('logs the canonical address', async () => {
      const created = await create(v6, { ip_address: '2001:DB8:10::A' })
      const entry = await prisma.activityEntry.findFirst({ where: { entity_id: created.id } })
      expect(entry).toMatchObject({ action: 'create', entity_type: 'ip_allocation', entity_name: '2001:db8:10::a' })
    })

    it.each(['2001:db8:10::10', '2001:0db8:0010:0000:0000:0000:0000:0010', '2001:DB8:10::10'])(
      'rejects %s as a duplicate of the same address', async (ip_address) => {
        await create(v6, { ip_address: '2001:db8:10::10' })
        await expectRefused(() => post(v6, { ip_address }), 409, 'IP_ALLOCATION_CONFLICT')
      })

    it('accepts the same address in an overlapping network', async () => {
      const other = await mkNet('2001:db8:10::/65')
      await create(v6, { ip_address: '2001:db8:10::10' })
      await create(other, { ip_address: '2001:db8:10::10' })
      expect(await prisma.ipAllocation.count()).toBe(2)
    })

    it('accepts the first and last address and the only address of a /128', async () => {
      await create(v6, { ip_address: '2001:db8:10::' })
      await create(v6, { ip_address: '2001:db8:10::ffff:ffff:ffff:ffff' })
      const host = await mkNet('2001:db8:30::5/128')
      await create(host, { ip_address: '2001:db8:30::5' })
      await expectRefused(() => post(host, { ip_address: '2001:db8:30::6' }), 400, 'ADDRESS_OUTSIDE_NETWORK')
    })

    it('stores exactly one row for ten concurrent creates', async () => {
      const results = await Promise.all(Array.from({ length: 10 }, (_, i) =>
        post(v6, { ip_address: i % 2 ? '2001:db8:10::77' : '2001:DB8:10:0::0077' })))
      expect(results.map(r => r.status).sort()).toEqual([201, ...Array(9).fill(409)])
      expect(await prisma.ipAllocation.count({ where: { network_id: v6 } })).toBe(1)
    })

    it('rejects an invalid MAC address and an unknown device type like IPv4', async () => {
      await expectRefused(() => post(v6, { ip_address: '2001:db8:10::1', mac_address: 'nope' }), 400)
      await expectRefused(() => post(v6, { ip_address: '2001:db8:10::1', device_type: crypto.randomUUID() }), 400)
    })

    it('refuses a viewer', async () => {
      await expectRefused(() => post(v6, { ip_address: '2001:db8:10::1' }, viewer), 403)
    })

    it('refuses callers without the manual intent', async () => {
      const before = await state()
      await expect(ipAllocationRepository.create(v6, { ip_address: '2001:db8:10::1', status: 'active' }))
        .rejects.toMatchObject({ statusCode: 400, data: { code: 'IPV6_NOT_SUPPORTED' } })
      expect(await state()).toEqual(before)
    })

    it('survives reopening the database', async () => {
      await create(v6, { ip_address: '2001:db8:10::11', hostname: 'pilot-host' })
      const [{ file }] = await prisma.$queryRawUnsafe<Array<{ file: string }>>('PRAGMA database_list') as [{ file: string }]
      const reopened = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: `file:${file}` }) })
      try {
        expect(await reopened.ipAllocation.findMany()).toMatchObject([{ ip_address: '2001:db8:10::11', hostname: 'pilot-host' }])
      } finally {
        await reopened.$disconnect()
      }
    })
  })

  describe('update', () => {
    it('changes the descriptive fields', async () => {
      const row = await create(v6, { ip_address: '2001:db8:10::10', hostname: 'a' })
      const body = { hostname: 'b', mac_address: '00:11:22:33:44:55', device_type: 'server', description: 'd', status: 'inactive' }
      const res = await put(v6, row.id, body)
      expect(res.status, res.error?.message).toBe(200)
      expect(res.body).toMatchObject({ ...body, ip_address: '2001:db8:10::10', network_id: v6 })
      const cleared = await put(v6, row.id, { hostname: null })
      expect(cleared.status).toBe(200)
      expect((await prisma.ipAllocation.findUnique({ where: { id: row.id } }))!.hostname).toBeNull()
      await expectRefused(() => put(v6, row.id, { hostname: 'c' }, viewer), 403)
    })

    it('rejects address and network in the body, even unchanged', async () => {
      const other = await mkNet('2001:db8:10::/65')
      const row = await create(v6, { ip_address: '2001:db8:10::10' })
      for (const body of [
        { ip_address: '2001:db8:10::11' }, { ip_address: '2001:db8:10::10' }, { network_id: other }, { network_id: v6 },
        { network_id: v4 }, { network_id: v4, ip_address: '192.0.2.9' }, { ip_address: '192.0.2.9' }
      ]) {
        await expectRefused(() => put(v6, row.id, { hostname: 'x', ...body }), 400, 'IPV6_NOT_SUPPORTED')
      }
    })

    it('rejects moving an IPv4 allocation to IPv6, the target network first', async () => {
      const row = await create(v4, { ip_address: '192.0.2.10' })
      await expectRefused(() => put(v4, row.id, { ip_address: '2001:db8:10::9' }), 400, 'ADDRESS_FAMILY_MISMATCH')
      await expectRefused(() => put(v4, row.id, { network_id: v4, ip_address: '2001:db8:10::9' }), 400, 'ADDRESS_FAMILY_MISMATCH')
      await expectRefused(() => put(v4, row.id, { network_id: v6 }), 400, 'IPV6_NOT_SUPPORTED')
      await expectRefused(() => put(v4, row.id, { network_id: v6, ip_address: '2001:db8:10::9' }), 400, 'IPV6_NOT_SUPPORTED')
    })

    it('refuses callers without the manual intent', async () => {
      const row = await create(v6, { ip_address: '2001:db8:10::10' })
      await expect(ipAllocationRepository.update(row.id, { hostname: 'x' }))
        .rejects.toMatchObject({ statusCode: 400, data: { code: 'IPV6_NOT_SUPPORTED' } })
    })

    it('keeps IPv4 identity edits and moves', async () => {
      const wide = await mkNet('192.0.0.0/16')
      const row = await create(v4, { ip_address: '192.0.2.10' })
      expect((await put(v4, row.id, { ip_address: '192.0.2.11' })).status).toBe(200)
      const moved = await put(v4, row.id, { network_id: wide, ip_address: '192.0.2.12' })
      expect(moved.body).toMatchObject({ network_id: wide, ip_address: '192.0.2.12' })
    })
  })

  it('deletes an IPv6 allocation', async () => {
    const row = await create(v6, { ip_address: '2001:db8:10::10' })
    const res = await dispatch({ method: 'DELETE', path: `/api/networks/${v6}/allocations/${row.id}`, cookies: admin })
    expect(res.status).toBe(204)
    expect(await prisma.ipAllocation.count()).toBe(0)
  })

  it('keeps the IPv4 messages', async () => {
    await expectRefused(() => post(v4, { ip_address: '192.0.2.256' }), 400, undefined, 'Invalid IP address')
    await expectRefused(() => post(v4, { ip_address: '192.0.2.10:80' }), 400, undefined, 'Invalid IP address')
    await create(v4, { ip_address: '192.0.2.10' })
    const duplicate = await post(v4, { ip_address: '192.0.2.10' })
    expect(duplicate).toMatchObject({ status: 409, error: { message: 'IP address 192.0.2.10 is already allocated' } })
    expect(duplicate.error?.data).toBeUndefined()
  })
})
