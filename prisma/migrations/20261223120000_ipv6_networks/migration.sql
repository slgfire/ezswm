-- IPv6 IPAM pilot: explicit address family on networks. Existing rows become family 4;
-- the family is never inferred from the subnet text.
ALTER TABLE "Network" ADD COLUMN "address_family" INTEGER NOT NULL DEFAULT 4 CHECK ("address_family" IN (4, 6));

-- IPv6 networks: unique per (site_id, vlan_id or NULL = untagged scope, canonical prefix text).
-- Overlapping prefixes are allowed. The IPv4 triggers from 20261024120000 stay unchanged; their
-- canonical key is NULL for IPv6 text, so they never fire for IPv6 rows.
CREATE TRIGGER "Network_v6_subnet_conflict_insert"
BEFORE INSERT ON "Network"
  WHEN NEW.address_family = 6
BEGIN
  SELECT RAISE(ABORT, 'NETWORK_SUBNET_CONFLICT')
  WHERE EXISTS (
    SELECT 1 FROM "Network" n
    WHERE n.id <> NEW.id AND n.address_family = 6 AND n.site_id = NEW.site_id
      AND n.vlan_id IS NEW.vlan_id AND n.subnet = NEW.subnet
  );
END;

-- Fires only when a key value changes. The FK SET NULL of a VLAN delete is such an update.
CREATE TRIGGER "Network_v6_subnet_conflict_update"
BEFORE UPDATE OF subnet, site_id, vlan_id, address_family ON "Network"
  WHEN NEW.address_family = 6 AND (
    OLD.subnet IS NOT NEW.subnet OR OLD.site_id IS NOT NEW.site_id
    OR OLD.vlan_id IS NOT NEW.vlan_id OR OLD.address_family IS NOT NEW.address_family
  )
BEGIN
  SELECT RAISE(ABORT, 'NETWORK_SUBNET_CONFLICT')
  WHERE EXISTS (
    SELECT 1 FROM "Network" n
    WHERE n.id <> NEW.id AND n.address_family = 6 AND n.site_id = NEW.site_id
      AND n.vlan_id IS NEW.vlan_id AND n.subnet = NEW.subnet
  );
END;
