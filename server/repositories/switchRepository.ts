import { randomUUID } from 'node:crypto'
import type { PrismaClient } from '@prisma/client'

import { prisma } from '../db/client'
import type { Switch } from '../../types/switch'
import type { Port, PortSpeed, PortType, PortStatus, PortMode, PortHelperUsage } from '../../types/port'
import type { PoeConfig } from '../../types/layoutTemplate'
import { layoutTemplateRepository } from './layoutTemplateRepository'
import { clearPeerLinksForDeletedPorts } from './portPeerCleanup'
import { isValidIPv4, isIPInSubnet } from '../utils/ipv4'
import { incrementMemberLabel } from '../utils/deviceLibrary'
import { slugify, resolveSlugCollision } from '../utils/slugify'
import { resolveSiteIdToUuid } from '../utils/resolveSiteParam'

type TxClient = PrismaClient | Parameters<Parameters<PrismaClient['$transaction']>[0]>[0]

interface PortRow {
  id: string
  switch_id: string
  unit: number
  index: number
  label: string | null
  type: string
  speed: string | null
  status: string
  port_mode: string | null
  access_vlan: number | null
  native_vlan: number | null
  tagged_vlans: string
  connected_device: string | null
  connected_device_id: string | null
  connected_port_id: string | null
  connected_port: string | null
  description: string | null
  mac_address: string | null
  lag_group_id: string | null
  connected_allocation_id: string | null
  poe: string | null
  helper_usage: string | null
  helper_label: string | null
  show_in_helper_list: boolean | null
}

interface SwitchRow {
  id: string
  site_id: string
  slug: string
  name: string
  model: string | null
  manufacturer: string | null
  serial_number: string | null
  location: string | null
  rack_position: string | null
  management_ip: string | null
  management_protocol: string
  management_url: string | null
  firmware_version: string | null
  layout_template_id: string | null
  group_id: string | null
  stack_size: number | null
  role: string | null
  tags: string
  configured_vlans: string
  is_favorite: boolean
  sort_order: number | null
  notes: string | null
  created_at: string
  updated_at: string
  ports?: PortRow[]
}

function rowToPort(row: PortRow): Port {
  return {
    id: row.id,
    unit: row.unit,
    index: row.index,
    label: row.label ?? undefined,
    type: row.type as PortType,
    speed: (row.speed as PortSpeed | null) ?? undefined,
    status: row.status as PortStatus,
    port_mode: (row.port_mode as PortMode | null) ?? undefined,
    access_vlan: row.access_vlan ?? undefined,
    native_vlan: row.native_vlan ?? undefined,
    tagged_vlans: JSON.parse(row.tagged_vlans) as number[],
    connected_device: row.connected_device ?? undefined,
    connected_device_id: row.connected_device_id ?? undefined,
    connected_port_id: row.connected_port_id ?? undefined,
    connected_port: row.connected_port ?? undefined,
    description: row.description ?? undefined,
    mac_address: row.mac_address ?? undefined,
    lag_group_id: row.lag_group_id ?? undefined,
    connected_allocation_id: row.connected_allocation_id ?? undefined,
    poe: row.poe === null ? null : (JSON.parse(row.poe) as PoeConfig),
    helper_usage: (row.helper_usage as PortHelperUsage | null) ?? undefined,
    helper_label: row.helper_label ?? undefined,
    show_in_helper_list: row.show_in_helper_list ?? undefined
  }
}

function rowToSwitch(row: SwitchRow): Switch {
  const ports = (row.ports ?? []).map(rowToPort)
  return {
    id: row.id,
    site_id: row.site_id,
    slug: row.slug,
    name: row.name,
    model: row.model ?? undefined,
    manufacturer: row.manufacturer ?? undefined,
    serial_number: row.serial_number ?? undefined,
    location: row.location ?? undefined,
    rack_position: row.rack_position ?? undefined,
    management_ip: row.management_ip ?? undefined,
    management_protocol: row.management_protocol === 'http' ? 'http' : 'https',
    management_url: row.management_url ?? undefined,
    firmware_version: row.firmware_version ?? undefined,
    layout_template_id: row.layout_template_id ?? undefined,
    group_id: row.group_id ?? undefined,
    stack_size: row.stack_size ?? undefined,
    role: (row.role as Switch['role']) ?? undefined,
    tags: JSON.parse(row.tags) as string[],
    ports,
    configured_vlans: JSON.parse(row.configured_vlans) as number[],
    is_favorite: row.is_favorite,
    sort_order: row.sort_order ?? undefined,
    notes: row.notes ?? undefined,
    created_at: row.created_at,
    updated_at: row.updated_at
  }
}

function portCreateInput(p: Partial<Port> & { id: string; unit: number; index: number; type: PortType; status: PortStatus }) {
  return {
    id: p.id,
    unit: p.unit,
    index: p.index,
    label: p.label ?? null,
    type: p.type,
    speed: p.speed ?? null,
    status: p.status,
    port_mode: p.port_mode ?? null,
    access_vlan: p.access_vlan ?? null,
    native_vlan: p.native_vlan ?? null,
    tagged_vlans: JSON.stringify(p.tagged_vlans ?? []),
    connected_device: p.connected_device ?? null,
    connected_device_id: p.connected_device_id ?? null,
    connected_port_id: p.connected_port_id ?? null,
    connected_port: p.connected_port ?? null,
    description: p.description ?? null,
    mac_address: p.mac_address ?? null,
    lag_group_id: p.lag_group_id ?? null,
    connected_allocation_id: p.connected_allocation_id ?? null,
    poe: p.poe === null || p.poe === undefined ? null : JSON.stringify(p.poe),
    helper_usage: p.helper_usage ?? null,
    helper_label: p.helper_label ?? null,
    show_in_helper_list: p.show_in_helper_list ?? null
  }
}

function portUpdateInput(p: Partial<Omit<Port, 'id' | 'unit' | 'index'>>) {
  const out: Record<string, unknown> = {}
  if (p.label !== undefined) out.label = p.label ?? null
  if (p.type !== undefined) out.type = p.type
  if (p.speed !== undefined) out.speed = p.speed ?? null
  if (p.status !== undefined) out.status = p.status
  if (p.port_mode !== undefined) out.port_mode = p.port_mode ?? null
  if (p.access_vlan !== undefined) out.access_vlan = p.access_vlan ?? null
  if (p.native_vlan !== undefined) out.native_vlan = p.native_vlan ?? null
  if (p.tagged_vlans !== undefined) out.tagged_vlans = JSON.stringify(p.tagged_vlans)
  if (p.connected_device !== undefined) out.connected_device = p.connected_device ?? null
  if (p.connected_device_id !== undefined) out.connected_device_id = p.connected_device_id ?? null
  if (p.connected_port_id !== undefined) out.connected_port_id = p.connected_port_id ?? null
  if (p.connected_port !== undefined) out.connected_port = p.connected_port ?? null
  if (p.description !== undefined) out.description = p.description ?? null
  if (p.mac_address !== undefined) out.mac_address = p.mac_address ?? null
  if (p.lag_group_id !== undefined) out.lag_group_id = p.lag_group_id ?? null
  if (p.connected_allocation_id !== undefined) out.connected_allocation_id = p.connected_allocation_id ?? null
  if (p.poe !== undefined) out.poe = p.poe === null ? null : JSON.stringify(p.poe)
  if (p.helper_usage !== undefined) out.helper_usage = p.helper_usage ?? null
  if (p.helper_label !== undefined) out.helper_label = p.helper_label ?? null
  if (p.show_in_helper_list !== undefined) out.show_in_helper_list = p.show_in_helper_list ?? null
  return out
}

