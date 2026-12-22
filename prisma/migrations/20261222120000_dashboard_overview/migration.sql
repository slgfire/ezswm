-- Activity entries remember their site (no foreign key: history may outlive the site row).
ALTER TABLE "ActivityEntry" ADD COLUMN "site_id" TEXT;
CREATE INDEX "ActivityEntry_site_id_timestamp_idx" ON "ActivityEntry"("site_id", "timestamp");

-- Dashboard warnings a user has hidden. entity_id is a network or VLAN id, depending on kind.
CREATE TABLE "DismissedWarning" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "created_at" TEXT NOT NULL,
    CONSTRAINT "DismissedWarning_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "DismissedWarning_user_id_kind_entity_id_key" ON "DismissedWarning"("user_id", "kind", "entity_id");

-- Backfill entries whose object still exists; deleted or global objects stay NULL (listed under "All sites" only).
-- Same statements as server/utils/activitySiteBackfill.ts (used when restoring older backups).
UPDATE "ActivityEntry" SET "site_id" = "entity_id"
WHERE "site_id" IS NULL AND "entity_type" = 'site' AND "entity_id" IN (SELECT "id" FROM "Site");
UPDATE "ActivityEntry" SET "site_id" = (SELECT "site_id" FROM "Switch" WHERE "id" = "ActivityEntry"."entity_id")
WHERE "site_id" IS NULL AND "entity_type" = 'switch';
UPDATE "ActivityEntry" SET "site_id" = (SELECT "site_id" FROM "SwitchGroup" WHERE "id" = "ActivityEntry"."entity_id")
WHERE "site_id" IS NULL AND "entity_type" = 'switch_group';
UPDATE "ActivityEntry" SET "site_id" = (SELECT "site_id" FROM "Vlan" WHERE "id" = "ActivityEntry"."entity_id")
WHERE "site_id" IS NULL AND "entity_type" = 'vlan';
UPDATE "ActivityEntry" SET "site_id" = (SELECT "site_id" FROM "Network" WHERE "id" = "ActivityEntry"."entity_id")
WHERE "site_id" IS NULL AND "entity_type" = 'network';
UPDATE "ActivityEntry" SET "site_id" = (SELECT "site_id" FROM "PatchPanel" WHERE "id" = "ActivityEntry"."entity_id")
WHERE "site_id" IS NULL AND "entity_type" = 'patch_panel';
UPDATE "ActivityEntry" SET "site_id" = (
  SELECT p."site_id" FROM "LagGroup" c JOIN "Switch" p ON p."id" = c."switch_id" WHERE c."id" = "ActivityEntry"."entity_id"
)
WHERE "site_id" IS NULL AND "entity_type" = 'lag_group';
UPDATE "ActivityEntry" SET "site_id" = (
  SELECT p."site_id" FROM "IpAllocation" c JOIN "Network" p ON p."id" = c."network_id" WHERE c."id" = "ActivityEntry"."entity_id"
)
WHERE "site_id" IS NULL AND "entity_type" = 'ip_allocation';
UPDATE "ActivityEntry" SET "site_id" = (
  SELECT p."site_id" FROM "IpRange" c JOIN "Network" p ON p."id" = c."network_id" WHERE c."id" = "ActivityEntry"."entity_id"
)
WHERE "site_id" IS NULL AND "entity_type" = 'ip_range';
UPDATE "ActivityEntry" SET "site_id" = (
  SELECT p."site_id" FROM "PatchPanelSocket" c JOIN "PatchPanel" p ON p."id" = c."patch_panel_id" WHERE c."id" = "ActivityEntry"."entity_id"
)
WHERE "site_id" IS NULL AND "entity_type" = 'patch_panel_socket';
