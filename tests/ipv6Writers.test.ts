import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { PrismaClient } from '@prisma/client'

import { createTestPrisma, seedSite } from './testHelpers'
import { asCookie, dispatch, installH3Globals, resetOidcRuntime, seedLocalUser, setOidcRuntime, tokenFor } from './helpers/h3Harness'
import { IPV6_ADDRESS_TEXTS, IPV6_PREFIX_TEXTS, MALFORMED_IPV4_ADDRESS_TEXTS, MALFORMED_IPV4_PREFIX_TEXTS } from './fixtures/ipv6Markers'
import { runJsonToPrismaMigration } from '../server/migrations/jsonToPrisma'
import { activityRepository } from '../server/repositories/activityRepository'
import { activityUndoRepository } from '../server/repositories/activityUndoRepository'
import { ipAllocationRepository } from '../server/repositories/ipAllocationRepository'
import { networkRepository } from '../server/repositories/networkRepository'
import { siteRepository } from '../server/repositories/siteRepository'
import { vlanRepository } from '../server/repositories/vlanRepository'
import { recoverArchivedAllocations } from '../server/utils/recoverArchivedAllocations'

type Body = Record<string, unknown>
const NOW = '2026-01-01T00:00:00Z'

describe('non-manual writers and IPv4-only readers refuse IPv6', () => {
  let ctx: Awaited<ReturnType<typeof createTestPrisma>>
  let prisma: PrismaClient
  let site: string
  let v6: string
  let v4: string
  let cookies: Record<string, string>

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
  const mkNet = async (subnet: string, extra: Body = {}) =>
    (await networkRepository.create({ site_id: site, name: subnet, subnet, dns_servers: [], ...extra } as never)).id
  beforeEach(async () => {
    await ctx.resetDb()
    site = (await seedSite(prisma)).id
    v6 = await mkNet('2001:db8:10::/64')
    v4 = await mkNet('192.0.2.0/24')
    cookies = asCookie(tokenFor(await seedLocalUser(prisma, { username: 'admin' })))
  })

  const state = async () => ({
    sites: await prisma.site.count(),
    vlans: await prisma.vlan.count(),
    networks: await prisma.network.findMany({ orderBy: { id: 'asc' } }),
    allocations: await prisma.ipAllocation.findMany({ orderBy: { id: 'asc' } }),
    ranges: await prisma.ipRange.findMany({ orderBy: { id: 'asc' } }),
    activity: await prisma.activityEntry.count()
  })
  const expectNotSupported = async (method: string, path: string, body?: Body) => {
    const before = await state()
    const res = await dispatch({ method, path, cookies, body })
    expect(res.status, res.error?.message).toBe(400)
    expect(res.error?.data).toMatchObject({ code: 'IPV6_NOT_SUPPORTED' })
    expect(await state()).toEqual(before)
  }
  const seedRange = (network_id: string, start_ip: string, end_ip: string) => prisma.ipRange.create({
    data: { id: crypto.randomUUID(), network_id, start_ip, end_ip, type: 'static', created_at: NOW, updated_at: NOW }
  })
  const seedAlloc = (network_id: string, ip_address: string) => ipAllocationRepository.create(
    network_id, { ip_address, status: 'active' }, { manualIpv6: true })

  describe('ranges, free addresses and utilization', () => {
    it('rejects creating a range', async () => {
      await expectNotSupported('POST', `/api/networks/${v6}/ranges`, { start_ip: '2001:db8:10::1', end_ip: '2001:db8:10::9', type: 'static' })
      await expectNotSupported('POST', `/api/networks/${v6}/ranges`, { start_ip: '192.0.2.1', end_ip: '192.0.2.9', type: 'dhcp' })
    })

    it('rejects editing a range when the URL network or the range parent is IPv6', async () => {
      const own = await seedRange(v4, '192.0.2.10', '192.0.2.20')
      const foreign = await seedRange(v6, '192.0.2.10', '192.0.2.20')
      await expectNotSupported('PUT', `/api/networks/${v6}/ranges/${own.id}`, { description: 'x' })
      await expectNotSupported('PUT', `/api/networks/${v4}/ranges/${foreign.id}`, { description: 'x' })
      const res = await dispatch({ method: 'PUT', path: `/api/networks/${v4}/ranges/${own.id}`, cookies, body: { description: 'x' } })
      expect(res.status, res.error?.message).toBe(200)
    })

    it('rejects free-ips and utilization', async () => {
      await expectNotSupported('GET', `/api/networks/${v6}/free-ips`)
      await expectNotSupported('GET', `/api/networks/${v6}/utilization`)
      expect((await dispatch({ path: `/api/networks/${v4}/free-ips`, cookies })).status).toBe(200)
      expect((await dispatch({ path: `/api/networks/${v4}/utilization`, cookies })).status).toBe(200)
    })
  })

  describe('undo', () => {
    const log = (action: 'create' | 'update' | 'delete', entity_type: string, entity_id: string, previous_state?: Body) =>
      activityRepository.log({ user_id: '', action, entity_type, entity_id, entity_name: 'x', previous_state } as never)
    /** The one-step route and both MCP steps refuse without a write. */
    const expectUndoRefused = async (entryId: string, mcp = true) => {
      await expectNotSupported('POST', `/api/activity/${entryId}/undo`)
      if (!mcp) return
      await expectNotSupported('POST', `/api/activity/mcp/${entryId}/undo`)
      await expectNotSupported('POST', `/api/activity/mcp/${entryId}/undo?confirm=true&expectedUndoToken=x`)
      const before = await state()
      await expect(activityUndoRepository.execute(entryId, 'x')).rejects.toMatchObject({ data: { code: 'IPV6_NOT_SUPPORTED' } })
      expect(await state()).toEqual(before)
    }
    const snapshot = async (id: string) => ({ ...(await networkRepository.getById(id)) }) as Body

    it('refuses the undo of an IPv6 network create, update and delete', async () => {
      await expectUndoRefused((await log('create', 'network', v6)).id)
      const historical = { ...await snapshot(v6), name: 'Old' } as Body
      delete historical.address_family
      await expectUndoRefused((await log('update', 'network', v6, historical)).id, false)
      const looksIpv4 = { ...await snapshot(v4), id: v6 }
      await expectUndoRefused((await log('update', 'network', v6, looksIpv4)).id)
      const gone = { ...await snapshot(v6), id: crypto.randomUUID(), subnet: '2001:db8:99::/64' } as Body
      await expectUndoRefused((await log('delete', 'network', gone.id as string, gone)).id, false)
      delete gone.address_family
      await expectUndoRefused((await log('delete', 'network', gone.id as string, gone)).id, false)
    })

    it('refuses the undo of IPv6 allocation changes, whichever side is IPv6', async () => {
      const six = await seedAlloc(v6, '2001:db8:10::5')
      const four = await seedAlloc(v4, '192.0.2.5')
      await expectUndoRefused((await log('create', 'ip_allocation', six.id)).id)
      await expectUndoRefused((await log('update', 'ip_allocation', six.id, { ...six, hostname: 'old' })).id, false)
      // source IPv6, snapshot IPv4 / source IPv4, snapshot destination IPv6
      await expectUndoRefused((await log('update', 'ip_allocation', six.id, { ...four, id: six.id })).id)
      await expectUndoRefused((await log('update', 'ip_allocation', four.id, { ...four, network_id: v6 })).id)
      await expectUndoRefused((await log('delete', 'ip_allocation', 'gone', { ...six, id: 'gone', ip_address: '2001:db8:10::6' })).id, false)
      await expectUndoRefused((await log('delete', 'ip_allocation', 'gone', { ...four, id: 'gone', ip_address: '2001:db8::1' })).id, false)
    })

    it('refuses the undo of a range on an IPv6 network', async () => {
      const range = await seedRange(v6, '192.0.2.10', '192.0.2.20')
      await expectUndoRefused((await log('create', 'ip_range', range.id)).id)
      await expectUndoRefused((await log('update', 'ip_range', range.id, { ...range })).id)
      await expectUndoRefused((await log('delete', 'ip_range', 'gone', { ...range, id: 'gone' })).id, false)
    })

    it('refuses the undo of a site or VLAN create that would remove or untag an IPv6 network', async () => {
      await expectUndoRefused((await log('create', 'site', site)).id, false)
      const vlan = await vlanRepository.create({ site_id: site, vlan_id: 20, name: 'v', status: 'active', color: '#112233' } as never)
      await mkNet('2001:db8:20::/64', { vlan_id: vlan.id })
      await expectUndoRefused((await log('create', 'vlan', vlan.id)).id)
    })

    it('still undoes IPv4 entries', async () => {
      const four = await seedAlloc(v4, '192.0.2.5')
      await ipAllocationRepository.update(four.id, { hostname: 'new' })
      const update = await log('update', 'ip_allocation', four.id, { ...four, hostname: 'old' })
      expect((await dispatch({ method: 'POST', path: `/api/activity/${update.id}/undo`, cookies })).status).toBe(200)
      expect((await ipAllocationRepository.getById(four.id))!.hostname).toBe('old')
      const preview = await dispatch({ method: 'POST', path: `/api/activity/mcp/${update.id}/undo`, cookies })
      expect(preview.status, preview.error?.message).toBe(200)
      const empty = await siteRepository.create({ name: 'Empty' })
      const created = await log('create', 'site', empty.id)
      expect((await dispatch({ method: 'POST', path: `/api/activity/${created.id}/undo`, cookies })).status).toBe(200)
    })
  })

  describe('files', () => {
    let dir: string
    beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'ezswm-v6-')) })
    const write = (base: string, files: Record<string, unknown>) => {
      mkdirSync(base, { recursive: true })
      for (const [name, content] of Object.entries(files)) writeFileSync(join(base, name), JSON.stringify(content))
    }

    it('never offers an IPv6 network as a recovery candidate', async () => {
      write(join(dir, '_archive_2026-06-05T00-00-00-000Z'), {
        'sites.json': [], 'networks.json': [],
        'ip-allocations.json': [{ id: 'a', ip_address: '192.0.2.44' }, { id: 'b', ip_address: '2001:db8:10::44' }]
      })
      const seen: unknown[] = []
      const spied = prisma.$extends({ query: { network: { async findMany({ args, query }) {
        const rows = await query(args)
        seen.push(...rows.map(row => row.id))
        return rows
      } } } }) as unknown as PrismaClient
      const report = await recoverArchivedAllocations({ prisma: spied, dataDir: dir, apply: true })
      expect(seen).toEqual([v4])
      expect(report).toMatchObject({ recovered: 1, skippedInvalidIp: 1 })
      expect(await prisma.ipAllocation.findMany()).toMatchObject([{ network_id: v4, ip_address: '192.0.2.44' }])
      rmSync(dir, { recursive: true, force: true })
    })

    const legacy = (network: Body, allocation?: Body) => ({
      'sites.json': [{ id: 's', name: 'S', created_at: NOW, updated_at: NOW }],
      'networks.json': [{ id: 'n', site_id: 's', name: 'N', ...network }],
      'ip-allocations.json': allocation ? [{ id: 'a', network_id: 'n', status: 'active', ...allocation }] : []
    })

    it.each([
      ...IPV6_PREFIX_TEXTS.map(subnet => [subnet, legacy({ subnet })] as const),
      ...IPV6_ADDRESS_TEXTS.map(ip => [ip, legacy({ subnet: '10.0.0.0/24' }, { ip_address: ip })] as const),
      ['address_family 6', legacy({ subnet: '10.0.0.0/24', address_family: 6 })] as const
    ])('legacy migration rejects %s before any write', async (_name, files) => {
      await ctx.resetDb()
      write(dir, files)
      await expect(runJsonToPrismaMigration({ prisma, dataDir: dir })).rejects.toThrow(/IPv6/)
      expect(await prisma.site.count()).toBe(0)
      expect(await prisma.network.count()).toBe(0)
      expect(existsSync(join(dir, 'networks.json'))).toBe(true)
      rmSync(dir, { recursive: true, force: true })
    })

    it.each(MALFORMED_IPV4_PREFIX_TEXTS)('legacy migration keeps the malformed prefix "%s"', async (subnet) => {
      await ctx.resetDb()
      write(dir, legacy({ subnet }))
      await runJsonToPrismaMigration({ prisma, dataDir: dir })
      expect(await prisma.network.findMany()).toMatchObject([{ subnet, address_family: 4 }])
      rmSync(dir, { recursive: true, force: true })
    })

    it.each(MALFORMED_IPV4_ADDRESS_TEXTS)('legacy migration keeps the malformed address "%s"', async (ip_address) => {
      await ctx.resetDb()
      write(dir, legacy({ subnet: '10.0.0.0/24' }, { ip_address }))
      await runJsonToPrismaMigration({ prisma, dataDir: dir })
      expect(await prisma.ipAllocation.findMany()).toMatchObject([{ ip_address }])
      rmSync(dir, { recursive: true, force: true })
    })
  })
})