type PortRowT = import('@prisma/client').Port

const hasLinkValue = (v: string | null | undefined): v is string => typeof v === 'string' && v !== ''
const isClearValue = (v: string | null | undefined): boolean => v === null || v === ''

async function bumpSwitch(tx: TxClient, switchId: string, sourceSwitchId: string, at: string): Promise<void> {
  if (switchId === sourceSwitchId) return
  await tx.switch.update({ where: { id: switchId }, data: { updated_at: at } })
}

async function clearPeerLink(tx: TxClient, peerId: string, expectedSwitchId: string, expectedPortId: string, sourceSwitchId: string, at: string): Promise<void> {
  const peer = await tx.port.findUnique({ where: { id: peerId } })
  if (!peer || peer.connected_device_id !== expectedSwitchId || peer.connected_port_id !== expectedPortId) return
  await tx.port.update({ where: { id: peerId }, data: { connected_device: null, connected_device_id: null, connected_port: null, connected_port_id: null } })
  await bumpSwitch(tx, peer.switch_id, sourceSwitchId, at)
}

/**
 * Keeps the reciprocal peer connection in sync after a local port update. Only runs when the
 * request explicitly carries connected_device_id / connected_port_id. Writes only the four
 * connection fields (plus an allocation link the peer displaced) and never touches VLAN/mode.
 */
async function reconcilePortLink(
  tx: TxClient,
  sw: { id: string; name: string },
  oldPort: PortRowT,
  localRow: PortRowT,
  portData: { connected_device_id?: string | null; connected_port_id?: string | null },
  clearRequested: boolean,
  at: string
): Promise<void> {
  const oldDev = oldPort.connected_device_id
  const oldPortId = oldPort.connected_port_id
  const hadOld = hasLinkValue(oldDev) && hasLinkValue(oldPortId)
  const newDev = clearRequested ? null : (portData.connected_device_id !== undefined ? portData.connected_device_id : oldDev) ?? null
  const newPortId = clearRequested ? null : (portData.connected_port_id !== undefined ? portData.connected_port_id : oldPortId) ?? null
  const hasNew = hasLinkValue(newDev) && hasLinkValue(newPortId)

  let peer: PortRowT | null = null
  if (hasNew) {
    if (newPortId === localRow.id) throw createError({ statusCode: 400, statusMessage: 'A port cannot be connected to itself' })
    peer = await tx.port.findUnique({ where: { id: newPortId } })
    if (!peer) throw createError({ statusCode: 404, statusMessage: 'Connected port not found' })
    if (peer.switch_id !== newDev) throw createError({ statusCode: 409, statusMessage: 'Connected port does not belong to the connected switch' })
    const unchanged = hadOld && oldDev === newDev && oldPortId === newPortId
    const healthy = peer.connected_device_id === sw.id && peer.connected_port_id === localRow.id
    if (unchanged && healthy) return
    if (peer.lag_group_id || localRow.lag_group_id) {
      throw createError({ statusCode: 409, statusMessage: 'LAG member ports are connected through the LAG group' })
    }
  }

  const sameOldNew = hadOld && hasNew && oldDev === newDev && oldPortId === newPortId
  if (hadOld && !sameOldNew) {
    await clearPeerLink(tx, oldPortId, sw.id, localRow.id, sw.id, at)
  }
  if (!peer || !hasNew) return

  if (hasLinkValue(peer.connected_port_id) && peer.connected_port_id !== localRow.id && hasLinkValue(peer.connected_device_id)) {
    const partner = await tx.port.findUnique({ where: { id: peer.connected_port_id } })
    if (partner && partner.switch_id === peer.connected_device_id && partner.connected_device_id === peer.switch_id && partner.connected_port_id === peer.id) {
      await clearPeerLink(tx, partner.id, peer.switch_id, peer.id, sw.id, at)
    }
  }

  await tx.port.update({
    where: { id: peer.id },
    data: {
      connected_device: sw.name,
      connected_device_id: sw.id,
      connected_port: localRow.label ?? `${localRow.unit}/${localRow.index}`,
      connected_port_id: localRow.id,
      ...(peer.connected_allocation_id ? { connected_allocation_id: null } : {})
    }
  })
  await bumpSwitch(tx, peer.switch_id, sw.id, at)
}

function generatePortLabel(blockLabel: string | undefined, unitNumber: number, portIndex: number): string {
  if (!blockLabel) return `${unitNumber}/${portIndex}`
  return blockLabel.match(/[/\-:.]$/) ? `${blockLabel}${portIndex}` : `${blockLabel} ${unitNumber}/${portIndex}`
}

function portLayoutKey(port: { unit: number; index: number; type: string }): string {
  return `${port.unit}:${port.index}:${port.type}`
}

function hasTemplateOwnedLabel(
  port: { unit: number; index: number; label: string | null },
  oldTemplateLabel: string | undefined
): boolean {
  if (port.label === null) return true
  if (port.label === `${port.unit}/${port.index}`) return true
  return oldTemplateLabel !== undefined && port.label === oldTemplateLabel
}

async function cleanupLagMembershipForDeletedPorts(tx: TxClient, switchId: string, deletingPortIds: string[]): Promise<void> {
  if (deletingPortIds.length === 0) return

  const deletingPorts = await tx.port.findMany({
    where: { id: { in: deletingPortIds } },
    select: { lag_group_id: true }
  })
  const localLagIds = new Set(deletingPorts.map(port => port.lag_group_id).filter((id): id is string => Boolean(id)))

  for (const lagId of localLagIds) {
    const lag = await tx.lagGroup.findUnique({ where: { id: lagId }, select: { id: true, switch_id: true, remote_device_id: true } })
    if (!lag) continue

    const remaining = await tx.port.count({
      where: {
        lag_group_id: lagId,
        id: { notIn: deletingPortIds }
      }
    })
    if (remaining >= 2) continue

    await tx.port.updateMany({
      where: {
        lag_group_id: lagId,
        id: { notIn: deletingPortIds }
      },
      data: { lag_group_id: null }
    })
    await tx.lagGroup.delete({ where: { id: lagId } })

    if (lag.remote_device_id) {
      const mirrorCandidates = await tx.lagGroup.findMany({
        where: {
          switch_id: lag.remote_device_id,
          remote_device_id: lag.switch_id
        },
        select: { id: true }
      })
      if (mirrorCandidates.length === 1) {
        await tx.lagGroup.update({
          where: { id: mirrorCandidates[0]!.id },
          data: { remote_device: null, remote_device_id: null }
        })
      }
    }
  }
}

