import { randomUUID } from 'node:crypto'
import { prisma } from '../db/client'
import type { ActivityEntry, ActivityAction } from '../../types/activity'

const MAX_ENTRIES = 1000

interface ActivityRow {
  id: string
  user_id: string | null
  site_id: string | null
  action: string
  entity_type: string
  entity_id: string
  entity_name: string
  changes: string | null
  previous_state: string | null
  metadata: string | null
  timestamp: string
}

function parseJsonOrUndefined(value: string | null): Record<string, unknown> | undefined {
  if (value === null) return undefined
  try {
    return JSON.parse(value) as Record<string, unknown>
  } catch {
    return undefined
  }
}

function rowToActivity(row: ActivityRow): ActivityEntry {
  return {
    id: row.id,
    user_id: row.user_id ?? '',
    site_id: row.site_id,
    action: row.action as ActivityAction,
    entity_type: row.entity_type,
    entity_id: row.entity_id,
    entity_name: row.entity_name,
    changes: parseJsonOrUndefined(row.changes),
    previous_state: parseJsonOrUndefined(row.previous_state),
    metadata: parseJsonOrUndefined(row.metadata),
    timestamp: row.timestamp
  }
}

export interface ActivityListEntry {
  id: string
  timestamp: string
  actor_display: string
  action: ActivityAction
  entity_type: string
  entity_id: string
  entity_name: string
  /** Internal undo hint only: whether a usable snapshot exists. Never the snapshot itself. */
  has_valid_snapshot: boolean
}

export const activityRepository = {
  /**
   * Sanitized list for API-token consumers (plan A7): identity, actor display and
   * entity reference only. Never exposes previous_state/metadata/changes.
   */
  async listSanitized(
    limit: number,
    offset: number,
    snapshotCheck: (entityType: string, previousState: Record<string, unknown> | undefined) => boolean = () => false
  ): Promise<{ entries: ActivityListEntry[], total: number }> {
    const total = await prisma.activityEntry.count()
    const rows = await prisma.activityEntry.findMany({
      orderBy: { timestamp: 'desc' },
      skip: offset,
      take: limit,
      select: {
        id: true,
        timestamp: true,
        action: true,
        entity_type: true,
        entity_id: true,
        entity_name: true,
        previous_state: true,
        user: { select: { display_name: true, username: true } }
      }
    })
    return {
      total,
      entries: rows.map(row => ({
        id: row.id,
        timestamp: row.timestamp,
        actor_display: row.user?.display_name || row.user?.username || 'System',
        action: row.action as ActivityAction,
        entity_type: row.entity_type,
        entity_id: row.entity_id,
        entity_name: row.entity_name,
        has_valid_snapshot: snapshotCheck(row.entity_type, parseJsonOrUndefined(row.previous_state))
      }))
    }
  },

  /** Site an existing object belongs to; null for global types and missing objects. */
  async findSiteId(entityType: string, entityId: string): Promise<string | null> {
    const where = { id: entityId }
    const select = { site_id: true }
    switch (entityType) {
      case 'site': return (await prisma.site.findUnique({ where, select: { id: true } }))?.id ?? null
      case 'switch': return (await prisma.switch.findUnique({ where, select }))?.site_id ?? null
      case 'switch_group': return (await prisma.switchGroup.findUnique({ where, select }))?.site_id ?? null
      case 'vlan': return (await prisma.vlan.findUnique({ where, select }))?.site_id ?? null
      case 'network': return (await prisma.network.findUnique({ where, select }))?.site_id ?? null
      case 'patch_panel': return (await prisma.patchPanel.findUnique({ where, select }))?.site_id ?? null
      case 'lag_group': return (await prisma.lagGroup.findUnique({ where, select: { switch: { select } } }))?.switch.site_id ?? null
      case 'ip_allocation': return (await prisma.ipAllocation.findUnique({ where, select: { network: { select } } }))?.network.site_id ?? null
      case 'ip_range': return (await prisma.ipRange.findUnique({ where, select: { network: { select } } }))?.network.site_id ?? null
      case 'patch_panel_socket': return (await prisma.patchPanelSocket.findUnique({ where, select: { patch_panel: { select } } }))?.patch_panel.site_id ?? null
      default: return null
    }
  },

  /** `siteId` limits the list to one site; undefined lists every entry. */
  async list(limit?: number, offset?: number, siteId?: string): Promise<{ entries: ActivityEntry[]; total: number }> {
    const where = siteId === undefined ? {} : { site_id: siteId }
    const total = await prisma.activityEntry.count({ where })
    const rows = await prisma.activityEntry.findMany({
      where,
      orderBy: { timestamp: 'desc' },
      skip: offset ?? 0,
      ...(limit !== undefined ? { take: limit } : {})
    })
    return { entries: rows.map(rowToActivity), total }
  },

  async getById(id: string): Promise<ActivityEntry | null> {
    const row = await prisma.activityEntry.findUnique({ where: { id } })
    return row ? rowToActivity(row) : null
  },

  async log(data: {
    user_id: string
    /** Pass it when the object is already deleted; otherwise it is looked up. */
    site_id?: string | null
    action: ActivityAction
    entity_type: string
    entity_id: string
    entity_name: string
    changes?: Record<string, unknown>
    previous_state?: Record<string, unknown>
    metadata?: Record<string, unknown>
  }): Promise<ActivityEntry> {
    const siteId = data.site_id !== undefined ? data.site_id : await this.findSiteId(data.entity_type, data.entity_id)
    const row = await prisma.activityEntry.create({
      data: {
        id: randomUUID(),
        user_id: data.user_id || null,
        site_id: siteId,
        action: data.action,
        entity_type: data.entity_type,
        entity_id: data.entity_id,
        entity_name: data.entity_name,
        changes: data.changes === undefined ? null : JSON.stringify(data.changes),
        previous_state: data.previous_state === undefined ? null : JSON.stringify(data.previous_state),
        metadata: data.metadata === undefined ? null : JSON.stringify(data.metadata),
        timestamp: new Date().toISOString()
      }
    })

    // Prune past MAX_ENTRIES (best-effort, runs after each insert).
    const total = await prisma.activityEntry.count()
    if (total > MAX_ENTRIES) {
      const keep = await prisma.activityEntry.findMany({
        orderBy: { timestamp: 'desc' },
        take: MAX_ENTRIES,
        select: { id: true }
      })
      const keepIds = new Set(keep.map(k => k.id))
      const toDelete = await prisma.activityEntry.findMany({
        select: { id: true }
      })
      const deleteIds = toDelete.map(d => d.id).filter(id => !keepIds.has(id))
      if (deleteIds.length > 0) {
        await prisma.activityEntry.deleteMany({ where: { id: { in: deleteIds } } })
      }
    }

    return rowToActivity(row)
  }
}
