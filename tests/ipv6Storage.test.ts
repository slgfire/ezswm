import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import Database from 'better-sqlite3'

const MIG_DIR = join(process.cwd(), 'prisma', 'migrations')
const IPV6_MIGRATION = '20261223120000_ipv6_networks'
const DASHBOARD_MIGRATION = '20261222120000_dashboard_overview' // latest released before the pilot
const SCOPED_UNIQUENESS_MIGRATION = '20261024120000_scoped_network_uniqueness'
const migrations = readdirSync(MIG_DIR).filter(d => /^\d+_/.test(d)).sort()
const T = '2026-01-01T00:00:00Z'

const sqlOf = (m: string) => readFileSync(join(MIG_DIR, m, 'migration.sql'), 'utf-8')

// Real migrations, no hand-written schema. Red until T009 adds IPV6_MIGRATION.
function open(before?: string) {
  const db = new Database(':memory:')
  db.pragma('foreign_keys = ON')
  try {
    for (const m of migrations) {
      if (before && m >= before) break
      db.exec(sqlOf(m))
    }
    if (!before && !migrations.includes(IPV6_MIGRATION)) db.exec(sqlOf(IPV6_MIGRATION))
    return db
  } catch (error) {
    db.close()
    throw error
  }
}

const site = (db: Database.Database, id: string) =>
  db.prepare('INSERT INTO Site (id,slug,name,created_at,updated_at) VALUES (?,?,?,?,?)').run(id, id, id, T, T)
const vlan = (db: Database.Database, id: string, siteId: string, tag: number) =>
  db.prepare('INSERT INTO Vlan (id,site_id,vlan_id,name,status,color,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)')
    .run(id, siteId, tag, id, 'active', 'blue', T, T)
// family omitted => column default
const net = (db: Database.Database, id: string, siteId: string, vlanId: string | null, subnet: string, family?: number) =>
  family === undefined
    ? db.prepare('INSERT INTO Network (id,site_id,slug,name,vlan_id,subnet,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)')
      .run(id, siteId, id, id, vlanId, subnet, T, T)
    : db.prepare('INSERT INTO Network (id,site_id,slug,name,vlan_id,subnet,address_family,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)')
      .run(id, siteId, id, id, vlanId, subnet, family, T, T)
const net6 = (db: Database.Database, id: string, siteId: string, vlanId: string | null, subnet: string) =>
  net(db, id, siteId, vlanId, subnet, 6)
const alloc = (db: Database.Database, id: string, netId: string, ip: string) =>
  db.prepare('INSERT INTO IpAllocation (id,network_id,ip_address,status,created_at,updated_at) VALUES (?,?,?,?,?,?)')
    .run(id, netId, ip, 'active', T, T)
const family = (db: Database.Database, id: string) =>
  (db.prepare('SELECT address_family AS f FROM Network WHERE id = ?').get(id) as { f: number }).f

describe('Network.address_family column', () => {
  it('defaults to 4 and is never inferred from the subnet text', () => {
    const db = open()
    site(db, 's1')
    net(db, 'n4', 's1', null, '10.0.0.0/24')
    net(db, 'nText', 's1', null, '2001:db8::/32') // IPv6 text, no explicit family
    expect(family(db, 'n4')).toBe(4)
    expect(family(db, 'nText')).toBe(4)
    db.close()
  })

  it('stores 4 and 6 and rejects any other value on insert and update', () => {
    const db = open()
    site(db, 's1')
    net(db, 'a', 's1', null, '10.0.0.0/24', 4)
    net6(db, 'b', 's1', null, '2001:db8::/32')
    expect(family(db, 'a')).toBe(4)
    expect(family(db, 'b')).toBe(6)
    expect(() => net(db, 'bad', 's1', null, '10.1.0.0/24', 5)).toThrow()
    expect(() => net(db, 'bad0', 's1', null, '10.2.0.0/24', 0)).toThrow()
    expect(() => db.prepare("UPDATE Network SET address_family = 7 WHERE id = 'a'").run()).toThrow()
    expect(family(db, 'a')).toBe(4)
    db.close()
  })
})

