import type { Prisma } from '@prisma/client'

/** Same statements as the 20261222120000_dashboard_overview migration. Static SQL, no user input. */
export const BACKFILL_STATEMENTS = [
  `UPDATE "ActivityEntry" SET "site_id" = "entity_id"
WHERE "site_id" IS NULL AND "entity_type" = 'site' AND "entity_id" IN (SELECT "id" FROM "Site")`,
  `UPDATE "ActivityEntry" SET "site_id" = (SELECT "site_id" FROM "Switch" WHERE "id" = "ActivityEntry"."entity_id")
WHERE "site_id" IS NULL AND "entity_type" = 'switch'`,
  `UPDATE "ActivityEntry" SET "site_id" = (SELECT "site_id" FROM "SwitchGroup" WHERE "id" = "ActivityEntry"."entity_id")
WHERE "site_id" IS NULL AND "entity_type" = 'switch_group'`,
  `UPDATE "ActivityEntry" SET "site_id" = (SELECT "site_id" FROM "Vlan" WHERE "id" = "ActivityEntry"."entity_id")
WHERE "site_id" IS NULL AND "entity_type" = 'vlan'`,
  `UPDATE "ActivityEntry" SET "site_id" = (SELECT "site_id" FROM "Network" WHERE "id" = "ActivityEntry"."entity_id")
WHERE "site_id" IS NULL AND "entity_type" = 'network'`,
  `UPDATE "ActivityEntry" SET "site_id" = (SELECT "site_id" FROM "PatchPanel" WHERE "id" = "ActivityEntry"."entity_id")
WHERE "site_id" IS NULL AND "entity_type" = 'patch_panel'`,
  `UPDATE "ActivityEntry" SET "site_id" = (
  SELECT p."site_id" FROM "LagGroup" c JOIN "Switch" p ON p."id" = c."switch_id" WHERE c."id" = "ActivityEntry"."entity_id"
)
WHERE "site_id" IS NULL AND "entity_type" = 'lag_group'`,
  `UPDATE "ActivityEntry" SET "site_id" = (
  SELECT p."site_id" FROM "IpAllocation" c JOIN "Network" p ON p."id" = c."network_id" WHERE c."id" = "ActivityEntry"."entity_id"
)
WHERE "site_id" IS NULL AND "entity_type" = 'ip_allocation'`,
  `UPDATE "ActivityEntry" SET "site_id" = (
  SELECT p."site_id" FROM "IpRange" c JOIN "Network" p ON p."id" = c."network_id" WHERE c."id" = "ActivityEntry"."entity_id"
)
WHERE "site_id" IS NULL AND "entity_type" = 'ip_range'`,
  `UPDATE "ActivityEntry" SET "site_id" = (
  SELECT p."site_id" FROM "PatchPanelSocket" c JOIN "PatchPanel" p ON p."id" = c."patch_panel_id" WHERE c."id" = "ActivityEntry"."entity_id"
)
WHERE "site_id" IS NULL AND "entity_type" = 'patch_panel_socket'`
]

/** Derive the site of activity entries from backups that predate `site_id`. */
export async function backfillActivitySites(tx: Prisma.TransactionClient): Promise<void> {
  for (const statement of BACKFILL_STATEMENTS) await tx.$executeRawUnsafe(statement)
}