async function generatePortsFromTemplate(templateId: string, stackSize: number = 1): Promise<Port[]> {
  const template = await layoutTemplateRepository.getById(templateId)
  if (!template) return []

  const ports: Port[] = []
  const baseUnits = template.units

  for (let member = 1; member <= stackSize; member++) {
    for (const unit of baseUnits) {
      const unitOffset = (member - 1) * baseUnits.length
      for (const block of unit.blocks) {
        const memberLabel = block.label ? incrementMemberLabel(block.label, member) : block.label

        for (let i = 0; i < block.count; i++) {
          const portIndex = block.start_index + i
          ports.push({
            id: randomUUID(),
            unit: unit.unit_number + unitOffset,
            index: portIndex,
            label: generatePortLabel(memberLabel, unit.unit_number + unitOffset, portIndex),
            type: block.type,
            speed: block.default_speed as PortSpeed | undefined,
            status: 'down',
            tagged_vlans: [],
            ...(block.poe ? { poe: { ...block.poe } } : {})
          })
        }
      }
    }
  }
  return ports
}

function normalizeConfiguredVlans(vlans: number[]): number[] {
  return [...new Set(vlans)]
    .filter(v => Number.isInteger(v) && v >= 1 && v <= 4094)
    .sort((a, b) => a - b)
}

/**
 * If the switch's management_ip falls inside a known network, ensure the
 * matching IpAllocation reflects this switch as its owner. Best-effort —
 * errors are logged but do not interrupt the caller. Runs inside the caller's
 * transaction if a tx is supplied.
 */
async function syncManagementIpAllocation(
  tx: TxClient,
  switchId: string,
  switchName: string,
  newIp: string | undefined,
  oldIp: string | undefined,
  scope: { siteId: string; oldSiteId?: string; oldName?: string }
): Promise<void> {
  try {
    // Networks may overlap or repeat across VLANs, so the new target is only used when
    // exactly one IPv4 network of the switch's site contains the IP; otherwise skip.
    const uniqueSiteNetwork = async (siteId: string, ip: string) => {
      const nets = (await tx.network.findMany({ where: { site_id: siteId, address_family: 4 }, select: { id: true, subnet: true } }))
        .filter(n => isIPInSubnet(ip, n.subnet))
      if (nets.length !== 1) {
        if (nets.length > 1) console.warn(`[ezSWM] syncManagementIpAllocation(${switchId}): ${ip} matches ${nets.length} networks in site, skipped`)
        return null
      }
      return nets[0]!
    }

    const oldSiteId = scope.oldSiteId ?? scope.siteId
    if (oldIp && (oldIp !== newIp || oldSiteId !== scope.siteId)) {
      // No network guessing: only this switch's exact marker row for the old IP in the old site
      // is removed; with overlapping networks any other row stays untouched.
      await tx.ipAllocation.deleteMany({
        where: {
          ip_address: oldIp,
          description: `Management IP for switch: ${scope.oldName ?? switchName}`,
          network: { site_id: oldSiteId, address_family: 4 }
        }
      })
    }

    if (!newIp || !isValidIPv4(newIp)) return

    const matchingNetwork = await uniqueSiteNetwork(scope.siteId, newIp)
    if (!matchingNetwork) return

    const now = new Date().toISOString()
    const desc = `Management IP for switch: ${switchName}`

    const existing = await tx.ipAllocation.findFirst({ where: { network_id: matchingNetwork.id, ip_address: newIp } })
    if (existing) {
      // Known risk (unchanged behavior): an ordinary allocation of the same IP in the
      // target network is re-labelled as this switch's management IP.
      await tx.ipAllocation.update({
        where: { id: existing.id },
        data: {
          hostname: switchName,
          device_type: 'switch',
          description: desc,
          updated_at: now
        }
      })
    } else {
      await tx.ipAllocation.create({
        data: {
          id: randomUUID(),
          network_id: matchingNetwork.id,
          ip_address: newIp,
          hostname: switchName,
          device_type: 'switch',
          description: desc,
          status: 'active',
          created_at: now,
          updated_at: now
        }
      })
    }
  } catch (err) {
    console.warn(`[ezSWM] syncManagementIpAllocation(${switchId}) failed (best-effort):`, err)
  }
}

const includePorts = { ports: { orderBy: [{ unit: 'asc' as const }, { index: 'asc' as const }] } }

async function uniqueSwitchSlug(siteId: string, desired: string, excludeId?: string): Promise<string> {
  return resolveSlugCollision(desired, async (candidate) => {
    const found = await prisma.switch.findUnique({
      where: { site_id_slug: { site_id: siteId, slug: candidate } }
    })
    if (!found) return false
    return excludeId !== found.id
  })
}

async function ensureGroupBelongsToSite(tx: TxClient, siteId: string, groupId: string | null | undefined): Promise<string | null> {
  if (groupId === undefined || groupId === null) return groupId ?? null
  const group = await tx.switchGroup.findUnique({ where: { id: groupId }, select: { site_id: true } })
  if (!group || group.site_id !== siteId) {
    throw createError({ statusCode: 422, message: 'Switch group does not belong to this site' })
  }
  return groupId
}