describe('IPv6 network scope triggers', () => {
  it('aborts a same (site, vlan, subnet) insert with NETWORK_SUBNET_CONFLICT, NULL-safe', () => {
    const db = open()
    site(db, 's1')
    vlan(db, 'v1', 's1', 10)
    net6(db, 'n1', 's1', null, '2001:db8::/32')
    net6(db, 'n2', 's1', 'v1', '2001:db8::/32')
    expect(() => net6(db, 'dupNull', 's1', null, '2001:db8::/32')).toThrow(/NETWORK_SUBNET_CONFLICT/)
    expect(() => net6(db, 'dupV1', 's1', 'v1', '2001:db8::/32')).toThrow(/NETWORK_SUBNET_CONFLICT/)
    expect(db.prepare('SELECT COUNT(*) AS c FROM Network').get()).toEqual({ c: 2 })
    db.close()
  })

  it('allows overlap, other VLAN, other site and ::/0', () => {
    const db = open()
    site(db, 's1'); site(db, 's2')
    vlan(db, 'v1', 's1', 10); vlan(db, 'v2', 's1', 20)
    net6(db, 'n1', 's1', null, '2001:db8::/32')
    net6(db, 'overlap', 's1', null, '2001:db8:1::/48')
    net6(db, 'tagged', 's1', 'v1', '2001:db8::/32')
    net6(db, 'otherVlan', 's1', 'v2', '2001:db8::/32')
    net6(db, 'otherSite', 's2', null, '2001:db8::/32')
    net6(db, 'default', 's1', null, '::/0')
    expect(() => net6(db, 'defaultDup', 's1', null, '::/0')).toThrow(/NETWORK_SUBNET_CONFLICT/)
    db.close()
  })

  it('aborts conflicting updates of subnet, site and vlan', () => {
    const db = open()
    site(db, 's1'); site(db, 's2')
    vlan(db, 'v1', 's1', 10)
    net6(db, 'n1', 's1', null, '2001:db8::/32')
    net6(db, 'tagged', 's1', 'v1', '2001:db8::/32')
    net6(db, 'other', 's1', null, '2001:db8:1::/48')
    net6(db, 'elsewhere', 's2', null, '2001:db8::/32')
    expect(() => db.prepare("UPDATE Network SET subnet='2001:db8::/32' WHERE id='other'").run())
      .toThrow(/NETWORK_SUBNET_CONFLICT/)
    expect(() => db.prepare("UPDATE Network SET vlan_id=NULL WHERE id='tagged'").run())
      .toThrow(/NETWORK_SUBNET_CONFLICT/)
    expect(() => db.prepare("UPDATE Network SET site_id='s1' WHERE id='elsewhere'").run())
      .toThrow(/NETWORK_SUBNET_CONFLICT/)
    db.close()
  })

  it('leaves unrelated updates and unchanged-key resubmits alone', () => {
    const db = open()
    site(db, 's1')
    net6(db, 'n1', 's1', null, '2001:db8::/32')
    db.prepare("UPDATE Network SET name='x', description='d', subnet=subnet, site_id=site_id WHERE id='n1'").run()
    db.prepare("UPDATE Network SET subnet='2001:db8::/32' WHERE id='n1'").run()
    expect(db.prepare("SELECT name FROM Network WHERE id='n1'").get()).toEqual({ name: 'x' })
    db.close()
  })

  it('aborts a VLAN delete (FK SET NULL) that would create an untagged duplicate, changing nothing', () => {
    const db = open()
    site(db, 's1')
    vlan(db, 'v1', 's1', 10)
    net6(db, 'untagged', 's1', null, '2001:db8::/32')
    net6(db, 'tagged', 's1', 'v1', '2001:db8::/32')
    expect(() => db.prepare("DELETE FROM Vlan WHERE id='v1'").run()).toThrow(/NETWORK_SUBNET_CONFLICT/)
    expect(db.prepare("SELECT COUNT(*) AS c FROM Vlan WHERE id='v1'").get()).toEqual({ c: 1 })
    expect(db.prepare("SELECT vlan_id FROM Network WHERE id='tagged'").get()).toEqual({ vlan_id: 'v1' })
    // a delete without collision still untags
    db.prepare("DELETE FROM Network WHERE id='untagged'").run()
    db.prepare("DELETE FROM Vlan WHERE id='v1'").run()
    expect(db.prepare("SELECT vlan_id FROM Network WHERE id='tagged'").get()).toEqual({ vlan_id: null })
    db.close()
  })
})

