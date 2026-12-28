## [Unreleased]

### Hinzugefügt
- Projektlokales GitHub Spec Kit v1.5.0 (OpenCode-Befehle, Constitution, Vorlagen) und manueller Befehl `/ralph.review`; Ablauf in `.ai/SPEC_KIT_WORKFLOW.md`. Nur Prozess, keine App-Änderung.
- Neue `TODO.md` im Projektroot: kurze zentrale Checkliste der offenen Aufgaben (Port-Miniatur in der Switch-Übersicht; drei gemeldete iPhone-UI-Fehler, deren Reproduktion und Behebung ausstehen) mit Links zur langfristigen Strategie. Nur Dokumentation, keine App-Änderung.

### Geändert
- MCP-Server: MCP SDK auf 1.32.3 aktualisiert.
- Dokumentationsseite (EN/DE): Das Hero-Bild der Startseite hat jetzt auf Desktop mit feinem Zeiger einen stärkeren, begrenzten 3D-Effekt, der der Maus folgt (bis etwa 7°/9° Neigung, leichte Verschiebung, Anhebung und Skalierung 1,025). Auf Touch/Mobilgeräten bleibt er aus und `prefers-reduced-motion` wird respektiert; der Tastaturfokus bleibt unverändert, die gruppierte Navigation/Seitenleiste bleibt in beiden Sprachen erhalten. Der Button „Get Started“ nutzt jetzt dunklen Text auf grünem Hintergrund (Kontrast 8,69 normal, 6,01 Hover/gedrückt) mit sichtbarem Fokusrahmen, und der Dashboard-Screenshot wurde durch ein reichhaltigeres synthetisches Beispiel (Warnungen zu verwaisten VLANs, ein stark ausgelastetes Netz) ersetzt. Die Dashboard- und Switch-Listen-Screenshots der Anleitung wurden mit dem aktuellen Stand neu aufgenommen (synthetische Daten, englisch, dunkel). Nur Dokumentation, keine App-Änderung.

### Behoben
- Browsertests warten auf das geladene Seitenleistenlogo, die Rückmeldung des OIDC-Formulars und die gespeicherte Sprache. Testdaten werden nach dem Verlassen der Testseite entfernt.
- MCP-Image-Publish-Workflow: Die GHCR-Tag-Prüfung erkennt jetzt die exakte Buildx-Meldung „`<Image>:<Version>`: not found“ (sowie die klassischen „manifest unknown“-Meldungen für genau dieses Image) als fehlenden Tag, sodass eine neue Version gepusht werden kann. Vorhandene Tags werden weiterhin übersprungen; Authentifizierungs-, Netzwerk- und alle anderen oder gemischten Fehler lassen den Lauf weiterhin fehlschlagen. Ein erfolgreicher Login beweist keine Schreibberechtigung für das Paket.

## [0.50.0] — 2026-12-27

### Hinzugefügt
- IPv6-Subnetze: anlegen, auflisten, öffnen, umbenennen und löschen, allein oder neben einem IPv4-Subnetz im selben VLAN, und einzelne IPv6-Adressen von Hand eintragen. Abgelehnte Eingaben nennen den Grund. Nicht enthalten: Gateway und DNS-Server, Bereiche, freie Adressen, Auslastung, Adress-Karte und Rückgängigmachen für IPv6. Vorhandene IPv4-Daten bleiben unverändert.
- Ein vollständiges Backup enthält IPv6 und nutzt dann das Format `sqlite-v2`, das ältere Versionen nicht wiederherstellen können; ohne IPv6 bleibt es bei `sqlite-v1`. Exporte pro Entität bleiben auf IPv4 beschränkt und nennen die Zahl der ausgelassenen Einträge im Header `X-Export-Omitted-IPv6`. Für den Weg zurück zu einer älteren Version stelle eine Kopie von vor dem Upgrade wieder her.

### Behoben
- Subnetz-Detailseite: Wird eine Adresse aus ihrem Bearbeiten-Fenster heraus gelöscht, schließt sich das Fenster jetzt mit.

## [0.49.1] — 2026-12-27

### Behoben
- Formulare zum Anlegen von Standorten, Subnetzen, VLANs und Switches sowie das VLAN-Bearbeiten: Der erste Klick auf „Speichern“ direkt nach dem Korrigieren eines Fehlers geht nicht mehr verloren.
- Das Umbenennen eines Subnetzes oder Patchpanels, das über seine namensbasierte Adresse geöffnet wurde, endet nicht mehr mit „Nicht gefunden“; die Seite wechselt zur neuen Adresse.

## [0.49.0] — 2026-12-27

### Hinzugefügt
- Subnetz-Detailseite: Adress-Karte neben der Liste, mit einer Kachel pro Adresse in den Farben des Auslastungsbalkens. Beim Zeigen auf eine Kachel erscheinen die hinterlegten Infos; ein Klick öffnet den Eintrag oder legt für eine freie Adresse eine Zuweisung an. Subnetze größer als /24 sind in /24-Blöcke geteilt; ab /16 bleibt es bei der Liste.
- Beim Hinzufügen einer IP-Zuweisung auf der Subnetz-Seite wird jetzt die nächste freie Adresse vorgeschlagen, zuerst aus einem statischen Bereich.

### Behoben
- `GET /api/networks/:id/free-ips` und das MCP-Werkzeug `find_free_ip` geben das Gateway des Subnetzes nicht mehr als freie Adresse aus.
- Die Browsertests der Login-Seite warten, bis die Seite bedienbar ist, und bei einer fehlgeschlagenen SSO-Statusabfrage auch auf die Antwort.

## [0.48.2] — 2026-12-22

### Geändert
- Nuxt auf 4.7.1, Nuxt UI auf 4.13.2 und Nuxt i18n auf 10.8.0 aktualisiert. Damit sind auch sechs bekannte Schwachstellen in indirekten Abhängigkeiten behoben.
- Testwerkzeug Vitest auf 5.1.2 und Mermaid in der Dokumentation auf 12.4.1 aktualisiert. Keine App-Änderung.

## [0.48.1] — 2026-12-22

### Sicherheit
- Node.js-Laufzeit in den App- und MCP-Images von 26.13.0 auf 26.15.1 aktualisiert. Enthalten sind die Sicherheitsfixes aus Node.js 26.15.0.

## [0.48.0] — 2026-12-22

### Hinzugefügt
- Dashboard: Port-Belegung pro Switch. Ein Balken je Switch ersetzt den Ring über alle Ports.
- Dashboard: Warnungen lassen sich über das Augen-Symbol ausblenden und wieder anzeigen. Das gilt nur für das eigene Konto. Eine Warnung kommt zurück, wenn das Problem behoben war und erneut auftritt. Doppelte IPs bleiben immer sichtbar.
- Dashboard: Schnellzugriffe zum Anlegen von Switch oder Subnetz.

### Geändert
- Dashboard: Warnungen stehen jetzt oben und brauchen deutlich weniger Platz.
- Dashboard: Die vier Kacheln zeigen eine kurze Zusatzinfo, etwa „138 von 240 Ports aktiv“.
- Dashboard: Favoriten stehen mit Stern oben in der Switch- und Subnetz-Liste statt in einem eigenen Abschnitt.
- Dashboard: Die letzten Aktivitäten zeigen nur den gewählten Standort und fassen aufeinanderfolgende Änderungen am selben Objekt zusammen. „Alle Standorte“ zeigt weiterhin alles. Einträge zu Objekten, die vor dieser Version gelöscht wurden, haben keinen gespeicherten Standort und erscheinen nur dort.
- Datenbankmigration (läuft automatisch): Aktivitäten speichern ihren Standort, ausgeblendete Warnungen werden pro Benutzer gespeichert. Beides ist im Backup enthalten.

## [0.47.6] — 2026-12-22

### Geändert
- Die Sieben-Tage-Regel für neue npm-Versionen greift wieder. pnpm 11 ignoriert sie in `.npmrc`, daher steht sie jetzt in `pnpm-workspace.yaml`; Dependabot wartet vor npm-Updates ebenfalls sieben Tage.

### Behoben
- Alle Icons sind jetzt in der App enthalten. Die meisten wurden zur Laufzeit von einem externen Icon-Dienst geladen und blieben ohne Internetzugang unsichtbar, auch auf reinen Icon-Schaltflächen.
- Dashboard: Der Ring zum Port-Status zeigt keinen farbigen Punkt mehr für einen Status ohne Ports.

## [0.47.5] — 2026-12-22

### Geändert
- App- und MCP-Abhängigkeiten aktualisiert: marked 18.4.1, openid-client 6.9.1, Tailwind CSS 4.3.5 und v-network-graph 0.10.5 sowie Entwicklungswerkzeuge (ESLint 10.17.0, Playwright 1.66.0, vue-tsc 3.4.1, tsx 4.23.16, Tabler-Icons 1.2.51, Node.js-Typen). Die GitHub Actions für pnpm, Node.js, Docker-Login und Pages-Artefakte wurden aktualisiert. Alle npm-Versionen sind mindestens sieben Tage alt. Keine Funktions-, API- oder Datenbankänderung.

## [0.47.4] — 2026-11-18

### Behoben
- Backups und Inventare seitenweise aus einer temporären SQLite-Kopie ausgeben. JSON- und CSV-Exporte einzelner Entitäten behalten ihr bisheriges Format.
- Standard-Compose per Digest festschreiben und zu jedem Release eine passende Compose-Datei veröffentlichen.

## [0.47.3] — 2026-11-18

### Behoben
- Standard-Compose an Loopback binden und die Image-Auswahl per Digest ermöglichen.
- Für JWT im Produktivbetrieb mindestens 32 Byte verlangen und bekannte Platzhalter ablehnen. Einen Zufallswert mit `openssl rand -hex 32` erzeugen.
- Ersten Admin atomar einrichten. Beim Restore einen anmeldbaren lokalen Admin prüfen und kanonische Einstellungen wiederherstellen.
- Veraltete OIDC-Anmeldeentscheidungen verwerfen und parallele Discovery derselben Konfiguration zusammenfassen.
- MCP-Standortfilter für Switches, VLANs und Netzwerke anwenden sowie Antwortgröße und aktive HTTP-Verbindungen begrenzen.
- Browser-Schreibzugriffe anderer Origins blockieren, fehlgeschlagene Passwortversuche drosseln und JSON-Uploads für Import und Restore begrenzen.
- Einmalige API-Token-Antworten vor Caching schützen und in der Oberfläche bei einem Kontowechsel verwerfen.
- Explizite Switch-Standortauswahl strikt behandeln, Bereichssuche nach Standort filtern und Tabellenformel-Präfixe im CSV-Export neutralisieren. JSON bewahrt die Originalwerte.

## [0.47.2] — 2026-11-11

### Geändert
- E2E-Specs (nur Tests, keine App-Änderung): Ursprünge sind nicht mehr auf 3105/3106 festverdrahtet; ein gemeinsamer Helfer `tests/e2e/helpers/ownedRun.ts` akzeptiert nur die exakten `E2E_BASE_URL`/`E2E_SETUP_URL` eines eigenen Laufs (Marker `owned-run.json` in `E2E_RUN_DIR`) und schlägt sonst fehl. Specs mit echtem Backend und Screenshots werden bei fehlenden `OIDC_E2E_*`-Flags nicht mehr übersprungen (Screenshots landen im Artefaktverzeichnis des Laufs), die Public-Switch-View-Spec legt ihren eigenen Switch/LAG/Token an und räumt auf (Fehler beim Anlegen lassen sie fehlschlagen), und Spec-Dateien setzen die Sprache des Wegwerf-Admins zuerst auf Englisch. Veraltete Verträge in den Specs zu Einstellungs-Karten, Typografie, Switch/Template, Benutzern und Login-Theme korrigiert. Validiert auf der zusammengeführten 0.47.1-Abhängigkeitsbasis (Node 26.13.0, pnpm 11.28.10): vollständiger zentraler E2E-Lauf mit 357 bestanden, 0 fehlgeschlagen, 0 übersprungen, 0 instabil. Zusätzlich behoben: Der Credential-Ignore-Test prüft jetzt den laufspezifischen, privaten Auth-State-Vertrag, das Setup-Wizard-Projekt hängt vom Auth-Projekt ab und der Persona-Login wartet vor dem Ausfüllen auf die Hydration. Der Runner übergibt die generierten JWT-/OIDC-Secrets und die öffentliche Basis-URL als `NUXT_*`-Runtime-Overrides an die gebauten Server (ein sauberer CI-Build hat kein `JWT_SECRET`, der eingebaute Standardwert war leer und `/api/auth/setup` lieferte 500). Nur Chromium; Safari, ein echter Identity Provider und ein Security-Audit waren nicht Teil dieser Prüfung.

