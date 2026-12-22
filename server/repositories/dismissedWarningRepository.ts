import { randomUUID } from 'node:crypto'
import { prisma } from '../db/client'
import type { DismissedWarning, DismissibleWarningKind } from '../../types/dashboard'

export interface WarningScope {
  /** Objects whose warning is currently active. */
  active: Set<string>
  /** Objects that were evaluated; undefined means all of them. */
  evaluated?: Set<string>
}

export const dismissedWarningRepository = {
  async targetExists(kind: DismissibleWarningKind, entityId: string): Promise<boolean> {
    const query = { where: { id: entityId }, select: { id: true } }
    const row = kind === 'high_usage' ? await prisma.network.findUnique(query) : await prisma.vlan.findUnique(query)
    return row !== null
  },

  async listForUser(userId: string): Promise<DismissedWarning[]> {
    const rows = await prisma.dismissedWarning.findMany({
      where: { user_id: userId },
      orderBy: { created_at: 'asc' },
      select: { kind: true, entity_id: true }
    })
    return rows.map(row => ({ kind: row.kind as DismissibleWarningKind, entity_id: row.entity_id }))
  },

  async dismiss(userId: string, kind: DismissibleWarningKind, entityId: string): Promise<void> {
    await prisma.dismissedWarning.upsert({
      where: { user_id_kind_entity_id: { user_id: userId, kind, entity_id: entityId } },
      create: { id: randomUUID(), user_id: userId, kind, entity_id: entityId, created_at: new Date().toISOString() },
      update: {}
    })
  },

  async restore(userId: string, kind: DismissibleWarningKind, entityId: string): Promise<void> {
    await prisma.dismissedWarning.deleteMany({ where: { user_id: userId, kind, entity_id: entityId } })
  },

  /** Forget dismissals (of every user) whose problem is solved, so a new occurrence shows up again. */
  async pruneResolved(scopes: Record<DismissibleWarningKind, WarningScope>): Promise<void> {
    const rows = await prisma.dismissedWarning.findMany({ select: { id: true, kind: true, entity_id: true } })
    const resolved = rows.filter((row) => {
      const scope = scopes[row.kind as DismissibleWarningKind]
      return !!scope && !scope.active.has(row.entity_id) && (!scope.evaluated || scope.evaluated.has(row.entity_id))
    })
    if (resolved.length) await prisma.dismissedWarning.deleteMany({ where: { id: { in: resolved.map(row => row.id) } } })
  }
}
