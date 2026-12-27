import { randomUUID } from 'node:crypto'
import type { Prisma, PrismaClient } from '@prisma/client'
import { prisma } from '../db/client'
import type { IPAllocation } from '../../types/ipAllocation'
import { isValidIPv4, isIPInSubnet, isUsableHostIP, isValidMacAddress, subnetRangeError, parseSubnet, ipToLong } from '../utils/ipv4'
import { ipv6Error, isIpv6InPrefix, looksLikeIpv6, parseIpv6Address } from '../utils/ipv6'
import { hasConflictToken } from './networkRepository'
import { assertDeviceTypeAssignable } from './customDeviceTypeRepository'
import { deleteImpactToken, type DeleteOutcome } from '../utils/deleteImpact'

interface AllocationRow {
  id: string
  network_id: string
  ip_address: string
  hostname: string | null
  mac_address: string | null
  device_type: string | null
  description: string | null
  status: string
  created_at: string
  updated_at: string
}

/** Only the two allocation routes pass this: every other writer must not touch IPv6 networks. */
interface ManualIpv6Option { manualIpv6?: boolean }

type IPAllocationUpdateInput = Partial<Omit<IPAllocation, 'id' | 'created_at'>>

function rowToAllocation(row: AllocationRow): IPAllocation {
  return {
    id: row.id,
    network_id: row.network_id,
    ip_address: row.ip_address,
    hostname: row.hostname ?? undefined,
    mac_address: row.mac_address ?? undefined,
    device_type: row.device_type as IPAllocation['device_type'] | undefined,
    description: row.description ?? undefined,
    status: row.status as IPAllocation['status'],
    created_at: row.created_at,
    updated_at: row.updated_at
  }
}

async function assertDhcpRangeFree(networkId: string, ip: string): Promise<void> {
  const ranges = await prisma.ipRange.findMany({ where: { network_id: networkId, type: 'dhcp' } })
  const ipLong = ipToLong(ip)
  for (const range of ranges) {
    if (ipLong >= ipToLong(range.start_ip) && ipLong <= ipToLong(range.end_ip)) {
      throw createError({
        statusCode: 400,
        message: `IP ${ip} is inside a DHCP dynamic range (${range.start_ip} - ${range.end_ip}). Static IPs cannot be assigned within dynamic DHCP ranges.`
      })
    }
  }
}

function allocationConflictError(ip: string) {
  return createError({ statusCode: 409, message: `IP address ${ip} is already allocated` })
}

async function mapAllocationConflict<T>(ip: string, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (err) {
    if (hasConflictToken(err, 'IP_ALLOCATION_CONFLICT')) throw allocationConflictError(ip)
    throw err
  }
}

/** IPv6 insert: the parent is read in the same transaction, uniqueness is enforced by the DB trigger. */
async function createIpv6Allocation(
  networkId: string,
  data: Omit<IPAllocation, 'id' | 'network_id' | 'created_at' | 'updated_at'>,
  allowLegacy?: boolean
): Promise<IPAllocation> {
  if (isValidIPv4(data.ip_address)) throw ipv6Error('ADDRESS_FAMILY_MISMATCH')
  const ip = parseIpv6Address(data.ip_address)
  if (data.mac_address && !isValidMacAddress(data.mac_address)) {
    throw createError({ statusCode: 400, message: 'Invalid MAC address format (expected XX:XX:XX:XX:XX:XX)' })
  }
  try {
    const row = await prisma.$transaction(async (tx) => {
      const network = await tx.network.findUnique({ where: { id: networkId }, select: { subnet: true } })
      if (!network) throw createError({ statusCode: 404, message: 'Network not found' })
      if (!isIpv6InPrefix(ip, network.subnet)) {
        throw ipv6Error('ADDRESS_OUTSIDE_NETWORK', `IP ${ip} is not within subnet ${network.subnet}`)
      }
      if (data.device_type) await assertDeviceTypeAssignable(data.device_type, { allowLegacy, client: tx })
      const now = new Date().toISOString()
      return tx.ipAllocation.create({ data: {
        id: randomUUID(),
        network_id: networkId,
        ip_address: ip,
        hostname: data.hostname ?? null,
        mac_address: data.mac_address ?? null,
        device_type: data.device_type ?? null,
        description: data.description ?? null,
        status: data.status,
        created_at: now,
        updated_at: now
      } })
    })
    return rowToAllocation(row)
  } catch (err) {
    if (hasConflictToken(err, 'IP_ALLOCATION_CONFLICT')) {
      throw createError({ statusCode: 409, message: allocationConflictError(ip).message, data: { code: 'IP_ALLOCATION_CONFLICT' } })
    }
    throw err
  }
}

