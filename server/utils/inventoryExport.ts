import type { H3Event } from 'h3'
import type { Network, PrismaClient, TopologyLayout } from '@prisma/client'
import { exportRows, exportRowsBy, jsonExportArray, sendSnapshotExport } from './snapshotExport'

/** Without IPv6 the export keeps the shape that older versions can restore. */
async function* withoutFamily(rows: AsyncIterable<Network>) {
  for await (const { address_family: _family, ...row } of rows) yield row
}

function inventoryTables(db: PrismaClient, hasIpv6: boolean) {
  const networks = exportRows(page => db.network.findMany({ ...page, orderBy: { id: 'asc' } }))
  return {
    sites: exportRows(page => db.site.findMany({ ...page, orderBy: { id: 'asc' } })),
    switches: exportRows(page => db.switch.findMany({ ...page, orderBy: { id: 'asc' } })),
    switchGroups: exportRows(page => db.switchGroup.findMany({ ...page, orderBy: { id: 'asc' } })),
    ports: exportRows(page => db.port.findMany({ ...page, orderBy: { id: 'asc' } })),
    vlans: exportRows(page => db.vlan.findMany({ ...page, orderBy: { id: 'asc' } })),
    networks: hasIpv6 ? networks : withoutFamily(networks),
    ipAllocations: exportRows(page => db.ipAllocation.findMany({ ...page, orderBy: { id: 'asc' } })),
    ipRanges: exportRows(page => db.ipRange.findMany({ ...page, orderBy: { id: 'asc' } })),
    layoutTemplates: exportRows(page => db.layoutTemplate.findMany({ ...page, orderBy: { id: 'asc' } })),
    lagGroups: exportRows(page => db.lagGroup.findMany({ ...page, orderBy: { id: 'asc' } })),
    activity: exportRows(page => db.activityEntry.findMany({ ...page, orderBy: [{ timestamp: 'desc' }, { id: 'asc' }] })),
    settings: exportRows(page => db.appSettings.findMany({ ...page, orderBy: { id: 'asc' } })),
    publicTokens: exportRows(page => db.publicToken.findMany({ ...page, orderBy: { id: 'asc' } })),
    topologyLayouts: exportRowsBy<TopologyLayout, { site_id: string }>(
      page => db.topologyLayout.findMany({ ...page, orderBy: { site_id: 'asc' } }),
      row => ({ site_id: row.site_id })
    ),
    customDeviceTypes: exportRows(page => db.customDeviceType.findMany({ ...page, orderBy: [{ name: 'asc' }, { id: 'asc' }] })),
  }
}

function backupOnlyTables(db: PrismaClient) {
  return {
    users: exportRows(page => db.user.findMany({ ...page, orderBy: { id: 'asc' } })),
    dismissedWarnings: exportRows(page => db.dismissedWarning.findMany({ ...page, orderBy: { id: 'asc' } })),
    oidcConfig: exportRows(page => db.oidcConfig.findMany({ ...page, orderBy: { id: 'asc' } })),
    patchPanels: exportRows(page => db.patchPanel.findMany({ ...page, orderBy: { id: 'asc' } })),
    patchPanelSockets: exportRows(page => db.patchPanelSocket.findMany({ ...page, orderBy: { id: 'asc' } })),
    patchPanelTokens: exportRows(page => db.patchPanelToken.findMany({ ...page, orderBy: { id: 'asc' } })),
  }
}

export function sendInventoryExport(event: H3Event, kind: 'data' | 'backup'): Promise<unknown> {
  const createdAt = new Date().toISOString()
  const version = useRuntimeConfig().public.appVersion
  return sendSnapshotExport(event, 'application/json', `ezswm-${kind}-${createdAt.slice(0, 10)}.json`, async function* (db) {
    const hasIpv6 = await db.network.count({ where: { address_family: 6 } }) > 0
    const metadata = { version, created_at: createdAt, schema: hasIpv6 ? 'sqlite-v2' : 'sqlite-v1' }
    const tables = { ...inventoryTables(db, hasIpv6), ...(kind === 'backup' ? backupOnlyTables(db) : {}) }
    yield JSON.stringify(metadata).slice(0, -1) + ',"data":{'
    let first = true
    for (const [name, rows] of Object.entries(tables)) {
      yield (first ? '' : ',') + JSON.stringify(name) + ':'
      yield* jsonExportArray(rows)
      first = false
    }
    yield '}}'
  })
}
