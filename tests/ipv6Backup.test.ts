import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createIpv6Context } from './helpers/ipv6Context'
import { IPV6_ADDRESS_TEXTS, IPV6_PREFIX_TEXTS, MALFORMED_IPV4_ADDRESS_TEXTS, MALFORMED_IPV4_PREFIX_TEXTS } from './fixtures/ipv6Markers'
import { vlanRepository } from '../server/repositories/vlanRepository'
import { siteRepository } from '../server/repositories/siteRepository'

type Row = Record<string, unknown>
interface Backup { schema?: string, version: string, created_at: string, data: Record<string, Row[]> }
const NOW = '2026-01-01T00:00:00Z'
const EXPORTS = ['/api/backup/export', '/api/data/export']

describe('IPv6 backup envelope', () => {
  let t: Awaited<ReturnType<typeof createIpv6Context>>
  beforeAll(async () => { t = await createIpv6Context() })
  afterAll(() => t.cleanup())
  beforeEach(() => t.reset())

  const exported = async (path = '/api/backup/export') => {
    const res = await t.request('GET', path)
    expect(res.status, res.error?.message).toBe(200)
    return res.body as Backup
  }
  const restore = (body: unknown) => t.request('POST', '/api/backup/import', body)
  const expectRejected = async (body: Backup) => {
    const before = await t.state()
    const res = await restore(body)
    expect(res.status, res.error?.message).toBe(400)
    expect(res.error?.message).toMatch(/^Restore failed: /)
    expect(res.error?.data).toBeUndefined()
    expect(await t.state()).toEqual(before)
  }

  describe('export', () => {
    it.each(EXPORTS)('%s without IPv6 stays sqlite-v1 with no family', async (path) => {
      const id = await t.network('192.0.2.0/24')
      await t.allocation(id, '192.0.2.10')
      const body = await exported(path)
      expect(body.schema).toBe('sqlite-v1')
      expect(Object.keys(body)).toEqual(['version', 'created_at', 'schema', 'data'])
      expect(Object.keys(body.data.networks![0]!)).toEqual([
        'id', 'site_id', 'slug', 'name', 'vlan_id', 'subnet', 'gateway', 'dns_servers', 'description',
        'is_favorite', 'exclude_from_utilization', 'created_at', 'updated_at'
      ])
    })
    it.each(EXPORTS)('%s with IPv6 is sqlite-v2 and labels every network', async (path) => {
      await t.network('192.0.2.0/24')
      const six = await t.network('2001:db8:10::/64')
      await t.allocation(six, '2001:db8:10::10')
      const body = await exported(path)
      expect(body.schema).toBe('sqlite-v2')
      expect(Object.fromEntries(body.data.networks!.map(n => [n.subnet, n.address_family]))).toEqual({ '192.0.2.0/24': 4, '2001:db8:10::/64': 6 })
      expect(body.data.ipAllocations).toMatchObject([{ network_id: six, ip_address: '2001:db8:10::10' }])
      // The inventory export never becomes a full backup.
      expect('users' in body.data).toBe(path === '/api/backup/export')
    })
  })

  describe('restore', () => {
    const dual = async () => {
      const vlan = await vlanRepository.create({ site_id: t.site, vlan_id: 10, name: 'Dual', color: '#2244AA', status: 'active' } as never)
      const four = await t.network('192.0.2.0/24', { vlan_id: vlan.id })
      const six = await t.network('2001:db8:10::/64', { vlan_id: vlan.id })
      await t.allocation(four, '192.0.2.10')
      await t.allocation(six, '2001:db8:10::10')
      const body = await exported()
      const find = (rows: Row[], id: string) => rows.find(row => row.id === id)!
      return {
        body, vlan: vlan.id, four, six,
        net4: find(body.data.networks!, four),
        net6: find(body.data.networks!, six),
        alloc4: body.data.ipAllocations!.find(a => a.network_id === four)!,
        alloc6: body.data.ipAllocations!.find(a => a.network_id === six)!
      }
    }

    it('round-trips a mixed sqlite-v2 backup', async () => {
      const { body } = await dual()
      const before = await t.state()
      await t.prisma.network.deleteMany()
      expect((await restore(body)).status).toBe(200)
      expect(await t.state()).toEqual(before)
      // Restore adds the default settings row when a backup has none.
      const { settings: _new, ...data } = (await exported()).data
      const { settings: _old, ...original } = body.data
      expect(data).toEqual(original)
    })
    it.each(['sqlite-v1', undefined])('restores schema %s as IPv4', async (schema) => {
      await t.network('192.0.2.0/24')
      const { schema: _schema, ...body } = await exported()
      expect((await restore({ ...body, ...(schema ? { schema } : {}) })).status).toBe(200)
      expect(await t.prisma.network.findMany()).toMatchObject([{ subnet: '192.0.2.0/24', address_family: 4 }])
    })
    it('still rejects an unknown schema', async () => {
      await expectRejected({ ...await exported(), schema: 'sqlite-v3' })
    })

    describe.each(['sqlite-v1', 'sqlite-v2', undefined])('schema %s', (schema) => {
      const four = async () => {
        const id = await t.network('192.0.2.0/24')
        await t.allocation(id, '192.0.2.10')
        const { schema: _schema, ...body } = await exported()
        const net = body.data.networks![0]!
        if (schema === 'sqlite-v2') net.address_family = 4
        return { body: { ...body, ...(schema ? { schema } : {}) } as Backup, net, alloc: body.data.ipAllocations![0]! }
      }
      it.each(IPV6_PREFIX_TEXTS)('rejects %s stored as an IPv4 network', async (text) => {
        const { body, net } = await four()
        net.subnet = text
        await expectRejected(body)
      })
      it.each(IPV6_ADDRESS_TEXTS)('rejects %s stored in an IPv4 network', async (text) => {
        const { body, alloc } = await four()
        alloc.ip_address = text
        await expectRejected(body)
      })
      it.each(MALFORMED_IPV4_PREFIX_TEXTS)('keeps the malformed prefix "%s"', async (text) => {
        const { body, net } = await four()
        net.subnet = text
        expect((await restore(body)).status).toBe(200)
        expect(await t.prisma.network.findMany()).toMatchObject([{ subnet: text, address_family: 4 }])
      })
      it.each(MALFORMED_IPV4_ADDRESS_TEXTS)('keeps the malformed address "%s"', async (text) => {
        const { body, alloc } = await four()
        alloc.ip_address = text
        expect((await restore(body)).status).toBe(200)
        expect(await t.prisma.ipAllocation.findMany()).toMatchObject([{ ip_address: text }])
      })
      it.each([6, '6', 5, null])('rejects address_family %j on an IPv4 network', async (family) => {
        const { body, net } = await four()
        net.address_family = family
        await expectRejected(body)
      })
    })

    it('rejects a sqlite-v2 network without a family', async () => {
      const { body, net4 } = await dual()
      delete net4.address_family
      await expectRejected(body)
    })
    it.each([
      ['2001:DB8:10::/64', 'not canonical'], ['2001:db8:10::1/64', 'host bits'], ['2001:db8:10::/129', 'length'],
      ['192.0.2.0/24', 'IPv4 text'], ['fe80::%eth0/64', 'zone'], [null, 'no text']
    ])('rejects an IPv6 network with subnet %s (%s)', async (subnet) => {
      const { body, net6 } = await dual()
      net6.subnet = subnet
      await expectRejected(body)
    })
    it.each(['2001:DB8:10::10', '2001:db8:11::1', '192.0.2.77', 'printer', null])('rejects %s in an IPv6 network', async (ip) => {
      const { body, alloc6 } = await dual()
      alloc6.ip_address = ip
      await expectRejected(body)
    })
    it.each([['gateway', '2001:db8:10::1'], ['dns_servers', '["2001:db8::53"]']])('rejects an IPv6 network with %s', async (field, value) => {
      const { body, net6 } = await dual()
      net6[field] = value
      await expectRejected(body)
    })
    it('rejects duplicate prefixes in one scope, but not across scopes', async () => {
      const { body, net6 } = await dual()
      const copy: Row = { ...net6, id: crypto.randomUUID(), slug: 'copy' }
      body.data.networks!.push(copy)
      await expectRejected(body)
      copy.vlan_id = null
      expect((await restore(body)).status).toBe(200)
    })
    it('rejects a duplicate address', async () => {
      const { body, alloc6 } = await dual()
      body.data.ipAllocations!.push({ ...alloc6, id: crypto.randomUUID() })
      await expectRejected(body)
    })
    it('rejects a VLAN of another site and unknown sites or VLANs', async () => {
      const { body, net6, vlan } = await dual()
      const other = await siteRepository.create({ name: 'Other' } as never)
      body.data.sites!.push({ id: other.id, slug: 'other', name: 'Other', description: null, created_at: NOW, updated_at: NOW })
      net6.site_id = other.id
      await expectRejected(body)
      Object.assign(net6, { site_id: crypto.randomUUID(), vlan_id: null })
      await expectRejected(body)
      Object.assign(net6, { site_id: t.site, vlan_id: crypto.randomUUID() })
      await expectRejected(body)
      net6.vlan_id = vlan
      expect((await restore(body)).status).toBe(200)
    })
    it('rejects a range of an IPv6 network', async () => {
      const { body, six } = await dual()
      body.data.ipRanges!.push({ id: crypto.randomUUID(), network_id: six, start_ip: '192.0.2.1', end_ip: '192.0.2.9', type: 'static', description: null, created_at: NOW, updated_at: NOW })
      await expectRejected(body)
    })
    it('keeps the duplicate IPv4 rule in a mixed backup', async () => {
      const { body, net4 } = await dual()
      body.data.networks!.push({ ...net4, id: crypto.randomUUID(), slug: 'copy' })
      await expectRejected(body)
    })
  })
})