export const switchRepository = {
  async list(siteId?: string): Promise<Switch[]> {
    const rows = await prisma.switch.findMany({
      where: siteId ? { site_id: siteId } : undefined,
      include: includePorts,
      orderBy: [{ sort_order: 'asc' }, { name: 'asc' }]
    })
    return rows.map(rowToSwitch)
  },

  async updateSortOrder(order: string[]): Promise<void> {
    await prisma.$transaction(
      order.map((id, i) => prisma.switch.update({ where: { id }, data: { sort_order: i } }))
    )
  },

  /**
   * Lookup by primary key. Falls back to a *globally unique* slug match so that
   * `/sites/<slug>/switches/<switch-slug>` works without the caller needing to
   * pass an explicit site context. If the slug exists in multiple sites (a
   * conflict the schema allows because `(site_id, slug)` is per-site unique),
   * the lookup returns `null` — callers that know the site context should use
   * `getBySlug(siteId, slug)` instead.
   */
  async getById(identifier: string): Promise<Switch | null> {
    const byPk = await prisma.switch.findUnique({ where: { id: identifier }, include: includePorts })
    if (byPk) return rowToSwitch(byPk)
    const matches = await prisma.switch.findMany({ where: { slug: identifier }, include: includePorts })
    if (matches.length === 1) return rowToSwitch(matches[0]!)
    return null
  },

  async getBySlug(siteId: string, slug: string): Promise<Switch | null> {
    const row = await prisma.switch.findUnique({
      where: { site_id_slug: { site_id: siteId, slug } },
      include: includePorts
    })
    return row ? rowToSwitch(row) : null
  },

  /**
   * Resolve a route param that may hold either a UUID id or a site-scoped slug.
   * Falls back to id-only when no siteId is available (e.g. /api/switches/[id]
   * routes that don't pin the lookup to a site).
   */
  async getByIdOrSlug(identifier: string, siteId?: string): Promise<Switch | null> {
    // When a site is known, try the per-site slug first — that disambiguates
    // the case where the same slug exists on multiple sites (per-site unique,
    // not globally), which would otherwise make `getById` return null.
    if (siteId) {
      const scoped = await this.getBySlug(siteId, identifier)
      if (scoped) return scoped
    }
    return this.getById(identifier)
  },

  async create(data: Omit<Switch, 'id' | 'slug' | 'ports' | 'created_at' | 'updated_at' | 'is_favorite' | 'group_id'> & { slug?: string; group_id?: string | null }): Promise<Switch> {
    // site_id may arrive as a UUID or a slug; resolve before any lookups.
    const siteUuid = await resolveSiteIdToUuid(data.site_id)

    const nameClash = await prisma.switch.findFirst({
      where: { site_id: siteUuid, name: data.name }
    })
    if (nameClash) {
      throw createError({ statusCode: 409, message: `Switch name '${data.name}' already exists in this site` })
    }

    const desiredSlug = data.slug ? slugify(data.slug) : slugify(data.name)
    const slug = await uniqueSwitchSlug(siteUuid, desiredSlug)

    const ports = data.layout_template_id
      ? await generatePortsFromTemplate(data.layout_template_id, data.stack_size ?? 1)
      : []

    const now = new Date().toISOString()
    const newId = randomUUID()

    const result = await prisma.$transaction(async (tx) => {
      const groupId = await ensureGroupBelongsToSite(tx, siteUuid, data.group_id)

      await tx.switch.create({
        data: {
          id: newId,
          site_id: siteUuid,
          slug,
          name: data.name,
          model: data.model ?? null,
          manufacturer: data.manufacturer ?? null,
          serial_number: data.serial_number ?? null,
          location: data.location ?? null,
          rack_position: data.rack_position ?? null,
          management_ip: data.management_ip ?? null,
          management_protocol: data.management_protocol ?? 'https',
          management_url: data.management_url ?? null,
          firmware_version: data.firmware_version ?? null,
          layout_template_id: data.layout_template_id ?? null,
          group_id: groupId,
          stack_size: data.stack_size ?? null,
          role: data.role ?? null,
          tags: JSON.stringify(data.tags ?? []),
          configured_vlans: JSON.stringify([]),
          is_favorite: false,
          sort_order: data.sort_order ?? null,
          notes: data.notes ?? null,
          created_at: now,
          updated_at: now
        }
      })

      if (ports.length > 0) {
        await tx.port.createMany({
          data: ports.map(p => ({ switch_id: newId, ...portCreateInput(p as Parameters<typeof portCreateInput>[0]) }))
        })
      }

      if (data.management_ip) {
        await syncManagementIpAllocation(tx, newId, data.name, data.management_ip, undefined, { siteId: siteUuid })
      }

      const row = await tx.switch.findUniqueOrThrow({ where: { id: newId }, include: includePorts })
      return rowToSwitch(row)
    })

    return result
  },

  async update(idOrSlug: string, data: Partial<Omit<Switch, 'id' | 'ports' | 'created_at'>>, siteId?: string): Promise<Switch> {
    // Accept either a UUID or a slug. When a site is known, try the per-site
    // slug first so callers on /sites/<site>/switches/<slug> can resolve even
    // when the slug isn't globally unique.
    let current = null
    if (siteId) {
      current = await prisma.switch.findUnique({
        where: { site_id_slug: { site_id: siteId, slug: idOrSlug } },
        include: includePorts
      })
    }
    if (!current) current = await prisma.switch.findUnique({ where: { id: idOrSlug }, include: includePorts })
    if (!current) {
      const matches = await prisma.switch.findMany({ where: { slug: idOrSlug }, include: includePorts })
      if (matches.length === 1) current = matches[0]!
    }
    if (!current) {
      throw createError({ statusCode: 404, message: 'Switch not found' })
    }
    const id = current.id
    const expectedUpdatedAt = (data as Partial<{ expected_updated_at: string }>).expected_updated_at
    const targetSiteId = data.site_id !== undefined
      ? await resolveSiteIdToUuid(data.site_id)
      : current.site_id

    if (data.name && (data.name !== current.name || targetSiteId !== current.site_id)) {
      const clash = await prisma.switch.findFirst({
        where: { site_id: targetSiteId, name: data.name, NOT: { id } }
      })
      if (clash) {
        throw createError({ statusCode: 409, message: `Switch name '${data.name}' already exists in this site` })
      }
    }

    // Slug resolution: see siteRepository.update for the full rationale.
    let slug: string | undefined
    if (data.slug !== undefined && data.slug !== current.slug) {
      slug = await uniqueSwitchSlug(targetSiteId, slugify(data.slug), id)
    } else if ((data.name !== undefined && data.name !== current.name) || (data.site_id !== undefined && targetSiteId !== current.site_id)) {
      slug = await uniqueSwitchSlug(targetSiteId, slugify(data.name ?? current.name), id)
    }

    const templateChanged = data.layout_template_id !== undefined && data.layout_template_id !== current.layout_template_id
    const stackChanged = data.stack_size !== undefined
      ? ((data.stack_size ?? 1) !== ((current.stack_size ?? 1)))
      : false
    const regeneratePorts = templateChanged || stackChanged
    const newTemplateId = data.layout_template_id ?? current.layout_template_id
    const newStackSize = data.stack_size ?? current.stack_size ?? 1
    const shouldReconcileTemplateSwitch = templateChanged && !stackChanged && Boolean(newTemplateId)
    const newPorts = regeneratePorts && newTemplateId
      ? await generatePortsFromTemplate(newTemplateId, newStackSize)
      : null
    const oldTemplatePorts = shouldReconcileTemplateSwitch && current.layout_template_id
      ? await generatePortsFromTemplate(current.layout_template_id, current.stack_size ?? 1)
      : []
    const oldTemplateLabelByKey = new Map(oldTemplatePorts.map(port => [portLayoutKey(port), port.label]))

    const oldManagementIp = current.management_ip
    const oldName = current.name

    const updated = await prisma.$transaction(async (tx) => {
      const currentInTx = await tx.switch.findUnique({ where: { id }, select: { updated_at: true } })
      if (!currentInTx) throw createError({ statusCode: 404, message: 'Switch not found' })
      if (expectedUpdatedAt && currentInTx.updated_at !== expectedUpdatedAt) {
        throw createError({
          statusCode: 409,
          statusMessage: 'Switch was modified since page load',
          data: { current_updated_at: currentInTx.updated_at }
        })
      }

      const groupId = await ensureGroupBelongsToSite(
        tx,
        targetSiteId,
        data.group_id !== undefined ? data.group_id : (current.group_id ?? null)
      )

      await tx.switch.update({
        where: { id },
        data: {
          ...(data.site_id !== undefined ? { site_id: targetSiteId } : {}),
          ...(data.name !== undefined ? { name: data.name } : {}),
          ...(data.model !== undefined ? { model: data.model ?? null } : {}),
          ...(data.manufacturer !== undefined ? { manufacturer: data.manufacturer ?? null } : {}),
          ...(data.serial_number !== undefined ? { serial_number: data.serial_number ?? null } : {}),
          ...(data.location !== undefined ? { location: data.location ?? null } : {}),
          ...(data.rack_position !== undefined ? { rack_position: data.rack_position ?? null } : {}),
          ...(data.management_ip !== undefined ? { management_ip: data.management_ip ?? null } : {}),
          ...(data.management_protocol !== undefined ? { management_protocol: data.management_protocol ?? 'https' } : {}),
          ...(data.management_url !== undefined ? { management_url: data.management_url ?? null } : {}),
          ...(data.firmware_version !== undefined ? { firmware_version: data.firmware_version ?? null } : {}),
          ...(data.layout_template_id !== undefined ? { layout_template_id: data.layout_template_id ?? null } : {}),
          ...(data.group_id !== undefined || (data.site_id !== undefined && targetSiteId !== current.site_id) ? { group_id: groupId } : {}),
          ...(data.stack_size !== undefined ? { stack_size: data.stack_size ?? null } : {}),
          ...(data.role !== undefined ? { role: data.role ?? null } : {}),
          ...(data.tags !== undefined ? { tags: JSON.stringify(data.tags) } : {}),
          ...(data.configured_vlans !== undefined ? { configured_vlans: JSON.stringify(normalizeConfiguredVlans(data.configured_vlans)) } : {}),
          ...(data.is_favorite !== undefined ? { is_favorite: data.is_favorite } : {}),
          ...(data.sort_order !== undefined ? { sort_order: data.sort_order ?? null } : {}),
          ...(data.notes !== undefined ? { notes: data.notes ?? null } : {}),
          ...(slug !== undefined ? { slug } : {}),
          updated_at: new Date().toISOString()
        }
      })

      if (newPorts) {
        if (shouldReconcileTemplateSwitch) {
          const currentPorts = await tx.port.findMany({
            where: { switch_id: id },
            orderBy: [{ unit: 'asc' }, { index: 'asc' }]
          })
          const consumed = new Set<string>()
          const labelUpdates: Array<{ id: string; label: string }> = []
          const inserts: Port[] = []

          for (const expectedPort of newPorts) {
            const existing = currentPorts.find(port =>
              !consumed.has(port.id)
              && port.unit === expectedPort.unit
              && port.index === expectedPort.index
              && port.type === expectedPort.type
            )
            if (!existing) {
              inserts.push(expectedPort)
              continue
            }

            consumed.add(existing.id)
            const oldTemplateLabel = oldTemplateLabelByKey.get(portLayoutKey(existing))
            if (
              hasTemplateOwnedLabel(existing, oldTemplateLabel)
              && existing.label !== expectedPort.label
            ) {
              labelUpdates.push({ id: existing.id, label: expectedPort.label ?? `${expectedPort.unit}/${expectedPort.index}` })
            }
          }

          const deletingIds = currentPorts
            .filter(port => !consumed.has(port.id))
            .map(port => port.id)

          if (deletingIds.length > 0) {
            await cleanupLagMembershipForDeletedPorts(tx, id, deletingIds)
            await clearPeerLinksForDeletedPorts(tx, deletingIds)
            await tx.port.deleteMany({ where: { id: { in: deletingIds } } })
          }

          for (const update of labelUpdates) {
            await tx.port.update({ where: { id: update.id }, data: { label: update.label } })
            await tx.port.updateMany({
              where: { connected_port_id: update.id, connected_device_id: id },
              data: { connected_port: update.label }
            })
          }

          if (inserts.length > 0) {
            await tx.port.createMany({
              data: inserts.map(port => ({ switch_id: id, ...portCreateInput(port as Parameters<typeof portCreateInput>[0]) }))
            })
          }
        } else {
          const deletingIds = (await tx.port.findMany({ where: { switch_id: id }, select: { id: true } })).map(port => port.id)
          await clearPeerLinksForDeletedPorts(tx, deletingIds)
          await tx.port.deleteMany({ where: { switch_id: id } })
          await tx.port.createMany({
            data: newPorts.map(p => ({ switch_id: id, ...portCreateInput(p as Parameters<typeof portCreateInput>[0]) }))
          })
        }
      }

      const newManagementIp = data.management_ip !== undefined ? (data.management_ip ?? undefined) : (oldManagementIp ?? undefined)
      const newName = data.name ?? oldName
      if (newManagementIp !== (oldManagementIp ?? undefined) || (newName !== oldName && newManagementIp) || (targetSiteId !== current.site_id && (newManagementIp || oldManagementIp))) {
        await syncManagementIpAllocation(tx, id, newName, newManagementIp, oldManagementIp ?? undefined, { siteId: targetSiteId, oldSiteId: current.site_id, oldName })
      }

      const row = await tx.switch.findUniqueOrThrow({ where: { id }, include: includePorts })
      return rowToSwitch(row)
    })

    return updated
  },

  async updatePort(idOrSlug: string, portId: string, data: Partial<Omit<Port, 'id' | 'unit' | 'index'>>): Promise<Port> {
    // Accept either a UUID or a globally-unique slug; resolve to the real PK
    // before the transaction so the `where: { id }` clauses below match.
    const target = await this.getById(idOrSlug)
    if (!target) throw createError({ statusCode: 404, statusMessage: 'Switch not found' })
    const switchId = target.id

    const updated = await prisma.$transaction(async (tx) => {
      const oldPort = await tx.port.findUnique({ where: { id: portId } })
      if (!oldPort || oldPort.switch_id !== switchId) {
        throw createError({ statusCode: 404, message: 'Port not found' })
      }

      // Remove old bidirectional link if changed/removed.
      if (oldPort.connected_device_id && oldPort.connected_port_id) {
        const deviceChanged = data.connected_device_id !== undefined && data.connected_device_id !== oldPort.connected_device_id
        const portChanged = data.connected_port_id !== undefined && data.connected_port_id !== oldPort.connected_port_id
        const removed = data.connected_device_id === null || data.connected_device_id === undefined
        if (removed || deviceChanged || portChanged) {
          await tx.port.update({
            where: { id: oldPort.connected_port_id },
            data: {
              connected_device: null,
              connected_device_id: null,
              connected_port_id: null,
              connected_port: null
            }
          }).catch(() => { /* remote port may not exist anymore */ })
        }
      }

      const updatedRow = await tx.port.update({
        where: { id: portId },
        data: portUpdateInput(data)
      })

      // Add new bidirectional link if specified.
      if (data.connected_device_id && data.connected_port_id) {
        const localSwitch = await tx.switch.findUnique({ where: { id: switchId } })
        await tx.port.update({
          where: { id: data.connected_port_id },
          data: {
            connected_device: localSwitch?.name ?? null,
            connected_device_id: switchId,
            connected_port_id: portId,
            connected_port: updatedRow.label,
            connected_allocation_id: null,
            ...(updatedRow.speed !== null ? { speed: updatedRow.speed } : {}),
            ...(updatedRow.native_vlan !== null ? { native_vlan: updatedRow.native_vlan } : {}),
            tagged_vlans: updatedRow.tagged_vlans,
            ...(updatedRow.status === 'up' ? { status: 'up' } : {})
          }
        }).catch(() => { /* remote port may not exist */ })
      }

      await tx.switch.update({
        where: { id: switchId },
        data: { updated_at: new Date().toISOString() }
      })

      return updatedRow
    })

    return rowToPort(updated)
  },

  // Reset a port to defaults: clear all user-set config and sever the
  // bidirectional connection link on both ends. Unlike updatePort (PATCH
  // semantics, where `undefined` means "leave unchanged"), this writes explicit
  // `null`s so the fields are actually cleared. The peer's own config is kept —
  // only the link is removed (NetBox cable-removal semantics).
  async resetPort(
    idOrSlug: string,
    portId: string,
    options: { resetCounterpart?: boolean; expectedCounterpartPortId?: string } = {}
  ): Promise<Port> {
    const target = await this.getById(idOrSlug)
    if (!target) throw createError({ statusCode: 404, statusMessage: 'Switch not found' })
    const switchId = target.id

    const updated = await prisma.$transaction(async (tx) => {
      const oldPort = await tx.port.findUnique({ where: { id: portId } })
      if (!oldPort || oldPort.switch_id !== switchId) {
        throw createError({ statusCode: 404, message: 'Port not found' })
      }

      // LAG members are managed through the LAG editor only; never reset (or auto-detach) them directly.
      if (oldPort.lag_group_id) {
        throw createError({
          statusCode: 409,
          message: 'LAG member ports must be managed through the LAG editor',
          data: { reason: 'lag_member_reset_forbidden' }
        })
      }

      const updatedAt = new Date().toISOString()

      if (options.resetCounterpart) {
        // Opt-in: validate the whole counterpart BEFORE any write, then reset both Access ports.
        const conflict = (message: string) => createError({ statusCode: 409, statusMessage: message })
        if (oldPort.port_mode !== 'access' || oldPort.lag_group_id) throw conflict('Counterpart reset requires an Access port that is not in a LAG')
        if (!oldPort.connected_device_id || !oldPort.connected_port_id) throw conflict('Port has no connected counterpart')
        if (!options.expectedCounterpartPortId || options.expectedCounterpartPortId !== oldPort.connected_port_id) throw conflict('Counterpart changed since it was displayed')
        if (oldPort.connected_port_id === oldPort.id) throw conflict('Counterpart is the port itself')
        const peer = await tx.port.findUnique({ where: { id: oldPort.connected_port_id } })
        if (!peer || peer.switch_id !== oldPort.connected_device_id) throw conflict('Counterpart port is missing or belongs to another switch')
        if (peer.connected_device_id !== switchId || peer.connected_port_id !== oldPort.id) throw conflict('Counterpart does not point back to this port')
        if (peer.port_mode !== 'access' || peer.lag_group_id) throw conflict('Counterpart must be an Access port that is not in a LAG')

        await tx.port.update({
          where: { id: peer.id },
          data: {
            status: 'down', speed: null, port_mode: null, access_vlan: null, native_vlan: null, tagged_vlans: '[]',
            connected_device: null, connected_device_id: null, connected_port_id: null, connected_port: null,
            connected_allocation_id: null, description: null, mac_address: null
          }
        })
        if (peer.switch_id !== switchId) {
          await tx.switch.update({ where: { id: peer.switch_id }, data: { updated_at: updatedAt } })
        }
      } else if (oldPort.connected_device_id && oldPort.connected_port_id) {
        // Sever the reciprocal link on the peer port (config there is kept).
        await tx.port.update({
          where: { id: oldPort.connected_port_id },
          data: {
            connected_device: null,
            connected_device_id: null,
            connected_port_id: null,
            connected_port: null
          }
        }).catch(() => { /* remote port may not exist anymore */ })
      }

      // Clear the local port explicitly.
      const row = await tx.port.update({
        where: { id: portId },
        data: {
          status: 'down',
          speed: null,
          port_mode: null,
          access_vlan: null,
          native_vlan: null,
          tagged_vlans: '[]',
          connected_device: null,
          connected_device_id: null,
          connected_port_id: null,
          connected_port: null,
          connected_allocation_id: null,
          description: null,
          mac_address: null
        }
      })

      await tx.switch.update({
        where: { id: switchId },
        data: { updated_at: updatedAt }
      })

      return row
    })

    return rowToPort(updated)
  },

  async bulkUpdatePorts(
    idOrSlug: string,
    portIds: string[],
    updates: Partial<Omit<Port, 'id' | 'unit' | 'index'>>,
    options: { expectedUpdatedAt?: string } = {}
  ): Promise<Port[]> {
    // Accept either a UUID or a globally-unique slug; resolve to the real PK
    // before the transaction so the `where: { id }` clauses below match.
    const target = await this.getById(idOrSlug)
    if (!target) throw createError({ statusCode: 404, statusMessage: 'Switch not found' })
    const switchId = target.id

    const updated = await prisma.$transaction(async (tx) => {
      const sw = await tx.switch.findUnique({ where: { id: switchId }, select: { updated_at: true } })
      if (!sw) throw createError({ statusCode: 404, statusMessage: 'Switch not found' })

      if (options.expectedUpdatedAt && sw.updated_at !== options.expectedUpdatedAt) {
        throw createError({
          statusCode: 409,
          statusMessage: 'Switch was modified since page load',
          data: { current_updated_at: sw.updated_at }
        })
      }

      const requested = await tx.port.findMany({
        where: { id: { in: portIds } },
        select: { id: true, switch_id: true }
      })
      if (requested.length !== portIds.length) {
        const found = new Set(requested.map(port => port.id))
        const missing = portIds.find(id => !found.has(id))
        throw createError({ statusCode: 404, statusMessage: `Port ${missing} not found` })
      }
      const foreign = requested.find(port => port.switch_id !== switchId)
      if (foreign) {
        throw createError({ statusCode: 409, statusMessage: `Port ${foreign.id} does not belong to this switch` })
      }

      const rows: PortRow[] = []
      for (const portId of portIds) {
        const row = await tx.port.update({ where: { id: portId }, data: portUpdateInput(updates) })
        rows.push(row)
      }
      await tx.switch.update({ where: { id: switchId }, data: { updated_at: new Date().toISOString() } })
      return rows
    })
    return updated.map(rowToPort)
  },

  async applyPortVlanUpdate(
    idOrSlug: string,
    portId: string,
    portData: Partial<Omit<Port, 'id' | 'unit' | 'index'>>,
    options: { expectedUpdatedAt?: string; siteVlanIds?: number[]; counterpartStatus?: { targetStatus: 'up' | 'down'; expectedPortId: string; expectedStatus: 'up' | 'down'; expectedPeerSwitchUpdatedAt: string } } = {}
  ): Promise<{ port: Port; updatedAt: string; vlansAddedToSwitch: number[] }> {
    // Accept either a UUID or a globally-unique slug; resolve to the real PK
    // before the transaction so the `where: { id }` clauses below match.
    const target = await this.getById(idOrSlug)
    if (!target) throw createError({ statusCode: 404, statusMessage: 'Switch not found' })
    const switchId = target.id

    return prisma.$transaction(async (tx) => {
      const sw = await tx.switch.findUnique({ where: { id: switchId } })
      if (!sw) throw createError({ statusCode: 404, statusMessage: 'Switch not found' })

      if (options.expectedUpdatedAt && sw.updated_at !== options.expectedUpdatedAt) {
        throw createError({
          statusCode: 409,
          statusMessage: 'Switch was modified since page load',
          data: { current_updated_at: sw.updated_at }
        })
      }

      const port = await tx.port.findUnique({ where: { id: portId } })
      if (!port || port.switch_id !== switchId) throw createError({ statusCode: 404, statusMessage: 'Port not found' })

      // Optional counterpart status intent (Up or Down): validate the whole intent BEFORE any write (same transaction).
      const csu = options.counterpartStatus
      const counterpartConflict = (message: string) => createError({ statusCode: 409, message, data: { reason: 'counterpart_status_conflict' } })
      type StatusPort = { port_mode: string | null; lag_group_id: string | null; status: string; type: string; access_vlan: number | null; native_vlan: number | null; tagged_vlans: string | number[] | null; connected_allocation_id: string | null }
      const upDown = (p: { status: string }) => p.status === 'up' || p.status === 'down'
      const emptyVlans = (v: string | number[] | null) => v == null || v === '' || v === '[]' || (Array.isArray(v) && v.length === 0)
      const accessOk = (p: StatusPort) => p.port_mode === 'access' && !p.lag_group_id && upDown(p) && p.type !== 'console'
      // Status-intent-only: an unconfigured ordinary network port (raw mode NULL, no VLAN config, no allocation).
      const unsetOk = (p: StatusPort) => p.port_mode == null && !p.lag_group_id && upDown(p) && p.type !== 'console' && p.type !== 'management' &&
        p.access_vlan == null && p.native_vlan == null && emptyVlans(p.tagged_vlans) && !p.connected_allocation_id
      const eligible = (p: StatusPort) => accessOk(p) || unsetOk(p)
      const empty = (v: string | null | undefined) => v == null || v === ''
      let peerId: string | null = null
      if (csu) {
        const has = (k: string) => Object.prototype.hasOwnProperty.call(portData, k)
        const effective: StatusPort = {
          port_mode: has('port_mode') ? (portData.port_mode ?? null) : port.port_mode,
          lag_group_id: has('lag_group_id') ? (portData.lag_group_id ?? null) : port.lag_group_id,
          status: has('status') && portData.status ? portData.status : port.status,
          type: port.type,
          access_vlan: has('access_vlan') ? (portData.access_vlan ?? null) : port.access_vlan,
          native_vlan: has('native_vlan') ? (portData.native_vlan ?? null) : port.native_vlan,
          tagged_vlans: has('tagged_vlans') ? (portData.tagged_vlans ?? null) : port.tagged_vlans,
          connected_allocation_id: has('connected_allocation_id') ? (portData.connected_allocation_id ?? null) : port.connected_allocation_id
        }
        if (!eligible(effective)) throw counterpartConflict('Counterpart status change requires an ordinary port that is not in a LAG')
        const targetPortId = has('connected_port_id') ? portData.connected_port_id : port.connected_port_id
        const targetDeviceId = has('connected_device_id') ? portData.connected_device_id : port.connected_device_id
        if (!targetPortId || !targetDeviceId || targetPortId === port.id || targetPortId !== csu.expectedPortId) throw counterpartConflict('Counterpart changed since it was displayed')
        const peer = await tx.port.findUnique({ where: { id: targetPortId } })
        if (!peer || peer.switch_id !== targetDeviceId) throw counterpartConflict('Counterpart port is missing or belongs to another switch')
        if (!eligible(peer)) throw counterpartConflict('Counterpart must be an ordinary port that is not in a LAG')
        const free = empty(peer.connected_device_id) && empty(peer.connected_port_id) && empty(peer.connected_device) && empty(peer.connected_port)
        const pointsBack = peer.connected_device_id === switchId && peer.connected_port_id === portId
        if (!free && !pointsBack) throw counterpartConflict('Counterpart is connected elsewhere')
        const peerSwitch = peer.switch_id === switchId ? sw : await tx.switch.findUnique({ where: { id: peer.switch_id } })
        if (!peerSwitch) throw counterpartConflict('Counterpart switch is missing')
        if (peer.status !== csu.targetStatus) {
          if (peer.status !== csu.expectedStatus) throw counterpartConflict('Counterpart status changed since it was displayed')
          if (peerSwitch.updated_at !== csu.expectedPeerSwitchUpdatedAt) throw counterpartConflict('Counterpart switch was modified since it was displayed')
        }
        peerId = peer.id
      }

      const requestedVlans: number[] = []
      if (portData.access_vlan) requestedVlans.push(portData.access_vlan)
      if (portData.native_vlan) requestedVlans.push(portData.native_vlan)
      if (portData.tagged_vlans) requestedVlans.push(...portData.tagged_vlans)

      if (options.siteVlanIds && requestedVlans.length > 0) {
        for (const vlanId of requestedVlans) {
          if (!options.siteVlanIds.includes(vlanId)) {
            throw createError({ statusCode: 404, statusMessage: `VLAN ${vlanId} does not exist in this site` })
          }
        }
      }

      const configuredVlans = JSON.parse(sw.configured_vlans) as number[]
      const vlansToAdd = requestedVlans.filter(v => !configuredVlans.includes(v))

      const updatedAt = new Date().toISOString()

      if (vlansToAdd.length > 0) {
        await tx.switch.update({
          where: { id: switchId },
          data: {
            configured_vlans: JSON.stringify(normalizeConfiguredVlans([...configuredVlans, ...vlansToAdd])),
            updated_at: updatedAt
          }
        })
      } else {
        await tx.switch.update({ where: { id: switchId }, data: { updated_at: updatedAt } })
      }

      const linkTouched = portData.connected_device_id !== undefined || portData.connected_port_id !== undefined
      const clearRequested = linkTouched && (isClearValue(portData.connected_device_id) || isClearValue(portData.connected_port_id))
      const localInput = portUpdateInput(portData)
      if (clearRequested) {
        localInput.connected_device_id = null
        localInput.connected_port_id = null
      }
      const updatedPort = await tx.port.update({ where: { id: portId }, data: localInput })
      if (linkTouched) {
        await reconcilePortLink(tx, { id: sw.id, name: sw.name }, port, updatedPort, portData, clearRequested, updatedAt)
      }

      if (csu && peerId) {
        const freshSource = await tx.port.findUnique({ where: { id: portId } })
        const freshPeer = await tx.port.findUnique({ where: { id: peerId } })
        if (!freshSource || !freshPeer || !eligible(freshSource) || !eligible(freshPeer)
          || freshSource.connected_port_id !== freshPeer.id || freshSource.connected_device_id !== freshPeer.switch_id
          || freshPeer.connected_port_id !== freshSource.id || freshPeer.connected_device_id !== switchId) {
          throw counterpartConflict('Counterpart link is not reciprocal')
        }
        if (freshPeer.status !== csu.targetStatus) {
          await tx.port.update({ where: { id: freshPeer.id }, data: { status: csu.targetStatus } })
          if (freshPeer.switch_id !== switchId) await tx.switch.update({ where: { id: freshPeer.switch_id }, data: { updated_at: updatedAt } })
        }
      }

      return {
        port: rowToPort(updatedPort),
        updatedAt,
        vlansAddedToSwitch: vlansToAdd
      }
    })
  },

  async addVlansToSwitch(idOrSlug: string, vlanIds: number[]): Promise<{ addedVlans: number[]; updatedAt: string }> {
    // Accept either a UUID or a globally-unique slug; resolve to the real PK.
    const target = await this.getById(idOrSlug)
    if (!target) throw createError({ statusCode: 404, statusMessage: 'Target switch not found' })
    const switchId = target.id

    return prisma.$transaction(async (tx) => {
      const sw = await tx.switch.findUnique({ where: { id: switchId } })
      if (!sw) throw createError({ statusCode: 404, statusMessage: 'Target switch not found' })

      const configuredVlans = JSON.parse(sw.configured_vlans) as number[]
      const vlansToAdd = vlanIds.filter(v => !configuredVlans.includes(v))
      let updatedAt = sw.updated_at

      if (vlansToAdd.length > 0) {
        updatedAt = new Date().toISOString()
        await tx.switch.update({
          where: { id: switchId },
          data: {
            configured_vlans: JSON.stringify(normalizeConfiguredVlans([...configuredVlans, ...vlansToAdd])),
            updated_at: updatedAt
          }
        })
      }

      return { addedVlans: vlansToAdd, updatedAt }
    })
  },

  async applyConfiguredVlansRemoval(
    idOrSlug: string,
    vlanId: number,
    options: {
      expectedUpdatedAt?: string
      portCleanup?: Array<{
        port_id: string
        field: 'access_vlan' | 'native_vlan' | 'tagged_vlans'
        new_value?: number | null
        action?: 'auto_remove'
      }>
    } = {}
  ): Promise<{ updatedAt: string; portsUpdated: number }> {
    // Accept either a UUID or a globally-unique slug; resolve to the real PK
    // before the transaction so the `where: { id }` clauses below match.
    const target = await this.getById(idOrSlug)
    if (!target) throw createError({ statusCode: 404, statusMessage: 'Switch not found' })
    const switchId = target.id

    return prisma.$transaction(async (tx) => {
      const sw = await tx.switch.findUnique({ where: { id: switchId }, include: includePorts })
      if (!sw) throw createError({ statusCode: 404, statusMessage: 'Switch not found' })

      if (options.expectedUpdatedAt && sw.updated_at !== options.expectedUpdatedAt) {
        throw createError({
          statusCode: 409,
          statusMessage: 'Switch was modified since page load',
          data: { current_updated_at: sw.updated_at }
        })
      }

      const configuredVlans = JSON.parse(sw.configured_vlans) as number[]
      if (!configuredVlans.includes(vlanId)) {
        throw createError({ statusCode: 422, statusMessage: `VLAN ${vlanId} is not in configured_vlans` })
      }

      let portsUpdated = 0
      const handledPortIds = new Set<string>()

      if (options.portCleanup) {
        for (const cleanup of options.portCleanup) {
          const port = sw.ports.find(p => p.id === cleanup.port_id)
          if (!port) continue
          if (cleanup.field === 'tagged_vlans') {
            const tagged = (JSON.parse(port.tagged_vlans) as number[]).filter(v => v !== vlanId)
            await tx.port.update({ where: { id: port.id }, data: { tagged_vlans: JSON.stringify(tagged) } })
          } else if (cleanup.field === 'access_vlan') {
            await tx.port.update({ where: { id: port.id }, data: { access_vlan: cleanup.new_value ?? null } })
          } else if (cleanup.field === 'native_vlan') {
            await tx.port.update({ where: { id: port.id }, data: { native_vlan: cleanup.new_value ?? null } })
          }
          portsUpdated++
          if (cleanup.field === 'tagged_vlans') handledPortIds.add(port.id)
        }
      }

      for (const port of sw.ports) {
        const tagged = JSON.parse(port.tagged_vlans) as number[]
        if (tagged.includes(vlanId) && !handledPortIds.has(port.id)) {
          await tx.port.update({
            where: { id: port.id },
            data: { tagged_vlans: JSON.stringify(tagged.filter(v => v !== vlanId)) }
          })
          portsUpdated++
        }
      }

      const updatedAt = new Date().toISOString()
      await tx.switch.update({
        where: { id: switchId },
        data: {
          configured_vlans: JSON.stringify(normalizeConfiguredVlans(configuredVlans.filter(v => v !== vlanId))),
          updated_at: updatedAt
        }
      })

      return { updatedAt, portsUpdated }
    })
  },

  async duplicate(id: string): Promise<Switch> {
    const original = await this.getById(id)
    if (!original) {
      throw createError({ statusCode: 404, message: 'Switch not found' })
    }

    const existing = await prisma.switch.findMany({ where: { site_id: original.site_id }, select: { name: true } })
    const existingNames = new Set(existing.map(s => s.name))
    let copyName = `${original.name} (Copy)`
    let counter = 1
    while (existingNames.has(copyName)) {
      counter++
      copyName = `${original.name} (Copy ${counter})`
    }

    const now = new Date().toISOString()
    const newSwitchId = randomUUID()
    const newSlug = await uniqueSwitchSlug(original.site_id, slugify(copyName))

    const result = await prisma.$transaction(async (tx) => {
      await tx.switch.create({
        data: {
          id: newSwitchId,
          site_id: original.site_id,
          slug: newSlug,
          name: copyName,
          model: original.model ?? null,
          manufacturer: original.manufacturer ?? null,
          serial_number: original.serial_number ?? null,
          location: original.location ?? null,
          rack_position: original.rack_position ?? null,
          management_ip: original.management_ip ?? null,
          management_protocol: original.management_protocol,
          management_url: original.management_url ?? null,
          firmware_version: original.firmware_version ?? null,
          layout_template_id: original.layout_template_id ?? null,
          group_id: original.group_id ?? null,
          stack_size: original.stack_size ?? null,
          role: original.role ?? null,
          tags: JSON.stringify(original.tags ?? []),
          configured_vlans: JSON.stringify(original.configured_vlans ?? []),
          is_favorite: false,
          sort_order: original.sort_order ?? null,
          notes: original.notes ?? null,
          created_at: now,
          updated_at: now
        }
      })

      if (original.ports.length > 0) {
        await tx.port.createMany({
          data: original.ports.map(p => ({
            switch_id: newSwitchId,
            ...portCreateInput({
              ...p,
              id: randomUUID(),
              connected_device: undefined,
              connected_device_id: undefined,
              connected_port_id: undefined,
              connected_port: undefined,
              connected_allocation_id: undefined
            })
          }))
        })
      }

      const row = await tx.switch.findUniqueOrThrow({ where: { id: newSwitchId }, include: includePorts })
      return rowToSwitch(row)
    })

    return result
  },

  async delete(idOrSlug: string, siteId?: string): Promise<boolean> {
    let sw = null
    if (siteId) {
      sw = await prisma.switch.findUnique({
        where: { site_id_slug: { site_id: siteId, slug: idOrSlug } },
        include: includePorts
      })
    }
    if (!sw) sw = await prisma.switch.findUnique({ where: { id: idOrSlug }, include: includePorts })
    if (!sw) {
      const matches = await prisma.switch.findMany({ where: { slug: idOrSlug }, include: includePorts })
      if (matches.length === 1) sw = matches[0]!
    }
    if (!sw) return false
    const id = sw.id

    await prisma.$transaction(async (tx) => {
      await clearPeerLinksForDeletedPorts(tx, sw.ports.map(port => port.id))

      await tx.lagGroup.updateMany({
        where: { remote_device_id: id },
        data: { remote_device: null, remote_device_id: null }
      })

      // Clean up management IP allocation if any.
      if (sw.management_ip) {
        await syncManagementIpAllocation(tx, id, sw.name, undefined, sw.management_ip, { siteId: sw.site_id })
      }

      // Schema cascades to Port, LagGroup, PublicToken.
      await tx.switch.delete({ where: { id } })
    })

    return true
  }
}
