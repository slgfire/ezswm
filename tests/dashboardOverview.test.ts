import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import type { PrismaClient } from '@prisma/client'

import { createTestPrisma, seedNetwork, seedSite, seedSwitch } from './testHelpers'
import { asCookie, dispatch, installH3Globals, resetOidcRuntime, seedLocalUser, setOidcRuntime, tokenFor } from './helpers/h3Harness'
import { activityRepository } from '../server/repositories/activityRepository'
import { BACKFILL_STATEMENTS } from '../server/utils/activitySiteBackfill'
import { restoreAll } from '../server/utils/dataRestore'
import { evaluateRolePolicy } from '../server/utils/requireAdmin'

interface Stats {
  counts: { addresses: number }
  switchPorts: Array<{ id: string, name: string, is_favorite: boolean, up: number, down: number, disabled: number, total: number }>
  networkUtilization: Array<{ id: string, slug: string, is_favorite: boolean }>
  untrackedFavorites: Array<{ id: string }>
  highUsageNetworks: Array<{ id: string }>
  orphanVlans: Array<{ id: string }>
  dismissedWarnings: Array<{ kind: string, entity_id: string }>
  recentActivity: Array<{ entity_name: string, action: string, count: number }>
}

const now = () => new Date().toISOString()

describe('dashboard overview', () => {
  let prisma: PrismaClient
  let resetDb: () => Promise<void>
  let cleanup: () => Promise<void>
  let admin: { id: string, username: string, role: string }
  let viewer: { id: string, username: string, role: string }
  let siteId: string
  let otherSiteId: string

  beforeAll(async () => {
    installH3Globals()
    const ctx = await createTestPrisma()
    prisma = ctx.prisma
    resetDb = ctx.resetDb
    cleanup = ctx.cleanup
    globalThis.__prismaTestClient = prisma
  })
  afterAll(async () => {
    resetOidcRuntime()
    globalThis.__prismaTestClient = undefined
    await cleanup()
  })
  beforeEach(async () => {
    await resetDb()
    setOidcRuntime({ publicBaseUrl: '' })
    admin = await seedLocalUser(prisma, { username: 'root', role: 'admin' })
    viewer = await seedLocalUser(prisma, { username: 'reader', role: 'viewer' })
    siteId = (await seedSite(prisma, { slug: 'hall', name: 'Hall' })).id
    otherSiteId = (await seedSite(prisma, { slug: 'storage', name: 'Storage' })).id
  })

  const as = (user: typeof admin) => asCookie(tokenFor(user))
  const stats = async (site?: string, user = admin) => {
    const res = await dispatch({ path: `/api/dashboard/stats${site ? `?site_id=${site}` : ''}`, cookies: as(user) })
    expect(res.status, JSON.stringify(res.error)).toBe(200)
    return res.body as Stats
  }
  const dismissal = (method: 'PUT' | 'DELETE', kind: string, id: string, user = admin) =>
    dispatch({ method, path: `/api/dashboard/dismissed-warnings/${kind}/${id}`, cookies: as(user) })

  async function seedVlan(site: string, tag: number) {
    const id = randomUUID()
    await prisma.vlan.create({ data: { id, site_id: site, vlan_id: tag, name: `VLAN ${tag}`, status: 'active', color: '#fff', created_at: now(), updated_at: now() } })
    return id
  }
  async function fill(networkId: string, prefix: string, count: number) {
    await prisma.ipAllocation.createMany({ data: Array.from({ length: count }, (_, i) => ({ id: randomUUID(), network_id: networkId, ip_address: `${prefix}.${i + 1}`, status: 'active', created_at: now(), updated_at: now() })) })
  }

  it('reports port counts per switch of the selected site', async () => {
    const sw = await seedSwitch(prisma, { site_id: siteId, name: 'core' })
    await seedSwitch(prisma, { site_id: otherSiteId, name: 'elsewhere' })
    await prisma.port.createMany({
      data: ['up', 'up', 'down', 'disabled'].map((status, i) => ({ id: randomUUID(), switch_id: sw.id, unit: 1, index: i + 1, type: 'rj45', status }))
    })
    expect((await stats(siteId)).switchPorts).toEqual([
      expect.objectContaining({ id: sw.id, name: 'core', is_favorite: false, up: 2, down: 1, disabled: 1, total: 4 })
    ])
  })

  it('counts usable addresses of every subnet and exposes slug and favorite per subnet', async () => {
    const net = await seedNetwork(prisma, { site_id: siteId, subnet: '10.0.0.0/29', slug: 'servers' })
    const excluded = await seedNetwork(prisma, { site_id: siteId, subnet: '10.0.1.0/29' })
    await prisma.network.update({ where: { id: net.id }, data: { is_favorite: true } })
    await prisma.network.update({ where: { id: excluded.id }, data: { exclude_from_utilization: true } })
    const result = await stats(siteId)
    expect(result.counts.addresses).toBe(12)
    expect(result.networkUtilization).toEqual([expect.objectContaining({ id: net.id, slug: 'servers', is_favorite: true })])
    expect(result.untrackedFavorites).toEqual([])

    await prisma.network.update({ where: { id: excluded.id }, data: { is_favorite: true } })
    expect((await stats(siteId)).untrackedFavorites.map(n => n.id)).toEqual([excluded.id])
  })

  describe('activity', () => {
    const log = (entity_type: string, entity_id: string, entity_name: string, extra: object = {}) =>
      activityRepository.log({ user_id: admin.id, action: 'create', entity_type, entity_id, entity_name, ...extra })

    it('shows only the selected site and everything for all sites', async () => {
      const here = await seedSwitch(prisma, { site_id: siteId, name: 'here' })
      const there = await seedSwitch(prisma, { site_id: otherSiteId, name: 'there' })
      await log('switch', here.id, 'here')
      await log('switch', there.id, 'there')
      await log('layout_template', randomUUID(), 'global template')
      expect((await stats(siteId)).recentActivity.map(a => a.entity_name)).toEqual(['here'])
      expect((await stats()).recentActivity.map(a => a.entity_name).sort()).toEqual(['global template', 'here', 'there'])
      expect((await stats('unknown')).recentActivity).toEqual([])
    })

    it('resolves the site of nested objects', async () => {
      const net = await seedNetwork(prisma, { site_id: siteId, subnet: '10.0.0.0/29' })
      const alloc = randomUUID()
      await prisma.ipAllocation.create({ data: { id: alloc, network_id: net.id, ip_address: '10.0.0.2', status: 'active', created_at: now(), updated_at: now() } })
      const entry = await log('ip_allocation', alloc, '10.0.0.2')
      expect(entry.site_id).toBe(siteId)
      expect((await log('site', otherSiteId, 'Storage')).site_id).toBe(otherSiteId)
    })

    it('keeps deletions visible on the site they happened on', async () => {
      const vlan = await seedVlan(siteId, 10)
      const net = await seedNetwork(prisma, { site_id: siteId, subnet: '10.0.0.0/29', name: 'Gone net' })
      await fill(net.id, '10.0.0', 1)
      const alloc = await prisma.ipAllocation.findFirstOrThrow()
      const paths = [`/api/networks/${net.id}/allocations/${alloc.id}`, `/api/networks/${net.id}`, `/api/vlans/${vlan}`]
      for (const path of paths) expect((await dispatch({ method: 'DELETE', path, cookies: as(admin) })).status, path).toBe(204)
      expect((await stats(siteId)).recentActivity.map(a => a.entity_name).sort()).toEqual(['10.0.0.1', 'Gone net', 'VLAN 10'])
      expect((await stats(otherSiteId)).recentActivity).toEqual([])
    })

    it('folds consecutive changes of one object and returns at most five rows', async () => {
      const id = (await seedSwitch(prisma, { site_id: siteId })).id
      const rows = [...Array(3).fill('update_port'), 'update']
      const base = Date.now()
      const add = (action: string, entity_id: string, name: string, offset: number) => prisma.activityEntry.create({
        data: { id: randomUUID(), site_id: siteId, action, entity_type: 'switch', entity_id, entity_name: name, timestamp: new Date(base + offset).toISOString() }
      })
      for (let i = 0; i < 6; i++) await add('create', randomUUID(), `old-${i}`, i)
      for (const [i, action] of rows.entries()) await add(action, id, 'sw', 100 + i)
      const activity = (await stats(siteId)).recentActivity
      expect(activity.map(a => [a.entity_name, a.action, a.count])).toEqual([
        ['sw', 'update', 1], ['sw', 'update_port', 3], ['old-5', 'create', 1], ['old-4', 'create', 1], ['old-3', 'create', 1]
      ])
    })
  })

  describe('dismissed warnings', () => {
    it('are stored per user, also for viewers, and can be shown again', async () => {
      const vlan = await seedVlan(siteId, 99)
      expect((await dismissal('PUT', 'orphan_vlan', vlan, viewer)).status).toBe(204)
      expect((await dismissal('PUT', 'orphan_vlan', vlan, viewer)).status, 'idempotent').toBe(204)

      expect((await stats(siteId, viewer)).dismissedWarnings).toEqual([{ kind: 'orphan_vlan', entity_id: vlan }])
      const other = await stats(siteId, admin)
      expect(other.dismissedWarnings).toEqual([])
      expect(other.orphanVlans.map(v => v.id)).toEqual([vlan])

      expect((await dismissal('DELETE', 'orphan_vlan', vlan, viewer)).status).toBe(204)
      expect((await stats(siteId, viewer)).dismissedWarnings).toEqual([])
    })

    it('return after the problem was solved and occurs again', async () => {
      const net = await seedNetwork(prisma, { site_id: siteId, subnet: '10.0.0.0/29' })
      await fill(net.id, '10.0.0', 6)
      await dismissal('PUT', 'high_usage', net.id)
      // Loading another site must not touch this site's dismissals.
      await stats(otherSiteId)
      expect((await stats(siteId)).dismissedWarnings).toHaveLength(1)

      await prisma.ipAllocation.deleteMany()
      expect((await stats(siteId)).dismissedWarnings).toEqual([])
      await fill(net.id, '10.0.0', 6)
      const again = await stats(siteId)
      expect(again.highUsageNetworks.map(n => n.id)).toEqual([net.id])
      expect(again.dismissedWarnings).toEqual([])
    })

    it('reject unknown kinds, unknown objects and anonymous callers', async () => {
      const vlan = await seedVlan(siteId, 99)
      expect((await dismissal('PUT', 'duplicate_ip', vlan)).status).toBe(400)
      expect((await dismissal('PUT', 'orphan_vlan', randomUUID())).status).toBe(404)
      expect((await dismissal('PUT', 'high_usage', vlan)).status).toBe(404)
      expect((await dispatch({ method: 'PUT', path: `/api/dashboard/dismissed-warnings/orphan_vlan/${vlan}` })).status).toBe(401)
    })

    it('open only the dismissal writes to viewers', () => {
      const policy = (method: string, path: string) => evaluateRolePolicy({ role: 'viewer', method, path, userId: 'u' })
      expect(policy('PUT', '/api/dashboard/dismissed-warnings/orphan_vlan/x')).toBe('allow')
      expect(policy('POST', '/api/dashboard/dismissed-warnings/orphan_vlan/x')).toBe('forbidden')
      expect(policy('PUT', '/api/dashboard/dismissed-warnings/orphan_vlan/x/y')).toBe('forbidden')
      expect(policy('PUT', '/api/dashboard/stats')).toBe('forbidden')
    })
  })

  it('backup and restore keep dismissals; older backups derive the activity site', async () => {
    const vlan = await seedVlan(siteId, 99)
    const sw = await seedSwitch(prisma, { site_id: siteId, name: 'core' })
    await activityRepository.log({ user_id: admin.id, action: 'create', entity_type: 'switch', entity_id: sw.id, entity_name: 'core' })
    const net = await seedNetwork(prisma, { site_id: siteId, subnet: '10.0.0.0/29' })
    await fill(net.id, '10.0.0', 1)
    const alloc = await prisma.ipAllocation.findFirstOrThrow()
    await activityRepository.log({ user_id: admin.id, action: 'create', entity_type: 'ip_allocation', entity_id: alloc.id, entity_name: '10.0.0.1' })
    await dismissal('PUT', 'orphan_vlan', vlan)
    const exported = await dispatch({ path: '/api/backup/export', cookies: as(admin) })
    expect(exported.status).toBe(200)
    const payload = exported.body as { data: Record<string, Record<string, unknown>[]> }
    expect(payload.data.dismissedWarnings).toHaveLength(1)

    const legacy = structuredClone(payload)
    for (const entry of legacy.data.activity!) delete entry.site_id
    delete legacy.data.dismissedWarnings
    await restoreAll(prisma, legacy)
    expect((await stats(siteId)).recentActivity.map(a => a.entity_name).sort()).toEqual(['10.0.0.1', 'core'])
    expect((await stats(siteId)).dismissedWarnings).toEqual([])

    await restoreAll(prisma, payload)
    expect((await stats(siteId)).dismissedWarnings).toEqual([{ kind: 'orphan_vlan', entity_id: vlan }])
  })

  it('restore and migration derive the activity site with the same statements', () => {
    const migration = readFileSync('prisma/migrations/20261222120000_dashboard_overview/migration.sql', 'utf8')
    for (const statement of BACKFILL_STATEMENTS) expect(migration).toContain(`${statement};`)
  })
})