### Behoben
- Dashboard: Ein fehlgeschlagenes Laden der Daten zeigt jetzt einen Fehler mit Wiederholen-Aktion statt wie ein leerer Standort auszusehen. Wiederholen lädt die Daten ohne Seiten-Neuladen neu.
- Dashboard: Warnungen zu hoher Auslastung und verwaisten VLANs verlinken jetzt auf die betroffenen Netzwerke/VLANs, und favorisierte Switches zeigen ihre vorhandenen Subnetz- und Standort-/IP-Angaben, sofern gepflegt (optional; bei leeren Feldern nichts). Keine Daten- oder API-Änderung. Standortbezogene letzte Aktivität ist nicht umgesetzt; die Aktivität bleibt global.

## [0.47.1] — 2026-11-10

### Changed
- Abhängigkeiten von App, Docs und MCP aktualisiert, darunter Nuxt 4.6.4, Nuxt UI 4.12.0, Prisma 7.10.1, nanoid 6 und v-network-graph 0.10.2. App-/MCP-Container und CI verwenden Node.js 26.13.0 und pnpm 11.28.10; GitHub Actions und Workspace-Versionen sind exakt festgelegt. Die npm-Mindestwartezeit von sieben Tagen bleibt aktiv, mit einer ausdrücklichen Ausnahme nur für Playwright 1.65.0.

## [0.47.0] — 2026-11-02

### Hinzugefügt
- Switch-Übersicht: Switch-Karten zeigen in Karten- und Listenansicht jetzt eine kompakte, schreibgeschützte Port-Vorschau. Stacks zeigen eine sichtbare Zusammenfassung der Stack-Mitglieder und Ports, die sich per Touch oder Tastatur auf- und zuklappen lässt. Die Port-Bearbeitung bleibt auf der Switch-Detailseite.

### Geändert
- Switch-Karten (Kartenansicht): Modell, Standort/IP und Tags stehen jetzt direkt unter Name und Rolle, ohne reservierte Leerflächen. Tags verteilen sich auf mehrere Zeilen; lange Texte werden gekürzt. Kartenfüße bleiben ausgerichtet. Die Listenansicht bleibt unverändert.
- Dashboard: kompakte, responsive Kennzahlen-Karten, Portstatus neben der IP-Auslastung auf dem Desktop, klarere Abstände und Tastaturfokus sowie korrekte Einzahl/Mehrzahl bei deutschen und englischen Subnetz-Zahlen. Bestehende Daten und Aktionen bleiben unverändert.
- Switch-Übersicht: Eingeklappte Stack-Karten zeigen jetzt die ersten zwei Member mit denselben Port-Quadraten wie einzelne Switches; die Member-Bezeichnung (M1, M2) steht innerhalb des Rahmens, die zusätzlichen Member-Umrandungen und Port-Zähler entfallen. Bei Stacks mit mehr als zwei Membern nennt eine lokalisierte Zeile oberhalb der Rahmen die übrigen (z. B. „+1 weiterer Member (M3)“, „+2 weitere Member (M3–M4)“) neben der Schaltfläche, die die Frontplatten aller Member auf- und wieder zuklappt. Ein Stack, dessen Member alle sichtbar sind (zwei Member), zeigt keine Schaltfläche; Screenreader erhalten die Port-Zusammenfassung für jeden Member. Einzelne Switches bleiben unverändert; ein Stack ohne passendes Layout-Template zeigt bis zum Aufklappen weiterhin keine Vorschau.

### Behoben
- Dashboard: lesbare Port-Gesamtzahl, Statuszahlen und Warntexte im Hell- und Dunkelmodus; übersetzte Beschriftungen für IP-Zuweisungen, Portstatus, Warnungen und Subnetz-Hinweis auf Deutsch und Englisch. Die IP-Kachel öffnet jetzt die IP-Adressübersicht und zählt nur Zuweisungen in Subnetzen des gewählten Standorts. Letzte Aktivitäten bleiben standortübergreifend.

## [0.46.1] — 2026-10-28

### Behoben
- Smartphone-Layouts (gemeldete iPhone-Fehler; in Chromium bei 390 und 320 px geprüft und am 2026-10-29 vom Benutzer auf einem iPhone gegen die bereitgestellte 0.46.1-Testdomain bestätigt): In der Switch-Übersicht stehen Suche und Filter-Dropdowns jetzt in voller Breite über den umbrechenden Ansichts-/Aktionsschaltflächen, statt sie zu überlappen. Auf Touch-Geräten liegen die Aktionsschaltflächen der Switch-Karten (Karten- und Listenansicht) im normalen Kartenlayout, statt die Kartenüberschrift zu verdecken; das Hover-/Fokusverhalten auf dem Desktop bleibt unverändert. In der IP-Adress-Übersicht sind Suche und Filter auf Smartphones in voller Breite. Das dekorative dunkle Ausblend-Overlay am rechten Rand der horizontal scrollenden Portdarstellung wurde entfernt, sodass beim Scrollen kein dunkles Band mehr bleibt (Switch-Details, Layout-Vorlagen, öffentliche Ansicht). Dass der Kopf der IP-Tabelle die erste Zeile teilweise verdeckt, ließ sich in Chromium nicht reproduzieren; es wurde keine Codeänderung am Sticky-Header vorgenommen, die iPhone-Prüfung des Benutzers ergab kein verbleibendes Problem.
- Repository- und Build-Kontext-Hygiene: Der Playwright-Auth-Zustand (`tests/e2e/.auth/`) und die lokalen Dateien `admin-token`/`viewer-token` werden jetzt von Git ignoriert und aus dem Docker-Build-Kontext ausgeschlossen; `tests/e2e/.auth/user.json` wird nicht mehr versioniert (das Setup-Projekt erzeugt sie neu; die Git-Historie wird nicht umgeschrieben und es wurden keine Zugangsdaten rotiert). Ein Regressionstest prüft die Ignore-Muster und den Ausschluss aus dem Docker-Kontext ausschließlich mit Dummy-Dateien; die `.env.example`-Ausnahmen stehen in `.dockerignore` nach allen Ausschlüssen.

## [0.46.0] — 2026-10-26