describe('migration chain', () => {
  it('fresh chain applies every sorted migration, including dashboard before the pilot', () => {
    expect(migrations).toContain(DASHBOARD_MIGRATION)
    expect(migrations.indexOf(IPV6_MIGRATION)).toBeGreaterThan(migrations.indexOf(DASHBOARD_MIGRATION))
    const db = open()
    site(db, 's1')
    net(db, 'n', 's1', null, '10.0.0.0/24')
    expect(family(db, 'n')).toBe(4)
    db.close()
  })

  it('upgraded DB: dashboard backfill and dismissals survive applying only the pilot', () => {
    const db = open(DASHBOARD_MIGRATION) // all released migrations before dashboard
    site(db, 's1')
    net(db, 'n1', 's1', null, '10.0.0.0/24')
    db.prepare('INSERT INTO User (id,username,display_name,role,language,created_at,updated_at) VALUES (?,?,?,?,?,?,?)')
      .run('u1', 'u1', 'u1', 'admin', 'en', T, T)
    const act = db.prepare('INSERT INTO ActivityEntry (id,action,entity_type,entity_id,entity_name,timestamp) VALUES (?,?,?,?,?,?)')
    act.run('a1', 'update', 'network', 'n1', 'n1', T)
    act.run('a2', 'update', 'site', 's1', 's1', T)
    act.run('a3', 'delete', 'network', 'gone', 'gone', T)
    db.exec(sqlOf(DASHBOARD_MIGRATION))
    db.prepare('INSERT INTO DismissedWarning (id,user_id,kind,entity_id,created_at) VALUES (?,?,?,?,?)')
      .run('d1', 'u1', 'high_usage', 'n1', T)
    const snap = () => ({
      network: db.prepare("SELECT id, subnet, vlan_id, site_id FROM Network WHERE id = 'n1'").get(),
      act: db.prepare('SELECT id, site_id FROM ActivityEntry ORDER BY id').all(),
      dismissed: db.prepare('SELECT id, user_id, kind, entity_id FROM DismissedWarning').all(),
    })
    const before = snap()
    expect(before.act).toEqual([{ id: 'a1', site_id: 's1' }, { id: 'a2', site_id: 's1' }, { id: 'a3', site_id: null }])
    expect(before.dismissed).toHaveLength(1)
    db.exec(sqlOf(IPV6_MIGRATION)) // only the pilot
    expect(snap()).toEqual(before)
    expect(family(db, 'n1')).toBe(4)
    db.close()
  })
})

describe('IPv4 behavior beside IPv6 rows', () => {
  it('deploys on dirty legacy IPv4 duplicates without changing rows; unrelated updates still work', () => {
    const db = open(SCOPED_UNIQUENESS_MIGRATION)
    site(db, 's1')
    net(db, 'n1', 's1', null, '10.0.0.0/24')
    net(db, 'n2', 's1', null, '10.0.0.7/24') // legacy duplicate, same canonical CIDR and scope
    const snap = () => db.prepare('SELECT id, subnet, vlan_id, site_id FROM Network ORDER BY id').all()
    for (const m of migrations) {
      if (m >= SCOPED_UNIQUENESS_MIGRATION && m < IPV6_MIGRATION) db.exec(sqlOf(m))
    }
    const before = snap()
    db.exec(sqlOf(IPV6_MIGRATION))
    expect(snap()).toEqual(before)
    expect(family(db, 'n1')).toBe(4)
    expect(family(db, 'n2')).toBe(4)
    db.prepare("UPDATE Network SET name='x', subnet=subnet WHERE id='n2'").run()
    expect(() => net(db, 'n3', 's1', null, '10.0.0.99/24')).toThrow(/NETWORK_SUBNET_CONFLICT/)
    db.close()
  })

  it('IPv4 trigger is inert on IPv6 rows and IPv6 trigger inert on IPv4 rows', () => {
    const db = open()
    site(db, 's1')
    net(db, 'v4', 's1', null, '10.0.0.0/24', 4)
    net6(db, 'v6', 's1', null, '2001:db8::/32')
    net6(db, 'v6b', 's1', null, '2001:db8:1::/48')
    db.prepare("UPDATE Network SET name='y' WHERE id='v6'").run()
    expect(() => net(db, 'v4dup', 's1', null, '10.0.0.5/24', 4)).toThrow(/NETWORK_SUBNET_CONFLICT/)
    expect(() => net6(db, 'v6dup', 's1', null, '2001:db8::/32')).toThrow(/NETWORK_SUBNET_CONFLICT/)
    db.close()
  })
})

describe('allocation uniqueness with canonical IPv6 text', () => {
  it('rejects the same canonical address in one network, allows it in another', () => {
    const db = open()
    site(db, 's1')
    net6(db, 'n1', 's1', null, '2001:db8::/32')
    net6(db, 'n2', 's1', null, '2001:db8:1::/48')
    alloc(db, 'a1', 'n1', '2001:db8:1::10')
    expect(() => alloc(db, 'a2', 'n1', '2001:db8:1::10')).toThrow(/IP_ALLOCATION_CONFLICT/)
    alloc(db, 'a3', 'n1', '2001:db8:1::11')
    alloc(db, 'a4', 'n2', '2001:db8:1::10') // same text, other network
    db.prepare("UPDATE IpAllocation SET hostname='h', ip_address='2001:db8:1::10' WHERE id='a1'").run()
    expect(() => db.prepare("UPDATE IpAllocation SET ip_address='2001:db8:1::10' WHERE id='a3'").run())
      .toThrow(/IP_ALLOCATION_CONFLICT/)
    db.close()
  })
})