/** Rows a single allocation delete touches: itself plus the port links the FK clears. */
export interface IpAllocationDeleteImpact {
  allocation: { id: string, network_id: string, ip_address: string, hostname: string | null, status: string }
  ports: Array<{ id: string, switch_id: string, index: number, label: string | null }>
}

export function ipAllocationImpactToken(impact: IpAllocationDeleteImpact): string {
  return deleteImpactToken(impact)
}

async function buildAllocationDeleteImpact(id: string, db: PrismaClient | Prisma.TransactionClient = prisma): Promise<IpAllocationDeleteImpact | null> {
  const allocation = await db.ipAllocation.findUnique({
    where: { id },
    select: { id: true, network_id: true, ip_address: true, hostname: true, status: true }
  })
  if (!allocation) return null
  const ports = await db.port.findMany({
    where: { connected_allocation_id: id },
    select: { id: true, switch_id: true, index: true, label: true },
    orderBy: [{ switch_id: 'asc' }, { index: 'asc' }]
  })
  return { allocation, ports }
}

export const ipAllocationRepository = {
  async list(networkId?: string): Promise<IPAllocation[]> {
    const rows = await prisma.ipAllocation.findMany({
      where: networkId ? { network_id: networkId } : undefined,
      orderBy: [{ network_id: 'asc' }, { ip_address: 'asc' }]
    })
    return rows.map(rowToAllocation)
  },

  async getById(id: string): Promise<IPAllocation | null> {
    const row = await prisma.ipAllocation.findUnique({ where: { id } })
    return row ? rowToAllocation(row) : null
  },

  async create(
    networkId: string,
    data: Omit<IPAllocation, 'id' | 'network_id' | 'created_at' | 'updated_at'>,
    options: { allowLegacyDeviceType?: boolean } & ManualIpv6Option = {}
  ): Promise<IPAllocation> {
    const network = await prisma.network.findUnique({ where: { id: networkId } })
    if (!network) {
      throw createError({ statusCode: 404, message: 'Network not found' })
    }

    if (network.address_family === 6) {
      if (!options.manualIpv6) throw ipv6Error('IPV6_NOT_SUPPORTED')
      return createIpv6Allocation(networkId, data, options.allowLegacyDeviceType)
    }

    if (!isValidIPv4(data.ip_address)) {
      if (looksLikeIpv6(data.ip_address)) throw ipv6Error('ADDRESS_FAMILY_MISMATCH')
      throw createError({ statusCode: 400, message: 'Invalid IP address' })
    }

    if (!isUsableHostIP(data.ip_address, network.subnet)) {
      const info = parseSubnet(network.subnet)
      if (!isIPInSubnet(data.ip_address, network.subnet)) {
        throw createError({ statusCode: 400, message: subnetRangeError(data.ip_address, network.subnet) })
      }
      throw createError({
        statusCode: 400,
        message: `IP ${data.ip_address} is the ${data.ip_address === info.network_address ? 'network' : 'broadcast'} address of ${network.subnet}. Valid range: ${info.first_usable} - ${info.last_usable}`
      })
    }

    if (data.mac_address && !isValidMacAddress(data.mac_address)) {
      throw createError({ statusCode: 400, message: 'Invalid MAC address format (expected XX:XX:XX:XX:XX:XX)' })
    }

    await assertDhcpRangeFree(networkId, data.ip_address)

    const clash = await prisma.ipAllocation.findFirst({ where: { network_id: networkId, ip_address: data.ip_address } })
    if (clash) {
      throw createError({ statusCode: 409, message: `IP address ${data.ip_address} is already allocated` })
    }

    const now = new Date().toISOString()
    const allocationData = {
      id: randomUUID(),
      network_id: networkId,
      ip_address: data.ip_address,
      hostname: data.hostname ?? null,
      mac_address: data.mac_address ?? null,
      device_type: data.device_type ?? null,
      description: data.description ?? null,
      status: data.status,
      created_at: now,
      updated_at: now
    }

    // Category validation and the insert share one transaction so a concurrent
    // custom-type delete cannot leave an allocation pointing at a missing type.
    if (data.device_type) {
      const row = await mapAllocationConflict(data.ip_address, () => prisma.$transaction(async (tx) => {
        await assertDeviceTypeAssignable(data.device_type!, { allowLegacy: options.allowLegacyDeviceType, client: tx })
        return tx.ipAllocation.create({ data: allocationData })
      }))
      return rowToAllocation(row)
    }

    const row = await mapAllocationConflict(data.ip_address, () => prisma.ipAllocation.create({ data: allocationData }))
    return rowToAllocation(row)
  },

  async update(id: string, data: IPAllocationUpdateInput, options: ManualIpv6Option = {}): Promise<IPAllocation> {
    const current = await prisma.ipAllocation.findUnique({ where: { id } })
    if (!current) {
      throw createError({ statusCode: 404, message: 'IP allocation not found' })
    }

    const currentNetwork = await prisma.network.findUnique({ where: { id: current.network_id } })
    const targetNetworkId = data.network_id ?? current.network_id
    const targetNetwork = await prisma.network.findUnique({ where: { id: targetNetworkId } })

    if (!currentNetwork || !targetNetwork) {
      throw createError({ statusCode: 404, message: 'Network not found' })
    }

    // An IPv6 address or parent never changes after creation; descriptive fields may.
    if (currentNetwork.address_family === 6 || targetNetwork.address_family === 6) {
      const descriptive = data.network_id === undefined && data.ip_address === undefined
      if (!options.manualIpv6 || !descriptive) throw ipv6Error('IPV6_NOT_SUPPORTED')
    }

    if (data.network_id && targetNetwork.site_id !== currentNetwork.site_id) {
      throw createError({ statusCode: 400, message: 'Cross-site network moves are not allowed' })
    }

    const nextIp = data.ip_address ?? current.ip_address
    const shouldValidateIp = data.network_id !== undefined || data.ip_address !== undefined

    if (shouldValidateIp) {
      if (!isValidIPv4(nextIp)) {
        if (looksLikeIpv6(nextIp)) throw ipv6Error('ADDRESS_FAMILY_MISMATCH')
        throw createError({ statusCode: 400, message: 'Invalid IP address' })
      }

      if (!isUsableHostIP(nextIp, targetNetwork.subnet)) {
        const info = parseSubnet(targetNetwork.subnet)
        if (!isIPInSubnet(nextIp, targetNetwork.subnet)) {
          if (!data.network_id) {
            const candidates = await prisma.network.findMany({
              where: { site_id: currentNetwork.site_id, address_family: 4 }
            })
            const matchingCandidates = candidates
              .filter(network => network.id !== currentNetwork.id && isUsableHostIP(nextIp, network.subnet))
              .map(network => ({ id: network.id, name: network.name, subnet: network.subnet }))

            if (matchingCandidates.length > 0) {
              throw createError({
                statusCode: 409,
                statusMessage: 'IP belongs to another network',
                data: {
                  code: 'IP_NETWORK_MOVE_REQUIRED',
                  candidates: matchingCandidates
                }
              })
            }
          }

          throw createError({ statusCode: 400, message: subnetRangeError(nextIp, targetNetwork.subnet) })
        }
        throw createError({
          statusCode: 400,
          message: `IP ${nextIp} is the ${nextIp === info.network_address ? 'network' : 'broadcast'} address of ${targetNetwork.subnet}. Valid range: ${info.first_usable} - ${info.last_usable}`
        })
      }

      await assertDhcpRangeFree(targetNetwork.id, nextIp)

      const clash = await prisma.ipAllocation.findFirst({
        where: { network_id: targetNetworkId, ip_address: nextIp, NOT: { id } }
      })
      if (clash) {
        throw createError({ statusCode: 409, message: `IP address ${nextIp} is already allocated` })
      }
    }

    if (data.mac_address && !isValidMacAddress(data.mac_address)) {
      throw createError({ statusCode: 400, message: 'Invalid MAC address format' })
    }

    // A resubmitted unchanged value is always accepted (it may be inactive or a
    // legacy raw string); anything else must be builtin or an active custom id.
    const updateData = {
      ...(data.network_id !== undefined ? { network_id: data.network_id } : {}),
      ...(data.ip_address !== undefined ? { ip_address: data.ip_address } : {}),
      ...(data.hostname !== undefined ? { hostname: data.hostname ?? null } : {}),
      ...(data.mac_address !== undefined ? { mac_address: data.mac_address ?? null } : {}),
      ...(data.device_type !== undefined ? { device_type: data.device_type ?? null } : {}),
      ...(data.description !== undefined ? { description: data.description ?? null } : {}),
      ...(data.status !== undefined ? { status: data.status } : {}),
      updated_at: new Date().toISOString()
    }

    // Validation and write share one transaction and the current value is
    // re-read inside it, so a concurrent reassignment cannot make a stale
    // "unchanged" value bypass category validation.
    if (data.device_type !== undefined) {
      const row = await mapAllocationConflict(nextIp, () => prisma.$transaction(async (tx) => {
        const fresh = await tx.ipAllocation.findUnique({ where: { id }, select: { device_type: true } })
        if (data.device_type !== null && data.device_type !== fresh?.device_type) {
          await assertDeviceTypeAssignable(data.device_type!, { client: tx })
        }
        return tx.ipAllocation.update({ where: { id }, data: updateData })
      }))
      return rowToAllocation(row)
    }

    const row = await mapAllocationConflict(nextIp, () => prisma.ipAllocation.update({ where: { id }, data: updateData }))
    return rowToAllocation(row)
  },

  async delete(id: string): Promise<boolean> {
    try {
      await prisma.ipAllocation.delete({ where: { id } })
      return true
    } catch {
      return false
    }
  },

  /** Preview of what deleting this allocation removes or clears. */
  async getDeleteImpact(id: string): Promise<IpAllocationDeleteImpact | null> {
    return buildAllocationDeleteImpact(id)
  },

  /**
   * Atomic allocation delete. `Port.connected_allocation_id` is cleared by the FK
   * (SetNull); peer links are untouched. Omit `expectedImpactToken` for JWT/UI.
   */
  async deleteGuarded(id: string, expectedImpactToken?: string): Promise<DeleteOutcome<IpAllocationDeleteImpact>> {
    return prisma.$transaction(async (tx) => {
      const impact = await buildAllocationDeleteImpact(id, tx)
      if (!impact) return { kind: 'not_found' }
      const impactToken = ipAllocationImpactToken(impact)
      if (expectedImpactToken !== undefined && expectedImpactToken !== impactToken) {
        return { kind: 'conflict', impact, impactToken }
      }
      // deleteMany: a concurrently deleted target is a clean not_found, not a P2025 500.
      const removed = await tx.ipAllocation.deleteMany({ where: { id } })
      if (removed.count === 0) return { kind: 'not_found' }
      return { kind: 'deleted', impact }
    })
  },

  async deleteByNetworkId(networkId: string): Promise<number> {
    const result = await prisma.ipAllocation.deleteMany({ where: { network_id: networkId } })
    return result.count
  }
}