### Hinzugefügt
- API-Token-Grundlage für MCP-Anbindungen: Lokale Konten können unter Einstellungen → Konto eigene Tokens erstellen, auflisten und widerrufen, einschließlich gemeinsamem Widerruf und optionalem Ablaufdatum. Secrets werden einmal angezeigt und nur als SHA-256-Hash gespeichert; Token-Namen sind pro Konto eindeutig und jedes Konto kann höchstens zehn Tokens besitzen. Admins können Tokens anderer Benutzer über eigene, ausschließlich per JWT erreichbare API-Routen auflisten und widerrufen.
- Token-Anfragen verwenden die aktuelle Datenbankrolle des Eigentümers und werden bei bereits protokollierten Aktionen entsprechend zugeordnet. Zugangsdaten-, Konto-, Backup- und Einstellungsänderungen sowie rohe Aktivitäts-/Export-/Importzugriffe und unsichere Löschoperationen sind für API-Tokens gesperrt; Viewer-Tokens bleiben lesend. Ungültige Authorization-Header fallen nicht mehr auf ein gültiges Sitzungscookie zurück. Exporte enthalten keine API-Tokens und jede vollständige Wiederherstellung widerruft alle vorhandenen API-Tokens. Passwortänderungen widerrufen Tokens nicht. Das MCP-Server-Paket sowie spätere geprüfte Datentransfer-, Undo- und Löschwerkzeuge gehören noch nicht zu dieser Phase.
- OIDC/SSO-Konten können aus einer gültigen SSO-Sitzung eigene API-Tokens erstellen (gleiche Rollen, Limits, Eigentümerschaft und optionales Nie-Ablaufen wie lokale Konten); bei jedem Aufruf gilt die Datenbankrolle. SSO-Tokens werden dauerhaft gelöscht, atomar mit der Sitzungsinvalidierung, wenn ein validierter SSO-Login vom Gruppen-Mapping abgelehnt wird; jede gespeicherte sicherheitsrelevante SSO-Konfigurationsänderung (Aktivierung/Deaktivierung, Issuer, Client, Secret, Scopes, Gruppen-Claim, Gruppenrichtlinie) widerruft alle SSO-Tokens. Kosmetische Anbieternamen, beobachtete Gruppen und unveränderte Speicherungen widerrufen nichts; vorübergehend nicht nutzbares SSO setzt Tokens aus. Eine vor Ablehnung oder Konfigurationsänderung authentifizierte Anfrage kann kein Token mehr erzeugen. Lokale Tokens bleiben unberührt.
- MCP-Server-Paket (`mcp/`, `ezswm-mcp`) über stdio: lesende Werkzeuge für Standorte, Switches, VLANs, Netzwerke, IP-Zuweisungen, IP-Bereiche, LAG-Gruppen, Gerätetyp-Kategorien, Einstellungen, Subnetz-Informationen, Suche und den bereinigten Dokumentations-Export. Es authentifiziert sich mit einem bestehenden ezSWM-API-Token aus der serverseitigen Konfiguration (`EZSWM_URL`, `EZSWM_TOKEN`/`EZSWM_TOKEN_FILE`); Upstream-Authentifizierung, Rollenprüfung und Fachlogik bleiben in der App, und das Upstream-Token wird nie an MCP-Clients weitergegeben. Begrenzte Antworten enthalten, soweit unterstützt, einen `more_available`-Hinweis; Fehler der App werden in lesbare Meldungen übersetzt.
- Gehosteter MCP-Transport: Das Paket `ezswm-mcp` stellt dieselben schreibgeschützten Werkzeuge zusätzlich über einen zustandslosen Streamable-HTTP-Transport unter `/mcp` bereit (SDK 1.32.1, keine neuen Abhängigkeiten). Dies wird ausschließlich über `PORT` aktiviert; ohne `PORT` nutzt das Paket weiterhin stdio. Standardmäßig wird nur auf Loopback gebunden; ein Nicht-Loopback-Bind erfordert das ausdrückliche Opt-in `EZSWM_HTTP_ALLOW_REMOTE_BIND=true` zusätzlich zu nicht-leeren Allowlisten `EZSWM_HTTP_ALLOWED_HOSTS` und `EZSWM_HTTP_ALLOWED_ORIGINS`. Jede Anfrage muss ein gültiges Bearer-Client-Token aus `EZSWM_MCP_AUTH_TOKEN` (Kommaliste) oder `EZSWM_MCP_AUTH_TOKEN_FILE` tragen; es gibt keinen unauthentifizierten Betrieb, Tokens müssen das Präfix `ezswm_` haben und sich vom Upstream-`EZSWM_TOKEN` unterscheiden, der Vergleich erfolgt in konstanter Zeit und das Token wird nie ausgegeben. Unbekannte Host- oder Origin-Werte werden abgelehnt, bevor der MCP-Pfad überhaupt geprüft wird. TLS wird von einem Reverse-Proxy erwartet; Proxys, die `Host` umschreiben, müssen diesen Namen in `EZSWM_HTTP_ALLOWED_HOSTS` aufnehmen. SIGINT/SIGTERM beenden Listener und aktive Transfers geordnet. Docker-Image, CI-Anbindung und Client-Dokumentation gehören nicht zu dieser Phase.
- Sanitärer Dokumentations-Datentransfer für API-Tokens: `GET /api/export/:entity` ist für Switches, VLANs, Netzwerke und Zuweisungen verfügbar, und JSON-Antworten werden auf die positive Feld-Allowlist der jeweiligen Entität (die CSV-Spalten) reduziert, sodass keine Benutzer-Zugangsdaten, API-Token-Hashes oder öffentlichen Tokens zurückgegeben werden. Layout-Template-Exporte und alles andere unter `/api/export` bzw. `/api/data/export` bleiben gesperrt. `POST /api/import/:entity` ist nur für Switches, VLANs, Netzwerke, Zuweisungen und Bereiche verfügbar; roher `/api/data/import`, Layout-Template-Importe und Template-Payloads bleiben gesperrt. JWT/UI-Exporte behalten ihre bisherige Rohform.
- Sicheres Löschen für API-Tokens: `DELETE /api/networks/:id`, `/api/networks/:id/allocations/:allocId`, `/api/networks/:id/ranges/:rangeId`, `/api/vlans/:id` und `/api/switches/:id/lag-groups/:lagId` zeigen vor dem Löschen ihre Auswirkungen an. API-Token-Aufrufe erhalten zuerst eine zerstörungsfreie Vorschau (betroffene Zeilen, geleerte Port-Verknüpfungen, enttagte Netzwerke und bei VLANs blockierende Konflikte; die LAG-Vorschau enthält die gewählten Optionen `delete_remote`/`reset_ports`) mit einem `impactToken`. Das Löschen erfordert `confirm=true` zusammen mit diesem Token; ein veraltetes Token liefert 409 mit frischer Vorschau, ein fehlendes Token 400, und in beiden Fällen wird nichts geändert. Die Ausführung liest den Zustand erneut und löscht in einer Transaktion, sodass Netzwerk-, Zuweisungs- und Bereichsdaten nicht teilweise entfernt werden und ein fehlgeschlagenes Netzwerk-Löschen seine Kinder zurückrollt. Ein blockiertes VLAN-Löschen liefert weiterhin 409 `VLAN_NETWORK_SUBNET_CONFLICT` mit Konfliktliste und ändert nichts. JWT/UI-Aufrufe behalten das bisherige Verhalten ohne Vorbedingung. Löschen von Standorten, Switches und Gerätetypen, Datenimport/-export und Aktivitäts-Rückgängig bleiben für API-Tokens gesperrt.
- Freie-IP-Suche: `GET /api/networks/:id/free-ips?count=n` (Viewer-tauglich, 1–100, Standard 1) liefert die nächsten freien nutzbaren Host-IPs eines Netzwerks und überspringt dabei zugewiesene und reservierte Adressen per Interval-Merge; `/31` und `/32` liefern beide Adressen (inklusive Netzwerk/Broadcast). Das Ergebnis ist hinweisend und garantiert nichts gegen nebenläufige Schreibzugriffe. Unbekannte Netzwerke liefern 404.
- Bereinigtes MCP-Aktivitätsprotokoll und begrenztes Undo: `GET /api/activity/mcp` liefert API-Tokens eine begrenzte, bereinigte Aktivitätsliste (ID, Zeitstempel, Anzeigename des Akteurs, Aktion, Entitätstyp/-ID/-Name, Undo-Fähigkeit mit Begründung), ohne Rohzustände offenzulegen; die rohen `/api/activity`-Routen bleiben für Tokens gesperrt. `POST /api/activity/mcp/:id/undo` setzt denselben zweiphasigen Vertrag wie das sichere Löschen um (Vorschau, `confirm=true` plus `expectedUndoToken`, veraltetes Token 409 mit frischer Vorschau, atomarer Zustands-Re-Check) und unterstützt das Rückgängigmachen jüngerer VLAN-, Netzwerk-, IP-Zuweisungs- und IP-Range-Aktionen (Anlegen/Ändern) sowie ausschließlich Standort-Änderungen; das Anlegen einer Entität wird per Guarded-Delete mit Impact-Vorschau rückgängig gemacht, Änderungen stellen den aufgezeichneten Snapshot wieder her. Gehärtet: Änderungseinträge mit fehlendem oder fehlerhaftem Snapshot werden abgelehnt, Invarianten und Zustandsbedingung werden in der Schreibtransaktion erneut geprüft, und gelöschte Entitäten werden absichtlich nie wiederhergestellt. Alles andere (Löschaktionen, Standort anlegen, Switch-, Port-, LAG-, Gerätetyp-, Patchpanel-, Layout-Template-, Import- und Zugangsdaten-Aktionen) wird als nicht undo-fähig gemeldet und mit 422 abgelehnt; die Rolle wird zur Ausführungszeit erneut gelesen, und Konflikte brechen ohne Teilwrites ab. Die bestehende JWT-only-Undo-Route und die Dashboard-Statistiken bleiben unverändert und für Tokens gesperrt.
- MCP-Schreibwerkzeuge: Das Paket `ezswm-mcp` registriert neben den lesenden nun 23 schreibende Werkzeuge (darunter `undo_activity`) — Switch anlegen/ändern (kein Löschen), einzelne und Bulk-Port-Änderungen, VLAN/Netzwerk/IP-Zuweisung/IP-Range/LAG anlegen/ändern/löschen (LAG-Löschen reicht `delete_remote`/`reset_ports` durch), Gerätetyp anlegen/ändern (kein Löschen) sowie `import_documentation_data` über den bereinigten API-Token-Import. Destruktive Werkzeuge nutzen den zweiphasigen Vorschau-/Bestätigungsvertrag mit `expectedImpactToken`; veraltete Tokens geben die frische Vorschau des Servers über HTTP 409 zurück. Standort-Anlegen/Löschen, Switch-Löschen, Patchpanel und Kategorie-Löschungen sind bewusst nicht freigegeben. Neue lesende Werkzeuge `find_free_ip`, `list_activity` und `undo_activity` bilden die Endpunkte oben ab.

### Geändert
- MCP-Testkonfiguration: `mcp/test/tsconfig.json` gibt den eigenständigen `ezswm-mcp`-Vitest-Suites eine eigene TypeScript-Konfiguration, sodass sie nicht mehr auf die Root-tsconfig zurückfallen, die das generierte `.nuxt/tsconfig.json` erweitert (CI lieferte ohne `.nuxt` null Tests). Nur Tests; keine Laufzeitänderung.
- API-Token-Richtlinie: `GET`/`HEAD /api/layout-templates/{id}/export` wird für API-Tokens jetzt verweigert (403), wie `/api/export/templates`; JWT-Sitzungen und übrige Layout-Template-Routen bleiben unverändert. Ein eingechecktes Routeninventar im Test vergleicht jede `server/api`-Routendatei mit der erwarteten API-Token-Richtlinie.
- MCP-Dokumentation (EN/DE): Quellcode-Build und Client-Beispiele für Claude Desktop, Cursor und OpenCode V2 sowie HTTP-Konfiguration und TLS-/Host-/Origin-Anforderungen. Die Anleitung trennt App-Upstream-Token und statische HTTP-Client-Allowlist ausdrücklich: Ablauf und Widerruf von Client-Tokens werden nicht gegen ezSWM geprüft; das Rotieren der Allowlist erfordert einen Neustart. Außerdem wird klargestellt, dass das Upstream-Token (`EZSWM_TOKEN`/`EZSWM_TOKEN_FILE`) nur beim MCP-Start gelesen wird; ein Austausch erfordert einen MCP-Neustart. Die Anleitung beschreibt zudem den Betrieb des lokal gebauten Docker-Images über stdio (`-e PORT=` ist nötig, weil das Image standardmäßig `PORT=3000` setzt) und den Verifikationsstand: stdio- und zustandslose HTTP-Smoke-Checks mit dem SDK-Client (41 Werkzeuge, 18 lesend / 23 schreibend; Ablehnung bei Auth/Host/Origin; ein Admin-VLAN-Create mit Rücklesen, Viewer-403 ohne angelegte Daten, Widerruf des Upstream-Tokens → 401). Übrige Schreibwerkzeuge, GUI-Clients, TLS-Proxy, Compose und Registry-Veröffentlichung sind weder verifiziert noch behauptet.
- Dokumentation: Die öffentlichen Startseiten (EN/DE), FAQ und Installationshinweise beschreiben die Speicherung nun korrekt: Es wird kein externer Datenbankserver benötigt, die Daten liegen in einer eingebetteten SQLite-Datenbank (über Prisma) im Datenverzeichnis, und JSON dient nur für Backups sowie Import/Export (`schema: "sqlite-v1"`). Die Anleitung für manuelle Backups sagt nun, dass das gesamte Datenverzeichnis (`db.sqlite` plus ggf. WAL/SHM-Dateien) nur bei gestoppter Anwendung kopiert werden darf, und die FAQ empfiehlt nicht mehr, `users.json` zur Passwort-Wiederherstellung zu löschen.
- Dokumentations-Branding: Der Header der englischen und deutschen VitePress-Seiten zeigt nun das vollständige aktuelle Logo, gefolgt nur von „Docs“; das Titelbild zeigt neben der unveränderten grünen Überschrift `ezSWM` und dem Beschreibungstext nur noch das grüne Switch-Symbol. Die Seitentitel behalten den vollständigen Dokumentationsnamen.

### Behoben
- MCP `list_ip_allocations` und die Abschnitte Zuweisungen/Bereiche von `get_network` lieferten leere Listen: Sie erwarteten ein einfaches Array, die REST-Routen liefern aber `{ data, meta: { total } }`. Sie lesen nun die eingebetteten Zeilen (Limit 100, `more_available` und gemeldete Gesamtzahl bleiben erhalten) und melden bei unerwarteter Antwort einen Fehler statt einer leeren Liste. Die Unit-Tests verwenden jetzt die echte Antwortform. Live mit dem korrigierten MCP-Image geprüft: auf der Testdomain Viewer-Lesen aller 18 Lesetools und kanonische 403-Sperren für alle 23 Schreibtools; Admin-Erfolgspfade für die 23 Schreibtools (je ein repräsentativer Fall pro Tool, inklusive Auslesen eines nicht leeren Bereichs) über Testdomain und eine isolierte Wegwerf-App verteilt.
- API-Token-Formular: Name- und Ablauf-Feld zeigen nicht mehr einen roten Fehlerzustand, bevor eine Eingabe ungültig ist. Ein leerer Fehlertext wurde vom Vue-Boolean/String-Prop des Nuxt-UI-Formularfelds zu `true` umgewandelt und setzte `aria-invalid` sowie den Fehlerrahmen; ohne Meldung wird nun kein Fehlerwert übergeben. Der End-to-End-Test prüft, dass `aria-invalid` anfangs `false`, nur beim ungültigen Feld `true` und nach der Korrektur wieder `false` ist.

---

## [0.45.4] — 2026-10-23

### Geändert
- Node.js-Plattformupdate: Docker-Builder- und Runtime-Stufe sowie CI- und Docs-Workflows wechseln von Node 22.23.4 auf Node 24.22.1 LTS (`node:24.22.1-alpine`, gepinnter Multi-Arch-Digest, Alpine 3.24, Laufzeit-Versionsprüfungen angepasst). Die Installationsdokumentation nennt nun Node.js 24 LTS. Keine Anwendungsfunktionen und kein Abhängigkeits- oder SQLite-Upgrade; `better-sqlite3`, Prisma und Nuxt bleiben unverändert.

