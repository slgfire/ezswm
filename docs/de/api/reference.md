---
title: API-Referenz
---

# API-Referenz

## Authentifizierung und öffentliche Ausnahmen

Standardmäßig benötigt `/api/**` ein gültiges JWT-Cookie.

Öffentliche Ausnahmen aus `server/middleware/auth.ts`:

- `POST /api/auth/setup`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/health`
- `GET /api/setup/status`
- `GET /api/changelog`
- `GET /api/version-latest`
- `GET /api/auth/oidc/status`
- `GET /api/auth/oidc/start`
- `GET /api/auth/oidc/callback`
- `GET /api/settings` (Sonderfall-Ausnahme)
- `GET /api/p/:token` (öffentliche Switch-Ansicht)
- `GET /api/p/pp/:token` (öffentliche Patch-Panel-Ansicht; nur verfügbar, wenn Patch Panels aktiviert sind)

---

## Datenmodell (aktuell)

```mermaid
erDiagram
    Site ||--o{ Switch : contains
    Site ||--o{ Vlan : contains
    Site ||--o{ Network : contains
    Site ||--o{ PatchPanel : contains

    Switch }o--|| LayoutTemplate : uses
    Switch ||--o{ Port : has
    Switch ||--o{ LagGroup : has
    Switch ||--o{ PublicToken : has

    PatchPanel ||--o{ PatchPanelSocket : has
    PatchPanel ||--o{ PatchPanelToken : has

    Vlan ||--o{ Network : assigned
    Network ||--o{ IpAllocation : contains
    Network ||--o{ IpRange : contains
    IpAllocation ||--o{ Port : connected_to

    Site ||--|| TopologyLayout : layout
    User ||--o{ ActivityEntry : writes
```

---

## Authentifizierung

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| POST | `/api/auth/login` | Anmelden und JWT-Cookie setzen (öffentlich) |
| POST | `/api/auth/logout` | Abmelden und JWT-Cookie löschen (öffentlich) |
| GET | `/api/auth/me` | Aktuell authentifizierten Benutzer abrufen |
| POST | `/api/auth/setup` | Initiales Admin-Setup (öffentlich bis abgeschlossen) |
| GET | `/api/auth/oidc/status` | `{ enabled }` — ob SSO-Login nutzbar ist; enthält `provider_name` nur, wenn aktiviert und ein nicht-leerer Name gesetzt ist (öffentlich) |
| GET | `/api/auth/oidc/start` | OIDC-Login starten: setzt ein langlebiges Browser-Binding-Cookie (24 h, auf den OIDC-Pfad begrenzt) und eine kurzlebige (10 min) einmalig nutzbare Login-Transaktion und leitet zum Provider weiter (öffentlich; kann 429 liefern, wenn zu viele Logins offen sind) |
| GET | `/api/auth/oidc/callback` | OIDC-Redirect-Ziel; bei Erfolg JWT-Cookie setzen und weiterleiten, bei Fehler Redirect auf `/login?oidc_error=<code>` mit sicherem Fehlercode (öffentlich) |
| GET | `/api/auth/oidc/config` | Nur Admin. OIDC-Config-DTO: `client_secret_configured` (Boolean), nullable `provider_name`, `callback_url`, `encryption_key_ready`, `secret_decryptable`, Revision. Enthält nie Secret oder Chiffrat |
| PUT | `/api/auth/oidc/config` | Nur Admin. Teil-Update. `client_secret` weggelassen = behalten, `client_secret_clear: true` = entfernen. Optionales `provider_name`: weggelassen = behalten, `null`/leer = löschen, max. 64 Zeichen (nur kosmetisch). Gruppenfelder werden getrimmt, dedupliziert und größenbegrenzt. Sicherheitsrelevante echte Änderungen erhöhen die Config-Revision, verwerfen offene Login-Transaktionen und machen SSO-Sitzungen ungültig. Ausnahme: Eine reine `provider_name`-Änderung ist kosmetisch und erhöht weder die Revision noch macht sie offene Logins/Sitzungen ungültig; ein unverändertes Update (No-op) erhöht sie ebenfalls nicht |
| POST | `/api/auth/oidc/check` | Nur Admin. Lesende Discovery-Prüfung der **gespeicherten** Config (kein Login-Test). Liefert bei Fehlern einen sicheren Fehlercode, u. a. `unsupported_id_token_alg`, wenn die angekündigten ID-Token-Signaturalgorithmen fehlerhaft, leer oder alle nicht unterstützt sind (fehlende Angabe ergibt aus Kompatibilität RS256). Beim öffentlichen Login werden diese Fehler der Algorithmus-Aushandlung auf `oidc_unavailable` abgebildet |

Fehlercodes: `oidc_not_configured`, `oidc_invalid_request`, `oidc_transaction_invalid`, `oidc_provider_error`, `oidc_token_invalid`, `oidc_access_denied`, `oidc_unavailable`. Rollen werden bei jeder Anfrage aus der Datenbank gelesen; `viewer` ist für Infrastrukturdaten schreibgeschützt (außer eigenes Profil GET/PUT, Sprache, lokales Passwort und Logout); Benutzerverwaltung, Schreiben von Einstellungen, Backup-Operationen und OIDC-Config/-Check sind nur für Admins. Die öffentliche Ausnahme `GET /api/settings` (Wizard) bleibt wie oben aufgeführt.

## Setup & System

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | `/api/setup/status` | Setup-/Site-Initialisierungsstatus für den Einrichtungsassistenten (öffentlich) |
| POST | `/api/setup/initial-site` | Erste Site erstellen (Auth erforderlich; nach Initialisierung gesperrt) |
| GET | `/api/health` | Health-Check (öffentlich) |
| GET | `/api/changelog` | Changelog nach Locale lesen (öffentlich) |
| GET | `/api/version-latest` | Neuestes GitHub-Release-Tag abrufen (öffentlich) |

## Einstellungen

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | `/api/settings` | App-Einstellungen lesen (öffentliche Middleware-Ausnahme) |
| PUT | `/api/settings` | App-Einstellungen aktualisieren |

## Sites

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | `/api/sites` | Sites auflisten (`search`-Query unterstützt) |
| POST | `/api/sites` | Site erstellen |
| GET | `/api/sites/:id` | Site per ID/Slug abrufen |
| PUT | `/api/sites/:id` | Site per ID/Slug aktualisieren |
| DELETE | `/api/sites/:id` | Site löschen (kaskadiert site-spezifische Daten) |

## Switches

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | `/api/switches` | Switches auflisten (`site_id`-Filter unterstützt) |
| POST | `/api/switches` | Switch erstellen |
| GET | `/api/switches/:id` | Switch per UUID oder Slug abrufen (`siteId`-Query zur Eindeutigkeit) |
| PUT | `/api/switches/:id` | Switch aktualisieren |
| DELETE | `/api/switches/:id` | Switch löschen |
| POST | `/api/switches/:id/duplicate` | Switch duplizieren |
| PUT | `/api/switches/sort` | Sortierreihenfolge aktualisieren |

Switch-Gruppen-Toggle-Verhalten für generische Switch-Write-Routen:

- `POST /api/switches` und `PUT /api/switches/:id` bleiben verfügbar, wenn Switch-Gruppen deaktiviert sind.
- Wenn der validierte Request-Body explizit `group_id` enthält (einschließlich `null`), liefert die API im deaktivierten Zustand `400`.
- Ist `group_id` im Body nicht vorhanden, bleibt das normale Switch-Erstellen/-Aktualisieren unverändert.

## Switch-Gruppen (settings-gated)

Alle authentifizierten Switch-Gruppen-Routen liefern `404 Not found`, solange `switch_groups_enabled` auf `false` steht.

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | `/api/switch-groups` | Switch-Gruppen auflisten (`site_id`-Filter unterstützt) |
| POST | `/api/switch-groups` | Switch-Gruppe erstellen |
| GET | `/api/switch-groups/:id` | Switch-Gruppe per UUID oder Slug abrufen (`siteId`-Query unterstützt) |
| PUT | `/api/switch-groups/:id` | Switch-Gruppe aktualisieren |
| DELETE | `/api/switch-groups/:id` | Switch-Gruppe löschen |
| PUT | `/api/switch-groups/sort` | Sortierreihenfolge der Switch-Gruppen aktualisieren |

### Switch-Ports und konfigurierte VLANs

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| PUT | `/api/switches/:id/ports/:portId` | Einzelnen Port aktualisieren |
| DELETE | `/api/switches/:id/ports/:portId` | Einzelnen Port zurücksetzen/leeren |
| PUT | `/api/switches/:id/ports/bulk` | Ausgewählte Ports im Bulk aktualisieren |
| PUT | `/api/switches/:id/configured-vlans` | Konfigurierte VLANs hinzufügen/entfernen/entfernen-bestätigt |

### LAG-Gruppen

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | `/api/switches/:id/lag-groups` | LAG-Gruppen eines Switches auflisten |
| POST | `/api/switches/:id/lag-groups` | LAG-Gruppe erstellen |
| GET | `/api/switches/:id/lag-groups/:lagId` | LAG-Gruppe abrufen |
| PUT | `/api/switches/:id/lag-groups/:lagId` | LAG-Gruppe aktualisieren |
| DELETE | `/api/switches/:id/lag-groups/:lagId` | LAG-Gruppe löschen |

### Lebenszyklus öffentlicher Switch-Tokens

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | `/api/switches/:id/public-token` | Letzten aktiven Token abrufen |
| POST | `/api/switches/:id/public-token` | Neuen Token erzeugen |
| DELETE | `/api/switches/:id/public-token` | Aktiven Token widerrufen |

## Öffentliche Switch- und Patch-Panel-Routen (read-only)

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | `/api/p/:token` | Öffentliche Switch-Payload über Token |
| GET | `/api/p/pp/:token` | Öffentliche Patch-Panel-Payload über Token (Patch Panels müssen aktiviert sein) |

## Patch Panels (settings-gated)

Alle authentifizierten Patch-Panel-Routen liefern einen Fehler, wenn `patch_panels_enabled` auf `false` steht.

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | `/api/patch-panels` | Patch Panels auflisten (`site_id`-Filter unterstützt) |
| POST | `/api/patch-panels` | Patch Panel erstellen (12/24/48 Ports) |
| GET | `/api/patch-panels/:id` | Patch Panel per UUID oder Slug abrufen (`siteId`-Query unterstützt) |
| PUT | `/api/patch-panels/:id` | Patch-Panel-Metadaten aktualisieren |
| DELETE | `/api/patch-panels/:id` | Patch Panel löschen |
| PUT | `/api/patch-panels/:id/sockets/:socketId` | Metadaten eines Ports/Sockets aktualisieren |

### Lebenszyklus öffentlicher Patch-Panel-Tokens

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | `/api/patch-panels/:id/public-token` | Letzten aktiven Token abrufen |
| POST | `/api/patch-panels/:id/public-token` | Neuen Token erzeugen |
| DELETE | `/api/patch-panels/:id/public-token` | Aktiven Token widerrufen |

## VLANs

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | `/api/vlans` | VLANs auflisten (`site_id`-Filter unterstützt) |
| POST | `/api/vlans` | VLAN erstellen |
| GET | `/api/vlans/:id` | VLAN abrufen |
| PUT | `/api/vlans/:id` | VLAN aktualisieren |
| DELETE | `/api/vlans/:id` | VLAN löschen |
| GET | `/api/vlans/:id/references` | Abhängigkeits-Referenzen abrufen |
| GET | `/api/vlans/suggest-color` | Unbenutzte VLAN-Farbe vorschlagen |

## Subnetze (`/api/networks`)

::: tip
In der UI heißt diese Entität **Subnetze**. Aus Kompatibilitätsgründen bleiben die API-Pfade bei `/api/networks`.
:::

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | `/api/networks` | Subnetze auflisten (`site_id`-Filter unterstützt) |
| POST | `/api/networks` | Subnetz erstellen |
| GET | `/api/networks/:id` | Subnetz abrufen |
| PUT | `/api/networks/:id` | Subnetz aktualisieren |
| DELETE | `/api/networks/:id` | Subnetz löschen |
| GET | `/api/networks/:id/references` | Abhängigkeits-Referenzen abrufen |
| GET | `/api/networks/:id/utilization` | Subnetz-Auslastung abrufen (nur IPv4) |

#### IPv6-Subnetze

`subnet` nimmt auch ein IPv6-Präfix an. Die Antwort eines IPv6-Subnetzes enthält dann `address_family: 6`; IPv4-Subnetze haben dieses Feld nicht. IPv6-Adressen gehen als `ip_address` an die Endpunkte für Zuweisungen. Präfixe und Adressen kommen in der kanonischen Kurzform zurück.

- Ein `PUT` muss bei einem Subnetz `subnet`, `site_id`, `vlan_id`, `gateway` und `dns_servers` weglassen, bei einer Zuweisung `ip_address` und `network_id`, auch wenn sie unverändert sind.
- Bereiche, `free-ips` und `utilization` antworten mit `400`.
- Abgelehnte Anfragen enthalten `data.code`:

| Code | Status | Bedeutung |
|------|--------|-----------|
| `IPV6_INVALID_PREFIX` | 400 | Kein gültiges IPv6-Präfix |
| `IPV6_INVALID_ADDRESS` | 400 | Keine gültige IPv6-Adresse |
| `ADDRESS_OUTSIDE_NETWORK` | 400 | Die Adresse liegt außerhalb des Subnetzes |
| `ADDRESS_FAMILY_MISMATCH` | 400 | IPv4-Adresse in einem IPv6-Subnetz oder umgekehrt |
| `IPV6_NOT_SUPPORTED` | 400 | Für IPv6 nicht verfügbar oder ein nicht änderbares Feld |
| `NETWORK_SUBNET_CONFLICT` | 409 | Das Präfix gibt es am selben Standort und VLAN bereits |
| `IP_ALLOCATION_CONFLICT` | 409 | Die Adresse gibt es im Subnetz bereits |

### IP-Zuweisungen

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | `/api/networks/:id/allocations` | Zuweisungen im Subnetz auflisten |
| POST | `/api/networks/:id/allocations` | Zuweisung erstellen |
| GET | `/api/networks/:id/allocations/:allocId` | Zuweisung abrufen |
| PUT | `/api/networks/:id/allocations/:allocId` | Zuweisung aktualisieren |
| DELETE | `/api/networks/:id/allocations/:allocId` | Zuweisung löschen |
| GET | `/api/networks/:id/allocations/:allocId/references` | Switch-Ports auflisten, die mit dieser Zuweisung verbunden sind |

### IP-Bereiche

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | `/api/networks/:id/ranges` | Bereiche im Subnetz auflisten |
| POST | `/api/networks/:id/ranges` | Bereich erstellen |
| GET | `/api/networks/:id/ranges/:rangeId` | Bereich abrufen |
| PUT | `/api/networks/:id/ranges/:rangeId` | Bereich aktualisieren |
| DELETE | `/api/networks/:id/ranges/:rangeId` | Bereich löschen |

### Site-spezifischer Allocation-Feed

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | `/api/sites/:siteId/ip-allocations` | Erweiterte Zuweisungen für eine Site (oder `siteId=all`) |

## Layout-Templates

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | `/api/layout-templates` | Templates auflisten |
| POST | `/api/layout-templates` | Template erstellen |
| GET | `/api/layout-templates/:id` | Template abrufen |
| PUT | `/api/layout-templates/:id` | Template aktualisieren |
| DELETE | `/api/layout-templates/:id` | Template löschen |
| POST | `/api/layout-templates/:id/duplicate` | Template duplizieren |
| GET | `/api/layout-templates/:id/export` | Einzelnes Template exportieren |
| POST | `/api/layout-templates/import` | Template-Payload importieren |

## Benutzer

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | `/api/users` | Benutzer auflisten |
| POST | `/api/users` | Benutzer erstellen |
| GET | `/api/users/:id` | Benutzer abrufen |
| PUT | `/api/users/:id` | Benutzer aktualisieren |
| DELETE | `/api/users/:id` | Benutzer löschen |
| PUT | `/api/users/:id/password` | Passwort ändern |

## Suche, Dashboard, Topologie, Tools

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | `/api/search` | Globale Suche (Switches/VLANs/Subnetze/Zuweisungen/Bereiche/Templates/LAGs/Patch Panels) |
| GET | `/api/dashboard/stats` | Dashboard-Zähler/Auslastung |
| PUT | `/api/dashboard/dismissed-warnings/:kind/:entityId` | Warnung (`high_usage` oder `orphan_vlan`) für den angemeldeten Benutzer ausblenden; nur mit Sitzung |
| DELETE | `/api/dashboard/dismissed-warnings/:kind/:entityId` | Ausgeblendete Warnung wieder anzeigen; nur mit Sitzung |
| GET | `/api/subnet-calculator` | CIDR-Rechner |
| GET | `/api/sites/:siteId/topology` | Topologie-Graph-Payload |
| GET | `/api/sites/:siteId/topology-layout` | Gespeicherte Topologie-Positionen abrufen |
| PUT | `/api/sites/:siteId/topology-layout` | Topologie-Positionen speichern |
| DELETE | `/api/sites/:siteId/topology-layout` | Topologie-Positionen zurücksetzen |

## Device Library

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | `/api/device-library/search` | NetBox Device-Type-Library über GitHub API durchsuchen |
| GET | `/api/device-library/device` | Einzelnes NetBox-YAML laden und in ezSWM-Template konvertieren |

Beide Endpunkte benötigen Internetzugriff auf GitHub und können bei Ausfall `503` zurückgeben.

## Datenverwaltung und Import/Export

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | `/api/backup/export` | Vollständiges DB-Backup als JSON (`schema: "sqlite-v1"`, mit IPv6-Subnetzen `"sqlite-v2"`) |
| POST | `/api/backup/import` | Vollständige DB-Wiederherstellung aus Backup-Payload |
| GET | `/api/data/export` | Inventar-Export ohne Benutzer, Patch Panels und SSO-Einstellungen; kein Voll-Backup |
| POST | `/api/data/import` | Legacy-Endpunkt für Entity-Import (`{ type, data[] }`) |
| GET | `/api/data/template` | CSV-Header-Vorlage für Legacy-Import |
| GET | `/api/export/:entity` | Eine Entity-Tabelle (`switches|vlans|networks|allocations|templates`) als JSON/CSV exportieren |
| POST | `/api/import/:entity` | Per-Entity-Bulk-Import (`switches|vlans|networks|allocations|ranges|templates`), nur IPv4 |
| GET | `/api/import/template/:entity` | JSON-Importvorlage für unterstützte Entity |

`/api/export/networks` und `/api/export/allocations` enthalten nur IPv4-Einträge. Wurden IPv6-Einträge ausgelassen, hat die Antwort den Header `X-Export-Omitted-IPv6: networks=<n>,allocations=<m>`. Die vollständige Kopie mit IPv6 ist `/api/backup/export`. Ein Import mit einer IPv6-Zeile antwortet mit `400` und `IPV6_NOT_SUPPORTED` und schreibt nichts.

### Aktuelle Full-Backup-Payload

Mit mindestens einem IPv6-Subnetz ist `schema` `"sqlite-v2"`, und jede Zeile in `networks` hat eine `address_family` von `4` oder `6`. `POST /api/backup/import` nimmt beide Formate an und prüft Familien, Präfixe und Adressen, bevor es etwas ändert. Versionen vor 0.50.0 lehnen `sqlite-v2` ab; für den Rückweg stelle eine Kopie von vor dem Upgrade wieder her.

`/api/backup/export` enthält aktuell:

```json
{
  "version": "0.37.1",
  "created_at": "2026-09-04T00:00:00.000Z",
  "schema": "sqlite-v1",
  "data": {
    "sites": [...],
    "users": [...],
    "switches": [...],
    "ports": [...],
    "vlans": [...],
    "networks": [...],
    "ipAllocations": [...],
    "ipRanges": [...],
    "layoutTemplates": [...],
    "lagGroups": [...],
    "activity": [...],
    "settings": [...],
    "publicTokens": [...],
    "topologyLayouts": [...],
    "oidcConfig": [...],
    "patchPanels": [...],
    "patchPanelSockets": [...],
    "patchPanelTokens": [...]
  }
}
```

Die Payload enthält in `data` außerdem drei Patch-Panel-Arrays (oben abgekürzt): `patchPanels`, `patchPanelSockets` und `patchPanelTokens`. Ein Admin-Voll-Backup enthält Passwort-Hashes, das verschlüsselte OIDC-Secret und öffentliche Patch-Panel-Tokenwerte (nie ein Klartext-OIDC-Client-Secret, den OIDC-Verschlüsselungsschlüssel oder offene Login-Transaktionen). Zugriffstokenwerte sind so wie gespeichert nutzbar; Backups daher vertraulich halten.

Regeln von `POST /api/backup/import` für diese Schlüssel: Fehlen alle drei (Legacy-Backup), wird der Import nur akzeptiert, wenn aktuell keine Patch Panels, Sockets oder Tokens existieren, sonst `400` vor jeder Änderung. Ist einer vorhanden, müssen alle drei Arrays sein (teilweise, `null` oder kein Array → `400`). Drei leere Arrays sind ein bewusster leerer Snapshot und löschen vorhandene Patch Panels:

```json
{ "schema": "sqlite-v1", "data": { "users": [...], "patchPanels": [], "patchPanelSockets": [], "patchPanelTokens": [] } }
```

Hinweis: Diese verkürzte Skizze ist kein sicheres vollständiges Backup. Verwende eine vollständig exportierte Payload, damit keine ausgelassenen Daten verloren gehen; ein Restore benötigt einen nutzbaren lokalen Administrator in `users` sowie die oben genannten Patch-Panel-Array-Regeln.

## Aktivität

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | `/api/activity` | Aktivitätseinträge auflisten |
| POST | `/api/activity/:id/undo` | Undo für unterstützte Entitätsänderungen (`create/update/delete` bei einfachen Entitätstypen; nicht unterstützte Kombinationen liefern `422`) |

## Admin-Recovery

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| POST | `/api/admin/recover-allocations` | Nur Admin: Recovery archivierter IP-Zuweisungen (`?apply=1` führt aus; Standard ist Dry-Run) |