---

## [0.45.3] — 2026-10-22

### Geändert
- Nuxt-Sicherheitsupdate: `nuxt` 4.4.8 → 4.6.1, `@nuxt/ui` 4.9.0 → 4.11.3 und `@nuxtjs/i18n` 10.4.1 → 10.6.0, jeweils älter als das Mindestalter von einer Woche. Enthalten sind die Nuxt-Korrekturen für SSR-Kontextisolierung, Auth-Routenabgleich und Denial-of-Service-Probleme aus 4.5.1; eine Ausnutzung eines konkreten Problems wird nicht behauptet. Die Lockdatei wurde einmalig mit dem gepinnten pnpm neu erzeugt; Frozen-Installationen laufen erfolgreich.
- Typprüfung: Explizite Rückgabetypen an drei `$fetch`-Aufrufen (globale Suche, Gerätebibliothek-Suche/-Vorschau, Dashboard-Statistiken) beheben TypeScript-Fehler „excessive stack depth“ durch die neue typisierte Routentabelle, ohne das Laufzeitverhalten zu ändern.
- Weitere Abhängigkeiten: `yaml` 2.9.0 → 2.9.1 (YAML-Parsing der Gerätebibliothek) und `zod` 4.4.3 → 4.6.7 (Validierungsschemata für Anfragen), beide exakt gepinnt und älter als das Mindestalter. Validierungsregeln und akzeptierte Payloads bleiben unverändert.

---

## [0.45.2] — 2026-10-22

### Geändert
- Sicherheitsabhängigkeiten: Prisma (`prisma`, `@prisma/client`, `@prisma/adapter-better-sqlite3`) gemeinsam auf 7.9.0, `marked` auf 18.0.7 (jetzt exakt gepinnt) und `tailwindcss` auf 4.3.3 aktualisiert. `better-sqlite3` bleibt bei 12.11.1 mit dem enthaltenen SQLite 3.53.2; es wurde kein Override ergänzt, und dies ist keine SQLite-Versionsaktualisierung. Die Lockdatei wurde einmalig mit dem gepinnten pnpm und unverändertem Mindestalter neu erzeugt; Frozen-Installationen bleiben reproduzierbar.
- Container- und CI-Basis: Beide Docker-Stufen verwenden nun Node 22.23.4 auf Alpine mit gepinntem Digest, und die Laufzeit prüft die Node-Version. Build-Workflows ziehen frische Basisimages, CI und Dokumentation verwenden `setup-node` v7 mit der exakten Node-Version 22.23.4, und Dependabot prüft Docker-Images wöchentlich.

---

## [0.45.1] — 2026-10-21

### Behoben
- Bereichsbezogene Netzwerk-Eindeutigkeit: Ein Subnetz und seine Host-IPs dürfen nun in einem anderen Standort, einem anderen VLAN oder getaggt vs. ungetaggt erneut verwendet werden (z. B. `10.18.111.0/24` mit `10.18.111.1`). Zuvor wurde jede wiederholte IP abgelehnt. Ein Netzwerk ist jetzt nur noch über das kanonische IPv4-CIDR (Host-Bits gelöscht, `10.0.0.5/24` entspricht `10.0.0.0/24`) innerhalb desselben Standorts und VLANs eindeutig; ungetaggte Netzwerke teilen sich pro Standort einen Bereich. Eine Host-IP ist nur innerhalb ihres eigenen Netzwerks eindeutig. Unterschiedliche, sich überlappende CIDRs sind erlaubt. Duplikate werden mit HTTP 409 abgelehnt (Anlegen, Ändern, Verschieben von Zuweisungen, Aktivitäts-Rückgängig); bestehende Duplikate bleiben unverändert (keine Bereinigung, kein Backfill, kein Startabbruch), und Änderungen ohne Schlüsseländerung funktionieren weiter.
- Das Löschen eines VLANs liefert 409 mit Code `VLAN_NETWORK_SUBNET_CONFLICT` (VLAN und Netzwerke bleiben unverändert), wenn das Entfernen des Tags ein ungetaggtes Subnetz im selben Standort duplizieren würde. Unbekannte VLANs liefern nun 404.
- Backup-Wiederherstellung und Legacy-JSON-Migration lehnen ungültige oder kollidierende Netzwerk-/Zuweisungsdaten ab, bevor etwas gelöscht oder geschrieben wird.
- Die Synchronisierung der Management-IP verwendet nur das eine Netzwerk des Switch-Standorts, das die IP enthält; bei keinem oder mehreren Treffern wird sie übersprungen, und die Bereinigung der alten IP entfernt nur die eigene Markierungs-Zuweisung des Switches. Die Dashboard-Warnung für doppelte IPs zählt Wiederholungen nur noch innerhalb eines Netzwerks.
- Dies ist ein Fehlerbehebungs-Patch auf Basis von 0.45.0 (main) und nicht Teil der 0.46-MCP-Arbeit.

---

## [0.45.0] — 2026-10-22

### Hinzugefügt
- Switch-Verwaltungslinks (Issue #302): Switches erhalten ein optionales `management_protocol` (`https` als Standard, oder `http`) und eine optionale `management_url` als Überschreibung (absolute http(s)-URL, getrimmt, max. 2048 Zeichen, keine eingebetteten Zugangsdaten). Wird ein Feld beim Aktualisieren weggelassen, bleibt es erhalten; `null` bei `management_url` entfernt die Überschreibung. Die Validierung von `management_ip` bleibt unverändert. Anlegen, Aktualisieren, Duplizieren, CSV/JSON-Import und -Export sowie Backups übernehmen beide Felder; ältere Backups und Importe ohne diese Felder werden als HTTPS ohne Überschreibung wiederhergestellt, unsichere Werte (z. B. `javascript:`-URLs, Zugangsdaten, unbekannte Protokolle) werden abgelehnt, bevor etwas geschrieben wird. Die Felder sind nicht durchsuchbar und erscheinen nicht in öffentlichen Patchpanel-/Token-Ansichten. Erstellen-/Bearbeiten-Formulare, Detailseite, Switch-Karten und Liste zeigen einen Verwaltungslink (öffnet in neuem Tab mit `noopener noreferrer`); in der Info-Leiste steht ein kompakter grüner Extern-Link-Pfeil direkt neben der Management-IP, und der Link in der Übersicht befindet sich jetzt in der oberen Aktionsleiste der Karte. Die Leiste ist per Tastaturfokus und Touch erreichbar; Viewer sehen den Verwaltungslink ohne Admin-Aktionen. Der Server kontaktiert kein Verwaltungsziel.

---

## [0.44.0] — 2026-10-19

### Hinzugefügt
- Eigene Gerätetypen (Issue #301): Administratoren können benannte Gerätetypen für IP-Zuweisungen anlegen, umbenennen und deaktivieren. Die neun eingebauten Typen bleiben unveränderlich und immer verfügbar, können in den Einstellungen aber für neue Zuweisungen deaktiviert und wieder aktiviert werden. Ein unbenutzter eigener Typ kann endgültig gelöscht werden; wird er noch von einer Zuweisung verwendet, wird das Löschen mit einer Nutzungsanzahl abgelehnt, damit bestehende Zuweisungen ihre Kategorie nie verlieren. Ein deaktivierter eigener Typ oder deaktivierter eingebauter Typ bleibt für bestehende Zuweisungen lesbar und bearbeitbar, neue Zuweisungen werden blockiert. Namen werden getrimmt, sind 1–100 Zeichen lang und ohne Beachtung der Groß-/Kleinschreibung eindeutig; eingebaute Namen bleiben reserviert. Eigene Typen werden über eine stabile ID gespeichert, Umbenennungen ändern bestehende Zuweisungen daher nicht. Viewer können die Liste lesen. Backups und Inventar-Exporte enthalten eigene Typen und die deaktivierten eingebauten Typen; ältere Backups stellen beides als leere Liste wieder her.

### Geändert
- Seitenleiste (Issue #305): Der Standortwähler braucht vertikal weniger Platz, damit die Seitenleiste auf kleineren Bildschirmen kompakt bleibt. Aktionen und Verhalten bleiben unverändert.
- Switch-Gruppen (Issue #306): Ein Klick auf eine beliebige Stelle des Gruppen-Headers – auch auf den freien Bereich – klappt die Gruppe jetzt auf oder zu. Die vorhandene Aufklapp-Schaltfläche, die Tastaturbedienung und der Ziehgriff behalten ihr Verhalten; das Ziehen einer Gruppe schaltet sie nicht um.

### Behoben
- Subnetz bearbeiten: Die VLAN-Auswahl bietet jetzt **Kein VLAN** an und speichert das Entfernen der Zuordnung, ohne die übrigen Subnetzfelder zu ändern.

## [0.43.0] — 2026-10-19

### Hinzugefügt
- Startseite (Issue #298): Jeder Benutzer kann eine bevorzugte Site wählen, die die App zuerst öffnet. Die Einstellung ist optional und steht standardmäßig auf Automatisch (die zuletzt in diesem Browser für dieses Konto besuchte Site, danach die erste Site nach Namen). Admins können sie für jedes Konto setzen; Viewer können sie im eigenen Profil neben Anzeigename und Sprache setzen. Eine feste Einstellung hat immer Vorrang; eine andere gültige Site lässt sich direkt öffnen und aktualisiert nur den Browserverlauf dieses Kontos. Eine unbekannte oder fehlerhafte Site wird mit einem Validierungsfehler abgelehnt und nichts wird gespeichert; beim Löschen einer Site fallen die betroffenen Benutzer auf Automatisch zurück, ohne dass andere Einstellungen geändert werden. Backups enthalten die Einstellung: aktuelle Backups stellen sie wieder her, ältere Backups ohne das Feld werden als Automatisch eingespielt, und ein Backup mit Verweis auf eine fehlende Site wird insgesamt abgelehnt.

## [0.42.1] — 2026-10-19

### Behoben
- Löschen von IP-Zuweisungen (Issue #297): entfernt nur die Zuweisungsverweise an verbundenen Ports und erhält wechselseitige Switch-Port-Verbindungen, Anzeigenamen und übrige Porteinstellungen. Das gilt auch für Ports, denen ein partielles API-Update eine Zuweisung hinzugefügt hat, ohne die Gegenstellenverbindung zu ersetzen.
- Gespeicherte VLAN- und Switch-Änderungen (Issue #299): Beim Schließen des Editors erscheint keine Warnung mehr für bereits gespeicherte Änderungen. Fehlgeschlagene Speichervorgänge und neue ungespeicherte Änderungen lösen weiterhin die Verwerfen-Warnung aus.

## [0.42.0] — 2026-10-07

### Hinzugefügt
- Switch-Port-Verbindungen: Beim Zurücksetzen eines lokalen Access-Ports (ohne LAG), der mit seinem wechselseitigen Access-Gegenport verbunden ist, kannst du optional auch den Gegenport zurücksetzen. Die Option ist standardmäßig nicht angehakt und zeigt Ziel-Switch und Port; angehakt wird der Gegenport vollständig zurückgesetzt, behält aber PoE, Helfer-Einstellungen, Port-Identität und die VLAN-Liste des Switches. Trunk- und LAG-Gegenstellen werden nicht angeboten, standardmäßig behält der Gegenport seine Konfiguration, und LAG- und Massen-Resets bleiben unverändert.
- Switch-Port-Verbindungen: Beim Speichern einer Access-Verbindung zwischen zwei bekannten Switch-Ports mit unterschiedlichem Status (einer up, einer down) bietet ein Bestätigungsdialog an, beide anzugleichen. Die Option ist standardmäßig nicht ausgewählt; ein normales Speichern übernimmt daher genau die Status-, Verbindungs- und VLAN-Änderungen deines Entwurfs, und Abbrechen schreibt nichts und behält den Entwurf. Sind beide Enden down, bietet der Dialog weiterhin optional an, beide auf up zu setzen; sind beide up, erscheint kein Dialog. Eine neue, noch nicht konfigurierte Gegenstelle kann ihren bekannten Status übernehmen, ohne in einen Modus oder ein VLAN gezwungen zu werden; die bestehende optionale Access-/VLAN-Synchronisierung bleibt unverändert. Trunk-, LAG-, unbekannte und deaktivierte Ports werden nie automatisch geändert, und diese reinen Statusänderungen setzen nichts zurück und erhalten übrige Einstellungen.
- Öffentliche Switch-Ansicht (QR-Scan): Auf Smartphones wird die schreibgeschützte Portübersicht jetzt horizontal über der unveränderten Portliste angezeigt. Die bestehenden öffentlichen URLs, Daten und Token sind unverändert, und Desktop-Layout und Portliste sind unverändert.

### Geändert
- Die Fußzeilen von LAG-Mitgliedsports sind auf Smartphones besser lesbar, mit einer abgeblendeten, deaktivierten Schaltfläche **Zurücksetzen** und durchgestrichener Beschriftung. Ein roter Hinweis unter **LAG-Gruppe** erklärt die Verwaltung der Portzuweisungen im LAG-Editor; **LAG bearbeiten** bleibt verfügbar.

### Behoben
- Viewer-Rolle (Datenverwaltung): Der Eintrag **Datenverwaltung** wird Viewern nicht mehr in der Seitenleiste angezeigt, und ein direkter Aufruf von `/data-management` zeigt ihnen keinen Seiteninhalt. Verliert ein Admin die Rolle, während die Seite geöffnet ist, wird der Inhalt ausgeblendet. Profil und Einstellungen bleiben verfügbar. Die serverseitigen Berechtigungen für normale Exporte, den Import-Vorlagen-Download und den Entitätsexport sind unverändert.
- Viewer-Rolle (QR-Codes): Viewer können den vorhandenen öffentlichen QR-Code eines Switches oder Patchpanels jetzt ansehen, den Link kopieren, als SVG oder PNG herunterladen oder mit einer externen Handy-Kamera scannen. Existiert kein gültiger Link (fehlend oder widerrufen), erscheint ein neutraler Hinweis. Viewer können Links weiterhin nicht erstellen, neu erzeugen oder widerrufen; Admin-Bedienelemente sind unverändert. Die öffentlichen URLs (`/p/<token>`, `/p/pp/<token>`) sind unverändert, und der Schalter des Patchpanel-Moduls gilt weiterhin.
- Switch-Port-Verbindungen (Issue #289): Das Speichern einer wechselseitigen Switch-Port-**Access**-Verbindung legt die Gegenstelle jetzt unabhängig von der optionalen VLAN-Kopie an, und die Überschreiben-Warnung vergleicht jetzt mit dem richtigen Gegenport, sodass die fälschliche „Überschreiben“-Warnung bei einer bereits korrekten Gegenstelle nicht mehr erscheint. Wählst du einen anderen, belegten Gegenport, erscheint weiterhin die Überschreiben-Warnung. Keine Änderungen an Schema, Abhängigkeiten, Token oder Authentifizierung.
- LAG-Mitgliedsports können nicht einzeln zurückgesetzt werden. Verwalte Mitgliedschaft und Gegenstellen-Zuordnung stattdessen im LAG-Editor; abgelehnte Resets lassen beide Switches unverändert. Das Löschen von LAGs und Massen-Resets bleiben unverändert.

## [0.41.0] — 2026-10-07

### Hinzugefügt
- Benutzer: Admins können Konten auf der Seite **Benutzer** verwalten: ein lokales Konto anlegen (die Rolle ist standardmäßig Viewer), Anzeigename, Rolle und Sprache eines lokalen Kontos bearbeiten (der Benutzername ist nicht änderbar) und jedes andere Konto nach Bestätigung löschen. Das eigene Konto kann nicht gelöscht werden, und der letzte lokale Notfall-Admin kann weder entfernt noch herabgestuft werden.
- SSO-Konten werden vom Identity-Provider verwaltet und können auf dieser Seite nicht bearbeitet werden; ihre Rollen folgen der Provider-Zuordnung. Löschen bleibt mit einer Warnung möglich: Es widerruft den Zugriff beim Identity-Provider nicht, und das Konto kann bei der nächsten erlaubten SSO-Anmeldung neu angelegt werden. Beim Löschen eines Kontos bleibt sein Aktivitätsverlauf erhalten, die Autorenzuordnung wird entfernt.
- Eine Spalte mit dem Erstellungsdatum hilft, Konten mit gleichem Anzeigenamen zu unterscheiden, ohne die Provider-Identität offenzulegen. Viewer haben keinen Zugriff auf die Admin-Benutzerliste oder die Verwaltungs-API; ihre eigenen Profileinstellungen bleiben unverändert.

### Behoben
- Benutzer: Das Anlegen eines Kontos mit einer ungültigen Anfrage liefert jetzt eine allgemeine Validierungsfehlermeldung (HTTP 400) statt eines Serverfehlers.
- Benutzer: Die Optionen für Rolle und Sprache in den Dialogen zum Anlegen und Bearbeiten öffnen sich jetzt über dem Dialog und lassen sich auswählen.
- Login: das zusätzliche Netzwerk-Symbol über dem Titel wurde entfernt; das ezSWM-Logo bleibt erhalten.
- Rollen: Wird ein Speichern wegen einer geänderten Rolle abgelehnt (403), startet die App nach dieser Ablehnung eine neue Rollenprüfung, statt eine ältere, noch laufende Rollenanfrage wiederzuverwenden. Mehrere gleichzeitige Ablehnungen teilen sich diese eine Prüfung und zeigen nur einen Hinweis. Die ältere Anfrage läuft weiter, ihre Antwort wird aber ignoriert, und An- oder Abmelden während einer Prüfung wird berücksichtigt. Eine abgelehnte Änderung wird nie wiederholt. Netzwerkfehler oder vorübergehende Serverfehler lassen die zuletzt bekannte Rolle bestehen; eine abgelaufene oder ungültige Sitzung beendet die Sitzung wie bisher.
- Topologie: Knotenpositionen werden jetzt über die Switch-ID statt über den sichtbaren Switch-Namen gespeichert und wiederhergestellt. Zwei Switches, deren Namen im Graphen gleich aussehen, weil die Beschriftung gekürzt wird (zum Beispiel derselbe lange Anfang), überschreiben ihre Positionen beim Ziehen nicht mehr gegenseitig; jedes Ziehen speichert die Positionen aller Knoten, und die Positionen bleiben bei aufeinanderfolgenden Verschiebungen und beim Neuladen stabil. Darstellung, Ziehen, Berechtigungen, „Layout zurücksetzen“ und Export sind unverändert.
- Layout-Vorlagen: Beim Speichern einer Vorlage im Editor bleiben die vorhandenen Block-IDs erhalten, wenn du Blöcke bearbeitest, umsortierst oder verschiebst; ein neu hinzugefügter Block erhält eine neue ID. Block-IDs älterer Vorlagen (beliebiger nicht leerer Text) werden akzeptiert. Hat sich die Vorlage seit dem Laden der Seite geändert (eine Block-ID existiert nicht mehr oder gehört zu einer anderen Vorlage), wird das Speichern mit dem Hinweis zum Neuladen abgelehnt; doppelte Block-IDs in einer Anfrage werden abgelehnt. Clients, die keine oder leere Block-IDs senden, erhalten wie bisher ausschließlich neue IDs. Enthält eine Vorlage bereits doppelte gespeicherte Block-IDs, wird ein Speichern mit Block-IDs mit einem Fehler abgelehnt (es wird nichts automatisch repariert); das Speichern nur von Name oder Beschreibung (ohne Layout) ist nicht betroffen. Beim Erstellen, Importieren und Duplizieren von Vorlagen werden weiterhin neue IDs vergeben.
- Port-Editor: Beim Speichern eines Ports werden jetzt nur die geänderten Felder gesendet. Ein reines Metadaten-Speichern (zum Beispiel nur die Beschreibung) macht aus unberührten nicht gesetzten, leeren oder ausgeschalteten Werten (Port-Modus, Gerät, verbundener Port, MAC-Adresse, Helfer-Sichtbarkeit) keine Standardwerte mehr, und ein Speichern ohne Änderung sendet keine Anfrage. Eine bewusste VLAN- oder Port-Modus-Änderung speichert den Modus und die Access-, Native- und Tagged-VLANs gemeinsam (ein nicht gesetzter Modus wird zum im Panel angezeigten Modus); eine Verbindungsänderung speichert die Verbindungsfelder gemeinsam, und eine VLAN-Änderung an einem mit einem Switch verbundenen Port behält die Verbindung und synchronisiert den verbundenen Switch. Bei LAG-Mitgliedern werden nur die tatsächlich geänderten gemeinsamen Felder (Status, Geschwindigkeit, VLANs, Verbindung, Helfer-Einstellungen) an die anderen Mitglieder weitergegeben, nie Beschreibungen, MAC-Adressen oder unveränderte Verbindungsdetails. „Speichern“ ist deaktiviert, bis das Panel seine Optionen geladen hat, und währenddessen eingegebener Text bleibt erhalten. Nicht geändert: Das Zurücksetzen der Helfer-Rolle auf Automatisch ignoriert der Server weiterhin. Abbrechen funktioniert jetzt auch zuverlässig, während das Panel noch lädt: Öffnest du nach einem früheren Speichern einen Port erneut und klickst ohne Änderung auf Abbrechen, schließt er ohne Abfrage zu ungespeicherten Änderungen, während eine tatsächlich getippte Änderung weiterhin vor dem Verwerfen nachfragt (Abbrechen behält den Entwurf, Verlassen verwirft ihn).
- Öffentliche Portliste: Ports werden jetzt in fester Standardreihenfolge aufgelistet (RJ45, SFP, SFP+, QSFP, Management, Konsole, danach nach Unit und Index). Uplink-, Tagged-VLAN- und Deaktiviert-Badges verschieben Ports in der Liste nicht mehr, die bestehenden Filter (einschließlich der Sichtbarkeit nur für Technik) bleiben unverändert, und bei einem LAG-Filter werden Ports weiterhin zuerst nach LAG-Name gruppiert und danach nach Typ, Unit und Index sortiert. Das physische Port-Raster und die Admin-Ansichten sind unverändert.
- Viewer-Rolle (Switch-Seiten): Switch-Liste, Switch-Details, Ports, LAG-Gruppen, Switch-Anlage, öffentlicher Zugriff und QR-Druck entsprechen jetzt den bestehenden Lesezugriffs-Berechtigungen. Viewer sehen keine Bedienelemente mehr für Anlegen, Bearbeiten, Löschen, Duplizieren, Mehrfachbearbeitung, LAG, Switch-Gruppen, Favoriten, gespeicherte Sortierung und öffentliche Tokens, die der Server mit 403 ablehnt. Ports und LAG-Gruppen öffnen sich als reine Detailansicht (Maus und Tastatur), und ein direkter Link auf die Anlegeseite führt zurück zur Switch-Liste. Durchsuchen, Suche, Details, normale Exporte, Drucken, lokale Anzeigeeinstellungen, eigenes Profil/Sprache, lokale Passwortänderung (aktuelles Passwort erforderlich; nicht für OIDC-Konten) und Abmelden bleiben verfügbar; Admins behalten vollen Zugriff. Der Server lehnt Infrastruktur-Schreibzugriffe von Viewern weiterhin ab.
- Viewer-Rolle (Standorte und VLANs): Standortliste, Standort-Anlage und Standort-Dashboard sowie VLAN-Liste, VLAN-Anlage und VLAN-Detailseite zeigen die Bedienelemente zum Anlegen, Bearbeiten und Löschen nicht mehr, die der Server mit 403 ablehnt. Direkte Links auf die Anlegeseiten für Standorte oder VLANs führen mit Lesezugriff-Hinweis zur nächstliegenden Liste, bevor ein Formular erscheint. VLAN-Details und das VLAN-Panel bleiben mit zugehörigen Netzwerken und Navigationslinks lesbar, lokales Sortieren und Filtern ist unverändert. Im Standort-Dashboard werden nur der Hinweis zum Anlegen eines Netzwerks und die Aktion zum Anlegen eines Switches im Leerzustand ausgeblendet; Lese-Links bleiben. Verliert ein Admin beim Bearbeiten die Rolle, wird ein geöffneter Standort-Editor geschlossen und ein Standort- oder VLAN-Entwurf verworfen, ein geöffnetes VLAN-Panel bleibt schreibgeschützt (Bearbeiten- und Löschzustand entfallen), und die erste abgelehnte Anfrage (403) aktualisiert die Rolle einmal, zeigt einen einzelnen Hinweis und wird nicht wiederholt.
- Viewer-Rolle (Netzwerke und IP-Adressen): Netzwerkliste, Netzwerk-Anlage und Netzwerk-Detailseite sowie die IP-Adressübersicht zeigen die Bedienelemente zum Anlegen, Bearbeiten, Löschen, Hinzufügen und Verschieben zwischen Netzwerken nicht mehr, die der Server mit 403 ablehnt. Direkte Links auf die Netzwerk-Anlegeseite führen mit Lesezugriff-Hinweis zur Netzwerkliste, bevor ein Formular erscheint. Netzwerkdetails (Subnetz-Informationen und Auslastung) bleiben lesbar, IP-Zuweisungen und IP-Bereiche öffnen sich als schreibgeschützte Detailansicht mit Schließen-Schaltfläche, und die IP-Adresstabelle öffnet beschriftete Lese-Details; lokales Filtern und Sortieren ist unverändert. Verliert ein Admin die Rolle, während ein Zuweisungs-, Bereichs- oder Netzwerk-Editor geöffnet ist, werden Bearbeitungsentwürfe und Löschzustand verworfen, die geöffnete Detailansicht bleibt schreibgeschützt, und die erste abgelehnte Anfrage (403) aktualisiert die Rolle einmal, zeigt einen einzelnen Hinweis und wird nicht wiederholt. Ein Neuladen des Netzwerks, das nach dem Rollenverlust endet, hinterlässt keinen dauerhaften Ladeindikator mehr.
- Viewer-Rolle (Patchpanels und Layout-Vorlagen): Patchpanel-Liste und -Details sowie Layout-Vorlagen-Liste, -Details, -Anlage und -Bearbeitung zeigen die Bedienelemente zum Anlegen, Bearbeiten, Löschen, Duplizieren und für die Verwaltung öffentlicher Links nicht mehr, die der Server mit 403 ablehnt. Patchpanel-Anschlüsse öffnen sich per Maus, Tastatur oder Touch als beschriftete schreibgeschützte Detailansicht mit Schließen-Schaltfläche. Direkte Links auf die Vorlagen-Anlage (auch Import und Klonen) und die Vorlagen-Bearbeitung führen mit Lesezugriff-Hinweis zur Vorlagenliste bzw. Detailseite, bevor ein Formular, die Bibliothek oder der Editor erscheint. Admins behalten den Seiten-Umschalter (erneutes Klicken auf das aktive L oder R hebt die Auswahl auf) und die Verwaltung öffentlicher Links; ein gültiger öffentlicher Patchpanel-Link ist weiterhin ohne Anmeldung lesbar. Das normale Drucken von Patchpanels ist unverändert. Verliert ein Admin die Rolle, während ein Anschluss- oder Vorlagen-Editor geöffnet ist, aktualisiert das erste abgelehnte Speichern (403) die Rolle einmal, zeigt einen einzelnen Hinweis, wird nicht wiederholt, und der Editor fällt ohne Speichern-Abfrage auf die Leseansicht zurück.
- Viewer-Rolle (Topologie): Viewer können die Topologie lesen, die Ansicht verschieben, zoomen und einpassen und einen Switch auswählen, um eine schreibgeschützte Detailansicht mit seinen Verbindungen zu sehen; Knoten lassen sich nicht ziehen, die Schaltfläche „Layout zurücksetzen“ wird nicht angezeigt, und es wird kein Layout gespeichert. Admins behalten das automatische Speichern von Knotenpositionen nach dem Ziehen (kurz nach dem Ziehen gespeichert) und „Layout zurücksetzen“, das das gespeicherte Layout ohne Bestätigung löscht. Wird ein Admin auf dem Server herabgestuft, während eine Seite noch geöffnet ist, wird ein danach gesendetes Speichern nach einem Ziehen einmal abgelehnt (403) ohne Wiederholung, es erscheint ein Hinweis und das gespeicherte Layout bleibt unverändert; sobald die Seite die neue Rolle kennt, wird sie schreibgeschützt und anstehende Speichervorgänge werden abgebrochen, während eine bereits gesendete Anfrage danach nicht mehr abgebrochen werden kann. Der gezogene Knoten kann bis zum Neuladen der Seite an der nicht gespeicherten Position stehen bleiben. Klicks auf Knoten nutzen jetzt den Bewegungsfilter der Graph-Bibliothek, der einen normalen Klick vom Loslassen nach dem Ziehen unterscheidet.
- Topologie: „Layout zurücksetzen“ blockiert jetzt neue Positionsspeicherungen, solange das Zurücksetzen läuft: anstehende Speichervorgänge werden abgebrochen und ein laufendes Speichern wird vor dem Löschen des Layouts abgewartet, sodass ein Speichern das Layout nach dem Zurücksetzen nicht mehr neu anlegen kann.
- Docker: Der Build-Kontext schließt jetzt den lokalen Ordner `.slim/` mit Planungsdaten aus. Die Regel `.slim/` steht in `.dockerignore` vor den `!.env.example`-Ausnahmen, sodass die Ausnahmen wie vom bestehenden Test verlangt zuletzt stehen.
- Rollenwechsel: Wird ein Admin zum Viewer herabgestuft, während ein Port-Editor geöffnet ist, lehnt der Server das nächste Speichern einmal ab (403) ohne erneuten Versuch, der Editor wird schreibgeschützt mit genau einem Hinweis, und es wird nichts gespeichert. Eine verzögerte Sitzungsaktualisierung kann einen Benutzer nach dem Abmelden nicht mehr zurückbringen.
- Einstellungen und Datenverwaltung: Nur Admins zugängliche Schreibvorgänge und Geheimnis-Abfragen (allgemeine Einstellungen, OIDC-Konfiguration und -Prüfung, Backup-Download und Wiederherstellung, Import) behandeln eine verlorene Admin-Rolle jetzt einmalig: Die erste abgelehnte Anfrage (403) aktualisiert die Rolle, zeigt einen einzelnen Hinweis und wird nicht wiederholt; die Admin-Bereiche verschwinden und die Seite fällt auf Konto bzw. Export zurück. Späte Datei- oder OIDC-Antworten und eine gehaltene Backup-/Import-Dateilesung werden nach dem Rollenverlust ignoriert, und noch nicht gestartete Wiederherstellungs- oder Importanfragen werden blockiert, sobald die Oberfläche den Rollenverlust bestätigt hat, und eigene ungespeicherte Konto- und Passwortänderungen bleiben durch die Verlassen-Bestätigung geschützt. Backup und Wiederherstellung bleiben Admin-Funktionen, und Exporte (die öffentliche Tokens enthalten können) sind unverändert.
- Einstellungen: Das Speichern des eigenen Profils (Anzeigename, Sprache) aktualisiert den angemeldeten Benutzer jetzt über die normale Sitzungsaktualisierung, sodass Name in der Kopfzeile und Sprache nach erfolgreicher Sitzungsaktualisierung ohne Konsolenwarnungen aktualisiert werden.
- QR-Druck: Viewer können einen vorhandenen, gültigen QR-Code für den öffentlichen Zugriff drucken; ist der Link nicht vorhanden oder widerrufen, wird der QR-Code mit Hinweis weggelassen und kein Link erstellt oder reaktiviert. Öffentliche Seiten sind nicht betroffen.
- Die gespeicherte Spracheinstellung (EN/DE) wird beim vollständigen Laden der Seite jetzt fehlerfrei angewendet.
- Das Öffnen eines Switches, Standorts oder Netzwerks über den UUID-Link leitet jetzt auch beim serverseitigen Rendern auf die Slug-URL weiter (das Sitzungs-Cookie wird weitergegeben); das behebt eine Hydration-Abweichung in der Breadcrumb beim Switch-UUID-Link.

### Geändert
- Standort-Dashboard: Auf Smartphones und kompakten Breiten (bis zum kleinen Breakpoint) werden die vier KPI-Karten oben jetzt in zwei Spalten (2×2) statt in einer Spalte angezeigt. Tablet- und Desktop-Layout sowie die Panels in voller Breite bleiben unverändert.
- Dokumentation: Die Benutzerhandbücher (EN/DE) beschreiben die Lesezugriff-Oberfläche der Switch-Seiten und ihre aktuellen Grenzen; veraltete Formulierungen („künftige Viewer-Rolle / alle Benutzer sind Admin") in Architektur und Specs wurden korrigiert. Server-Berechtigungen und Exporte (die öffentliche Tokens enthalten können) sind unverändert.

## [0.40.1] — 2026-10-05

### Geändert
- Dokumentation: Projektanweisungen, Architektur und Spezifikationen beschreiben jetzt die aktuelle SQLite/Prisma-Persistenz; JSON-Dateien bleiben nur Austausch-/Kompatibilitätsformate (Backups, Import/Export, Legacy-Migration); Array-/Objektfelder werden als JSON in SQLite-Spalten serialisiert.
- Dokumentation: Die englische und deutsche FAQ nennen jetzt die tatsächliche Einschränkung bei der Passwort-Wiederherstellung und beschreiben eine sichere Sicherung bei gestopptem Container.
- Dokumentation: Das README-Logo ist auf GitHub horizontal und annähernd vertikal zentriert.
- Dokumentation: Die Release-Historie für 0.34.0 bis 0.40.0 wurde im englischen und deutschen Changelog nachgetragen.
- Patch Panels: Die Buchsen-Seite (L/R) im Bearbeiten-Formular wird jetzt über sichtbare Buttons L (grün) und R (blau) statt über ein Dropdown gewählt; es kann nur eine Seite gewählt werden, und erneutes Klicken auf den gewählten Button hebt nur die Seite auf (Hinweis: „Erneut klicken, um die Auswahl aufzuheben.“).
- Projektprozess: Bei jedem Push ins Git muss ein aussagekräftiger Eintrag unter `[Unreleased]` in `CHANGELOG/en.md` und `CHANGELOG/de.md` ergänzt werden; bei einem Versionssprung wandern die zutreffenden Einträge unter die neue Versionsüberschrift.

---

## [0.40.0] — 2026-10-05

### Hinzugefügt
- OIDC-/SSO-Login: Standard-OpenID-Connect-Authorization-Code-Flow mit PKCE (S256), mit State, Nonce sowie Prüfung von ID-Token-Signatur, Issuer und Subject. Anbieter, die nur symmetrische Signaturalgorithmen (z. B. HS256) anbieten, werden nicht unterstützt. Konten werden nicht per Benutzername oder E-Mail verknüpft; der lokale Notfall-Admin bleibt verfügbar.
- SSO-Rollen und -Gruppen werden bei jedem SSO-Login neu ausgewertet; die Viewer-Rolle ist für Infrastrukturdaten schreibgeschützt. Admins konfigurieren OIDC unter Einstellungen, inklusive Verbindungsprüfung und optionalem Anbieternamen auf der Login-Seite.
- Reine Admin-Seite „Benutzer“ (nur lesend) mit Benutzername, Anzeigename, Rolle und lokalem/OIDC-Konto.
- Port-Geschwindigkeit `40G` (QSFP) mit NetBox-Zuordnung `40gbase-x-qsfpp`; neue Standardwerte enthalten 40G.

### Geändert
- Einstellungen: Basis- und optionale Funktionseinstellungen (Patch Panels, Switch-Gruppen) werden mit einer Speichern-Aktion gesichert. Die Konto-Seite zeigt SSO-Benutzern einen Hinweis auf OIDC-Verwaltung. Die Login-Seite zeigt zuerst das lokale Formular, darunter SSO. Einheitliche UI-Anpassungen und Logo-Abstand in der Seitenleiste.
- Backups: Das vollständige JSON-Backup enthält jetzt Patch-Panel-Daten (Panels, Sockets, öffentliche Tokens) und speichert ein OIDC-Client-Secret nur verschlüsselt und enthält den OIDC-Verschlüsselungsschlüssel nicht. Backups enthalten weiterhin Passwort-Hashes und öffentliche Zugriffstokens und sind daher vertraulich zu behandeln.
- Neue optionale Umgebungsvariablen `PUBLIC_BASE_URL` (Callback-Origin) und `OIDC_ENCRYPTION_KEY` (nur zum Speichern eines vertraulichen Client-Secrets nötig; öffentliche Clients funktionieren ohne).

---

## [0.39.0] — 2026-09-30

### Hinzugefügt
- Switch-Gruppen: Switches lassen sich in standortbezogenen Gruppen organisieren, mit gruppierter Ansicht auf der Switch-Seite, Zuweisungsmenü und Gruppenverwaltung. Die Funktion ist standardmäßig aktiv und in den Einstellungen abschaltbar; gespeicherte Gruppen und Zuweisungen bleiben erhalten und werden beim erneuten Aktivieren wiederhergestellt. Die API-Referenz dokumentiert die neuen Gruppen-Endpunkte.

---

## [0.38.0] — 2026-09-23

### Hinzugefügt
- Netzwerke können über eine neue Option pro Netzwerk (Standard: enthalten) aus den Dashboard- und Subnetz-Auslastungswerten ausgeschlossen werden. Enthält eine Datenbankmigration.

---

## [0.37.2] — 2026-09-13

### Behoben
- Switch-Detail: Nach dem Umbenennen eines Switches folgt die Seiten-URL jetzt dem neuen Slug, sodass weitere Änderungen nicht mehr die alte Adresse ansprechen und fehlschlagen.

---

## [0.37.1] — 2026-09-08

### Geändert
- Dokumentation: API-Referenz aktualisiert.

---

## [0.37.0] — 2026-09-08

### Hinzugefügt
- Patch Panels: Jedes Panel kann einen widerrufbaren, schreibgeschützten öffentlichen Link haben, den angemeldete Benutzer erzeugen, kopieren und widerrufen können, inklusive öffentlicher Panel-Seite und Druckansicht.

---

## [0.36.0] — 2026-09-05

### Hinzugefügt
- Optionale eigenständige Patch Panels (standardmäßig deaktiviert, in den Einstellungen aktivierbar): 12-/24-/48-Port-Panels mit optionalen Informationen zur linken/rechten Gegenseite, Dosennummer, Standort und Teststatus. Panels werden pro Standort oder standortübergreifend gelistet und erscheinen in der Suche; Daten bleiben beim Deaktivieren erhalten. Enthält eine Datenbankmigration.

---

## [0.35.4] — 2026-09-04

### Behoben
- Switch-Druckansicht: dichteres Port-Raster, sodass mehr Ports auf eine gedruckte Seite passen.

---

## [0.35.3] — 2026-09-03

### Behoben
- Switch-Druckansicht: kompakteres Druck-Layout.

---

## [0.35.2] — 2026-09-03

### Behoben
- Layout der QR-Sticker-Druckansicht vereinheitlicht.

---

## [0.35.1] — 2026-09-02

### Behoben
- Massenbearbeitung von Ports: Das Status-Steuerelement nutzt jetzt denselben Up/Down/Disabled-Button-Stil wie die Einzelbearbeitung, mit separatem Zustand „Keine Änderung“, der den Status unverändert lässt.
- Dokumentation: RTK-Befehlshinweise für Mitwirkende ergänzt.

---

## [0.35.0] — 2026-09-02

### Hinzugefügt
- Port-Bearbeitung: Der Status wird jetzt über eine exklusive Up/Down/Disabled-Buttongruppe statt über ein Dropdown gewählt.

---

## [0.34.3] — 2026-09-01

### Behoben
- Switch bearbeiten: Das Leeren optionaler Textfelder (Modell, Hersteller, Seriennummer, Standort, Rack-Position, Management-IP, Firmware, Notizen) wird jetzt gespeichert, statt den alten Wert beizubehalten.

---

## [0.34.2] — 2026-08-31

### Behoben
- Switch bearbeiten: Beim Ändern des Layout-Templates oder der Stack-Größe erscheint jetzt ein Bestätigungsdialog mit den Ports, die entfernt würden, sodass Ports nicht mehr unerwartet gelöscht werden.

---

## [0.34.0] — 2026-08-31

### Hinzugefügt
- Docker-Start erstellt jetzt bei einer Versionsänderung ein SQLite-Backup vor dem Upgrade (Datenbank plus WAL/SHM-Dateien) im Ordner `backups/` des Datenverzeichnisses, behält die neuesten fünf und bricht vor den Migrationen ab, wenn das Backup fehlschlägt.
- Änderungen an Switches, Ports und LAGs sind jetzt gegen gleichzeitige Bearbeitung geschützt (Konflikte liefern eine klare 409-Antwort), Löschen und Neuaufbau von Switches bereinigen Port-Verbindungen und Remote-LAG-Referenzen konsistent, und Massen-Port-Updates lehnen fehlende oder fremde Ziele atomar ab.

---

## [0.33.0] — 2026-08-02

### Hinzugefügt
- LAG duplizieren: Beim Duplizieren eines LAG kann jetzt ein Remote-Switch ausgewählt werden, sodass ein Ersatzswitch gewählt werden kann, anstatt die ursprüngliche Remote-Verbindung zu kopieren. Der Remote-Abschnitt, das Port-Mapping und die Konfliktwarnungen sind im Duplizieren-Modus sichtbar.
- LAG erstellen/duplizieren: Der Port-Status (up/down/disabled) kann jetzt für alle Member-Ports gleichzeitig gesetzt werden — lokal und remote, wenn ein Remote-Switch ausgewählt ist.
- Helferansicht (mobil): Verbundene Ports werden jetzt mit einer smaragdgrünen linken Border und grüner Verbindungstext hervorgehoben, sodass verknüpfte Ports auf einen Blick erkennbar sind.
- Layout-Template-Erstellung: Port-Blöcke können jetzt während der Erstellung mit Auf/Ab-Buttons umsortiert werden, passend zum Verhalten, das bereits im Edit-View verfügbar ist.

### Behoben
- Helferansicht (mobil): Die Port-Sortierung mischt Typen nicht mehr zufällig. Ports werden jetzt nach Typ gruppiert (RJ45 → SFP → SFP+ → QSFP → Management → Console) innerhalb jeder Usage-Kategorie, sodass die Liste der physischen Panel-Reihenfolge folgt.

---

## [0.31.4] — 2026-07-14

### Geändert
- Dependency-Maintenance-Release: Nuxt i18n, marked und Development-Tooling wurden nach erfolgreicher CI aktualisiert. Das nanoid-Major-Update bleibt separat zur expliziten Prüfung.
- Diese Version aktualisiert die Docker-Release-Tags `latest`, `0.31.4` und `0.31`.

---

## [0.31.0] — 2026-06-26

### Hinzugefügt
- Layout-Template-Editor: Port-Blöcke können jetzt per Drag-and-Drop (Griffpunkt links) oder über die Pfeil-Buttons im Block-Header umsortiert werden. Die neue Reihenfolge wird mit dem Template gespeichert und überall dort übernommen, wo das Template verwendet wird.

---

## [0.30.2] — 2026-06-26

### Behoben
- Device-Library-Import: Ports mit `poe_mode: pd` (Powered Device / PoE-Eingang) werden nicht mehr fälschlicherweise als PoE-PSE-Ports markiert. Betraf das MikroTik CRS326-24G-2S+RM, bei dem `ether1` der eigene Stromanschluss des Switches ist und alle 24 Ports als „PoE Passive 24V" angezeigt wurden.

---

## [0.30.1] — 2026-06-19

### Behoben
- LAG-Gruppen: Das Ziel-Port-Dropdown gruppiert die Ports jetzt nach Typ (Kupfer, dann Glasfaser/Uplink, dann Console/Management), statt den ersten Port jedes Blocks zu vermischen — die Liste folgt so der physischen Panel-Reihenfolge.
- Layout-Templates: Das PoE-Dropdown öffnet sich jetzt auch dann korrekt, wenn ein Block keinen PoE-Typ hat (ein Leerstring war mit Nuxt UI v4 USelect nicht kompatibel); als Standard wird nun „Keine" angezeigt und ausgewählt.

---

## [0.30.0] — 2026-06-16

### Geändert
- Das App-Layout nutzt jetzt die Standard-Nuxt-UI-Dashboard-Komponenten. Es sieht gleich aus, aber der eingeklappte Zustand der Seitenleiste bleibt über Reloads erhalten, das mobile Menü öffnet als Slide-over und die Header-Suche ist linksbündig.

---

## [0.29.2] — 2026-06-18

### Behoben
- LAG-Gruppen: Im Ziel-Port-Dropdown kann derselbe Remote-Port nicht mehr für zwei lokale Ports gewählt werden, und die Ports sind jetzt in natürlicher Reihenfolge (nach Unit/Index) sortiert.
- LAG-Gruppen: Speichern mit leerem Namen zeigt jetzt den Pflichtfeld-Fehler an, statt still nichts zu tun.

---

## [0.29.1] — 2026-06-16

### Behoben
- Das Markieren eines Switches als Favorit aus der Switch-Liste schlägt nicht mehr still fehl. Die Anfrage nutzte den per-Site-Slug ohne Site-Kontext und lieferte 404; jetzt wird die eindeutige Switch-ID verwendet.

---

## [0.29.0] — 2026-06-15

### Hinzugefügt
- Sprachumschalter in der Kopfleiste (oben rechts), um jederzeit zwischen Englisch und Deutsch zu wechseln. Die Auswahl wird im Profil gespeichert und bleibt über Reloads und Geräte hinweg erhalten.

### Geändert
- Der Schutz vor nicht gespeicherten Änderungen gilt jetzt einheitlich für jedes Bearbeitungs-Seitenpanel — Switch- und Port-Bearbeitung, Massen-Port-Bearbeitung, LAG-Gruppen, IP-Belegungen und -Bereiche, Netzwerke, VLANs und Standorte. Beim Schließen mit ungespeicherten Änderungen (Klick daneben, Escape oder Abbrechen) wird zuerst nachgefragt.

---

## [0.28.0] — 2026-06-15

### Hinzugefügt
- Bestätigungen (Port zurücksetzen, LAG-Verbindung überschreiben, Seite mit ungespeicherten Änderungen verlassen) nutzen jetzt In-App-Dialoge statt nativer Browser-Popups.

### Behoben
- Das Zurücksetzen eines Ports löscht jetzt Konfiguration und Verbindung vollständig und trennt die Verbindung auf beiden Seiten, statt einen veralteten Rück-Link auf dem Gegenstellen-Switch zu hinterlassen.

---

## [0.27.2] — 2026-06-13

### Behoben
- Port- und LAG-Aktionen auf einem über eine Slug-URL aufgerufenen Switch treffen nicht mehr den falschen Switch oder liefern 404. Per-Site-Slugs (pro Standort eindeutig, nicht global) werden jetzt über den Site-Kontext eindeutig aufgelöst.

---

## [0.27.1] — 2026-06-13

### Behoben
- Das Bearbeiten von Ports und LAG-Gruppen auf einem über die Slug-URL geöffneten Switch funktioniert jetzt. Die Endpunkte lösen den Slug vor dem Anwenden der Änderungen in die Switch-ID auf.

---

## [0.27.0] — 2026-06-13

### Hinzugefügt
- Switch-Listen-Filter (Standort, Rolle, Tags) sind jetzt auf den aktuellen Standort beschränkt, jeder Filter hat einen eigenen Reset-Button, und die Filter-Steuerelemente zeigen Icons.

---

## [0.26.1] — 2026-06-11

### Behoben
- Das doppelte „Pflichtfeld"-Sternchen, das bei einigen Formularfeld-Labels erschien, wurde entfernt.

---

## [0.26.0] — 2026-06-11

### Hinzugefügt
- Geräte aus der NetBox-Gerätebibliothek direkt im Switch-Quick-Create-Modal importieren. Bei Auswahl eines Templates werden Hersteller und Modell automatisch ausgefüllt (editierbar; manuelle Änderungen sperren das Feld).

---

## [0.25.6] — 2026-06-11

### Behoben
- Das Changelog-Modal funktioniert jetzt korrekt im produktiven Docker-Image. Die CHANGELOG-Dateien wurden zwar gebündelt (nach dem Pfad-Fix in v0.25.5), aber aus dem falschen Nitro-Storage-Namespace gelesen (`assets:server` statt `assets:changelog`), sodass die API weiterhin eine leere Liste zurückgab.

---

## [0.25.5] — 2026-06-11

### Behoben
- Das Changelog-Modal zeigt im produktiven Docker-Image jetzt die Release-Notes an. Die CHANGELOG-Dateien wurden nicht in den Server-Build eingebettet, weil der Asset-Pfad relativ zum Nuxt-`app/`-Verzeichnis statt zum Projekt-Root aufgelöst wurde.

---

## [0.25.4] — 2026-06-11

### Behoben
- IP-Range-Zeilen in der Subnetz-Detailansicht zeigen den Adressbereich jetzt einheitlich im gleichen Stil wie normale Belegungs-Zeilen. Die Anzahl der IPs wird jetzt als farbiger Badge in der Farbe des Range-Typs (DHCP, statisch, reserviert) dargestellt, statt als kleiner grauer Text.

---

## [0.25.3] — 2026-06-10

### Behoben
- IP-Belegungen und IP-Ranges werden jetzt korrekt angezeigt, wenn ein Subnetz über seine slug-basierte URL aufgerufen wird. Die betroffenen API-Endpunkte lösen den Netzwerk-Slug nun korrekt in die zugehörige UUID auf, bevor Kind-Datensätze abgefragt werden.

---

## [0.25.2] — 2026-06-10

### Behoben
- Changelog-Modal zeigt eingeloggten Benutzern nicht mehr „nicht verfügbar". Die Endpunkte `/api/changelog` und `/api/version-latest` sind jetzt öffentlich (kein Auth-Token erforderlich), passend zur Nutzung vor und nach dem Login.

---

## [0.25.1] — 2026-06-10

### Behoben
- Docker-Startschleife nach Prisma-7-Upgrade behoben: `prisma.config.ts` fehlte im Runtime-Image, was dazu führte, dass `prisma migrate deploy` mit „datasource.url property is required" fehlschlug.

---

## [0.25.0] — 2026-06-10

### Geändert
- Prisma ORM wurde von 6.18 auf 7.8 aktualisiert. Die Datenbank-Engine verwendet jetzt den `better-sqlite3` Driver Adapter statt der bisherigen Binary Engine. Leistung und Kompatibilität sind gleichwertig; eine Datenmigration ist nicht erforderlich.

> **Breaking Change für Source-Builds:** `DATABASE_URL` in `.env` wird jetzt relativ zum Repo-Root aufgelöst (dort liegt `prisma.config.ts`), nicht mehr relativ zum `prisma/`-Verzeichnis. Wer ezSWM aus dem Quellcode betreibt und einen eigenen `DATABASE_URL`-Pfad in `.env` gesetzt hat, muss diesen entsprechend anpassen. Der Standard-Pfad ändert sich von `file:../data/db.sqlite` zu `file:./data/db.sqlite`. Docker-Deployments mit dem fertigen Image sind nicht betroffen.

---

## [0.24.2] — 2026-06-10

### Behoben
- Tags an einem Switch können jetzt über das Bearbeiten-Formular korrekt entfernt werden. Bisher wurde ein Tag nicht gespeichert entfernt, wenn es das letzte Tag am Switch war.

---

## [0.24.1] — 2026-06-10

### Behoben
- Backup-Export und -Import funktionieren jetzt korrekt. Bisher schlug das Wiederherstellen eines Backups immer fehl, weil Sites in der exportierten Datei fehlten und beim Import ein Datenbankfehler auftrat.

---

## [0.24.0] — 2026-06-06

### Geändert
- Das Changelog im Programm (Versionsnummer in der Seitenleiste anklicken) zeigt jetzt eine kurze, verständliche Beschreibung zu jeder Version statt einer Roh-Liste mit Pull-Request-Titeln. Verfügbar auf Deutsch und Englisch, passend zur gewählten UI-Sprache. Funktioniert auch offline — für das Changelog ist keine Internetverbindung mehr nötig.

---

## [0.23.4] — 2026-06-05

### Behoben

- Detail-Seiten von Switches und Subnetzen laden jetzt korrekt, wenn zwei verschiedene Sites denselben Kurznamen für ein Gerät oder Subnetz verwenden (z. B. beide eine Switch namens „sw-core" haben). Bisher erschien in dieser Situation eine 404-Fehlerseite.

---

## [0.23.3] — 2026-06-05

### Behoben

- Die einmalige Upgrade-Migration aus 0.21 konnte IP-Zuweisungen stillschweigend verwerfen, ohne einen Hinweis im Protokoll zu hinterlassen. Die beim Start angezeigte Anzahl importierter Einträge ist jetzt korrekt und spiegelt wider, was tatsächlich gespeichert wurde. Nicht importierte Zeilen werden einzeln mit Begründung aufgelistet.

### Neu

- Falls deine Installation vom stillen Datenverlust betroffen war, steht ein Wiederherstellungs-Werkzeug bereit, das fehlende IP-Zuweisungen aus dem ursprünglichen Backup wiederherstellt. Zuerst im Testmodus ausführen, um zu sehen, was wiederhergestellt würde, dann mit `?apply=1` tatsächlich einspielen. Erfordert Admin-Zugang.

---

## [0.23.2] — 2026-06-05

### Behoben

- Änderungen an einer Site, einem Switch oder einem Subnetz speichern und Einträge löschen funktioniert jetzt korrekt, wenn man über die lesbare URL navigiert (z. B. `/sites/main-office`). Bisher meldeten diese Aktionen einen „nicht gefunden"-Fehler, obwohl die Seite selbst einwandfrei geladen wurde.

---

## [0.23.1] — 2026-06-05

### Behoben

- Das Erstellen eines neuen Subnetzes, VLANs oder Switches innerhalb einer Site über deren lesbare URL (z. B. `/sites/main-office/subnets/create`) führt nicht mehr zu einem Server-Fehler. Das Formular wird jetzt korrekt abgesendet.

---

## [0.23.0] — 2026-06-05

### Neu

- Switches und Subnetze haben jetzt lesbare URLs — genau wie Sites. Statt langer UUID-Zeichenketten sieht man jetzt Adressen wie `/sites/main-office/switches/core-01` oder `/sites/main-office/subnets/management`. Alte Lesezeichen werden automatisch weitergeleitet.
- Alle Navigationslinks, Suchergebnisse, Breadcrumbs und Dashboard-Favoriten wurden auf das neue Adressformat aktualisiert.

### Behoben

- Wer von 0.21 auf 0.22 aktualisiert hat, könnte bei manchen Einträgen Kurzadressen im Stil von `saarlan-839425` vorgefunden haben. Diese werden beim Start jetzt automatisch durch saubere, lesbare Adressen ersetzt — kein manueller Eingriff nötig.
- Das Umbenennen einer Site, eines Switches oder Subnetzes aktualisiert die URL jetzt zuverlässig. Ein früherer Randfall sorgte dafür, dass die alte Adresse bestehen blieb, wenn das Bearbeitungsformular geöffnet wurde, ohne den Namen zu ändern.

---

## [0.22.2] — 2026-06-04

### Geändert

- Beim Umbenennen einer Site, eines Switches oder Subnetzes wird jetzt auch die URL automatisch angepasst. Wer „Main Office" in „HQ" umbenennt, findet danach `/sites/hq` statt `/sites/main-office` in der Adressleiste. Alte Lesezeichen mit UUID-URLs funktionieren weiterhin und leiten automatisch weiter.

---

## [0.22.1] — 2026-06-04

### Neu

- Site-URLs sind jetzt lesbar: `/sites/main-office` statt `/sites/2b917665-…`. Alle Navigationslinks wurden aktualisiert. Vorhandene Lesezeichen mit alten UUID-URLs werden automatisch auf die neue Form weitergeleitet.
- API-Filter für Switches, Subnetze, VLANs und die Suche akzeptieren jetzt sowohl die Kurzadresse als auch die UUID — beides funktioniert.

---

## [0.22.0] — 2026-06-04

### Neu

- Sites, Switches und Subnetze erhalten jetzt automatisch eine URL-sichere Kurzadresse, die aus dem Anzeigenamen generiert wird. Das ist die Grundlage für die lesbaren URLs, die in 0.22.1 und 0.23.0 eingeführt wurden. Bestehende Einträge wurden automatisch migriert.

---

## [0.21.3] — 2026-06-04

### Neu

- Import, Backup-Wiederherstellung und das Rückgängigmachen von Aktivitäts-Log-Einträgen funktionieren wieder vollständig. Diese Funktionen waren nach dem Speicher-Upgrade in 0.21 vorübergehend nicht verfügbar. Die Datenverwaltungsseite ist wieder vollständig nutzbar.

---

## [0.21.0] — 2026-06-03

### Geändert

- Daten werden jetzt in einer SQLite-Datenbank statt in JSON-Dateien gespeichert. Der Wechsel erfolgt beim ersten Start automatisch: Bestehende Daten werden migriert, alle Querverweise bleiben erhalten, und die ursprünglichen JSON-Dateien werden als Backup-Archiv aufbewahrt. Tritt bei der Migration ein Fehler auf, bleiben die JSON-Dateien unberührt, sodass man neu starten und nachforschen kann.
- Das Löschen eines Subnetzes entfernt jetzt automatisch und atomar alle zugehörigen IP-Zuweisungen. Gleichzeitige Änderungen können sich nicht mehr gegenseitig überschreiben.

> **Hinweis:** Nach dem Upgrade müssen Lesezeichen auf bestimmte Sites, Switches oder Subnetze einmalig aktualisiert werden — die internen IDs haben sich bei der Migration geändert. Namen und alle anderen Daten bleiben erhalten.

---

## [0.20.x und früher]

Details zu Versionen vor 0.21 sind auf [GitHub Releases](https://github.com/slgfire/ezswm/releases) zu finden.
