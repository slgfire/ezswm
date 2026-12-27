---
title: Benutzerhandbuch
---

Version 0.48.1 aktualisiert die Node.js-Laufzeit mit Sicherheitsfixes. Builds aus dem Quellcode verwenden Node.js 26.15.1 und das festgelegte pnpm 11.28.10; Docker enthält die Laufzeitumgebung. Vorhandene SQLite-Daten und Benutzerabläufe bleiben kompatibel.

# Benutzerhandbuch

## Erste Schritte

### Erste Anmeldung

Beim ersten Start von ezSWM führt ein Einrichtungsassistent durch zwei Schritte:

1. **Admin-Konto** — wähle einen Benutzernamen, Anzeigenamen und ein Passwort.
2. **Erste Site** — gib deiner ersten Site einen Namen (z. B. `HQ`, `Rechenzentrum`, `LAN-Party`). Sites gruppieren Switches, VLANs und Subnetze; du kannst sie später umbenennen oder weitere hinzufügen.

Wenn du von einer Version aktualisierst, die noch keine Sites hatte, überspringt der Wizard Schritt 1 und fragt nur nach dem Site-Namen. Alle vorhandenen Switches, VLANs und Subnetze werden automatisch der angelegten Site zugeordnet.

Nach der Einrichtung wirst du zum Anmeldebildschirm weitergeleitet.

![Anmeldebildschirm](/images/screenshot-login.png)

### Dashboard-Übersicht

Nach der Anmeldung bietet das Dashboard eine Zusammenfassung deiner Infrastruktur: Gesamtzahl der Switches, VLANs, Subnetze und IP-Auslastung. Die Seitenleiste links ermöglicht den Zugriff auf alle Bereiche. Die Kopfleiste enthält die globale Suche, einen Theme-Umschalter (Dunkel/Hell), Sprachauswahl und Benutzermenü.

Die Seite beantwortet zuerst die Frage, was Aufmerksamkeit braucht. Von oben nach unten zeigt sie:

- **Schnellzugriffe** zum Anlegen von Switch oder Subnetz (nur für Administratoren und nur, wenn ein einzelner Standort gewählt ist).
- **Warnungen**, nur wenn es etwas zu melden gibt: doppelte IPs, Subnetze über 80 % Auslastung und VLANs ohne Subnetz. Jede Warnung außer der zu doppelten IPs verlinkt auf das betroffene Subnetz oder VLAN. Über das Augen-Symbol blendest du eine Warnung aus, die du bereits kennst. Das gilt nur für dein Konto, auf allen deinen Geräten; andere Benutzer sehen sie weiterhin. **Anzeigen** unter der Leiste holt ausgeblendete Warnungen zurück. Stellt das Dashboard fest, dass das Problem behoben ist, vergisst es die Auswahl; tritt es später erneut auf, erscheint die Warnung wieder. Doppelte IPs lassen sich nicht ausblenden.
- **Vier Kacheln** (2×2 auf Smartphones) mit Gesamtzahl und kurzer Zusatzinfo, etwa „138 von 240 Ports aktiv“ oder „von 404 Adressen“. Die IP-Kachel zählt Zuweisungen in Subnetzen des gewählten Standorts und öffnet die IP-Adressübersicht.
- **Port-Belegung pro Switch**: ein Balken je Switch mit aktiven, inaktiven und deaktivierten Ports. Bei Switches ohne Ports steht ein Hinweis.
- **IP-Auslastung** je Subnetz, einschließlich DHCP- und reservierter Bereiche.
- **Letzte Aktivitäten** des gewählten Standorts. **Alle Standorte** zeigt die Aktivitäten aller Standorte sowie globaler Objekte wie Layout-Vorlagen. Aufeinanderfolgende Änderungen am selben Objekt werden in einer Zeile zusammengefasst.

Favorisierte Switches und Subnetze tragen einen Stern und stehen in ihrer Liste oben; der Rest ist nach Auslastung sortiert. Beide Listen zeigen acht Zeilen, bis du **Alle anzeigen** wählst; Favoriten werden nie abgeschnitten. Ein favorisiertes Subnetz, das von der Auslastung ausgeschlossen ist, erscheint ohne Prozentwert. Für Objekte, die vor Version 0.48.0 gelöscht wurden, ist kein Standort gespeichert; ihre Einträge erscheinen nur unter **Alle Standorte**.

Können die Daten nicht geladen werden, zeigt das Dashboard einen Fehler mit der Schaltfläche **Erneut versuchen** statt eines leeren Standorts.

Die Oberfläche verwendet neutrale Flächen für Layout und Gestaltung. Farbe bleibt dort erhalten, wo sie Informationen vermittelt: VLANs behalten ihre zugewiesenen Farben, während Port-Status und Warnungen ihre Statusfarben behalten, etwa Grün für Up, Gelb/Orange für Warnungen und Rot für Down oder Fehler.

![Dashboard — synthetisches Beispiel, Demo-Daten, englischsprachige Oberfläche](/images/screenshot-dashboard-synthetic-current.png)

### Schutz vor nicht gespeicherten Änderungen

Wenn ein Erstellen- oder Bearbeiten-Formular ungespeicherte Änderungen enthält, warnt ezSWM vor dem Verlassen — sowohl beim Klick auf einen Link innerhalb der App als auch beim Schließen des Browser-Tabs. Derselbe Schutz gilt einheitlich für jedes Bearbeitungs-Seitenpanel (Switch- und Port-Bearbeitung, Massen-Port-Bearbeitung, LAG-Gruppen, IP-Zuweisungen und -Bereiche, Netzwerke, VLANs, Standorte): Schließt du ein Panel mit ungespeicherten Änderungen — durch Klick daneben, Escape oder Abbrechen —, wirst du zuerst gefragt. Speichere die Änderungen oder bestätige das Verlassen, um sie zu verwerfen.

Bestätigungsdialoge lassen sich einheitlich über **Abbrechen**, den **Schließen-Button**, **Escape** oder einen Klick auf den **Hintergrund** schließen (sofern Hintergrund-Klick aktiviert ist).

### Sprache wechseln

Über die Sprachauswahl in der Kopfleiste (oben rechts, Globus-Symbol) kannst du jederzeit zwischen Englisch und Deutsch umschalten. Deine Auswahl wird in deinem Profil gespeichert und bleibt so über Reloads und Geräte hinweg erhalten. Du kannst sie auch unter Einstellungen → Konto ändern.

Kurze Einführungen auf den Hauptseiten sind auf Englisch und Deutsch verfügbar und folgen der für dein Konto gewählten Sprache.

### Aktualität der Screenshots

Die Screenshots von Dashboard und Switch-Liste sind synthetische Beispiele mit Demo-Daten (englischsprachige, dunkle Oberfläche), aufgenommen mit einem Produktions-Build mit nativen Icons und Schriften; es wurden keine Icon-Anfragen gemockt. Die Screenshots von Layout-Templates und Standorten sind ältere synthetische Beispiele, aufgenommen vor der letzten Korrektur des Logo-Abstands in der Seitenleiste, mit aus lokalen Icon-Paketen und dem Build-Cache gemockten Icon-Anfragen; dort fehlen einzelne Icons in Seitenleiste und Toolbar (Einschränkung der Aufnahme, kein Anwendungsfehler), und die Logo-Position kann leicht abweichen. Die übrigen Screenshots in dieser Anleitung sind ältere Assets und wurden für dieses Release nicht erneut geprüft.

## Layout-Templates

### Was sie sind

Layout-Templates definieren wiederverwendbare Switch-Modell-Definitionen. Anstatt Port-Layouts für jeden Switch manuell zu konfigurieren, erstellst du einmal ein Template (z.B. "Cisco C9300-48P") und weist es beliebig vielen Switches zu. Das Template bestimmt, wie viele Ports angezeigt werden, deren Typen und wie sie visuell angeordnet sind.

![Layout-Templates — synthetisches Beispiel, Demo-Daten, englischsprachige Oberfläche](/images/screenshot-templates-synthetic-current.png)

### Erstellung eines Templates

Navigiere zu **Layout-Templates** in der Seitenleiste und klicke auf **Template erstellen**. Ein Dialog bietet zwei Optionen:

- **Manuell** -- ein Template von Grund auf erstellen
- **Aus Bibliothek importieren** -- aus der [NetBox Device Type Library](https://github.com/netbox-community/devicetype-library) importieren (über 5.000 Geräte von über 270 Herstellern)

#### Aus Bibliothek importieren

Suche nach einem beliebigen Gerät anhand von Hersteller oder Modellname (z.B. "Cisco 9200" oder "MikroTik CRS328"). Wähle ein Gerät aus, um eine Port-Raster-Vorschau zu sehen. Klicke auf **Importieren**, um das Erstellungsformular mit dem Port-Layout des Geräts zu befüllen, das du vor dem Speichern anpassen kannst.

Der Import erkennt automatisch:
- Zuordnung von NetBox-Interface-Typen zu ezSWM-Port-Typen (RJ45, SFP, SFP+, QSFP, Console, Management); `40gbase-x-qsfpp` wird als QSFP mit **40G** abgebildet
- Erkennung von PoE-Fähigkeiten und Zuweisung an Port-Blöcke
- Deduplizierung von Combo-Ports (z.B. Juniper ge/xe am selben physischen Slot)
- Filterung nicht-physischer Interfaces (WiFi, Stacking, virtuell)
- Extraktion von Datenblatt-URLs und Luftstromrichtung aus Gerätemetadaten

Wenn einige Interfaces nicht unterstützt werden, zeigt ein Warnbanner an, welche Typen übersprungen wurden.

::: tip
Die Bibliothek wird bei Bedarf von GitHub abgerufen. Eine Internetverbindung ist erforderlich. Bei Nichtverfügbarkeit wird eine Fehlermeldung angezeigt.
:::

#### Manuelle Erstellung

**Grundfelder:**

- **Name** (erforderlich) -- ein beschreibender Name, z.B. "UniFi USW-48-PoE"
- **Hersteller** -- z.B. "Ubiquiti"
- **Modell** -- z.B. "USW-48-PoE"
- **Beschreibung** -- optionale Notizen
- **Datenblatt-URL** -- Link zum Datenblatt des Herstellers (optional)
- **Luftstrom** -- Kühlungsrichtung: Front nach Hinten, Hinten nach Front, Passiv, etc. (optional)

**Einheiten:**

Ein Template hat eine oder mehrere Einheiten (Höheneinheiten). Jede Einheit enthält einen oder mehrere Port-Blöcke. Klicke auf **Einheit hinzufügen**, um zusätzliche Einheiten für stapelbare oder mehrteilige Switches hinzuzufügen.

**Port-Blöcke:**

Jeder Block definiert eine Gruppe von Ports innerhalb einer Einheit:

- Blöcke können innerhalb der Einheit per Drag-Handle oder mit den Hoch-/Runter-Buttons umsortiert werden (verfügbar bei Template-Erstellung und -Bearbeitung).
- Block-IDs: Beim Bearbeiten einer Vorlage behalten vorhandene Blöcke ihre IDs (auch beim Umsortieren oder Verschieben), und ein neu hinzugefügter Block erhält eine neue ID; beim Erstellen, Importieren oder Duplizieren einer Vorlage werden neue IDs vergeben. Das Speichern des Layouts wird mit dem Hinweis zum Neuladen nur abgelehnt, wenn eine der zu speichernden Block-IDs nicht mehr zu dieser Vorlage gehört (zum Beispiel ein anderswo entfernter oder ersetzter Block); das ist keine allgemeine Bearbeitungssperre, und eine normale Bearbeitung mit denselben IDs wird akzeptiert. Ein Client, der keine (oder leere) Block-IDs sendet, erhält für alle Blöcke neue IDs. Eine Vorlage, die bereits doppelte Block-IDs enthält, kann ihr Layout nicht speichern, wenn IDs gesendet werden (es wird nichts automatisch repariert). Eine API-Anfrage, die nur Name oder Beschreibung aktualisiert und kein Layout sendet, funktioniert weiterhin; der Vorlagen-Editor sendet immer das Layout, daher wird das Speichern aus dem Editor für eine solche Vorlage abgelehnt. Block-IDs älterer Vorlagen werden unverändert akzeptiert.
- **Typ** -- RJ45, SFP, SFP+, QSFP, Console oder Management
- **Anzahl** -- Anzahl der Ports in diesem Block
- **Startindex** -- die erste Portnummer (Standard 1)
- **Reihen** -- wie viele Reihen dargestellt werden (1 für einreihig, 2 für zweireihig wie bei den meisten 48-Port-Switches)
- **Reihen-Layout** -- wie Ports auf die Reihen verteilt werden:
  - **Sequenziell** -- füllt zuerst die obere Reihe, dann die untere
  - **Ungerade/Gerade** -- ungerade Ports oben, gerade unten
  - **Gerade/Ungerade** -- gerade Ports oben, ungerade unten
- **Standardgeschwindigkeit** -- 100M, 1G, 2.5G, 10G, 40G oder 100G. 40G ist neu, additiv und nicht auf QSFP-Ports beschränkt; es ist auch im Port-Editor, im Massen-Editor und in Vorlagen wählbar. Es wurden kein XFP-Porttyp und keine 25G-Geschwindigkeit hinzugefügt. Bestehende gespeicherte Geschwindigkeitslisten bleiben unverändert (kein Backfill beim Start); neue Standardwerte enthalten 40G.
- **Label** -- optionales Präfix für Port-Bezeichnungen
- **PoE** -- Power over Ethernet Typ: 802.3af (15W), 802.3at (30W), 802.3bt Type 3 (60W), 802.3bt Type 4 (100W), Passive 24V oder Passive 48V. Aus diesem Block generierte Ports erben die PoE-Einstellung. PoE-Ports werden mit einem gelben "PoE"-Label im Port-Raster gekennzeichnet.
- **Physischer Typ** -- (nur Management-Ports) RJ45 oder SFP, um den physischen Steckertyp anzugeben

### Smart Labels

Wenn das Block-Label mit einem Trennzeichen (`/`, `-`, `:` oder `.`) endet, wird der Port-Index direkt angehängt. Zum Beispiel erzeugt ein Label `Gi1/0/` die Ports `Gi1/0/1`, `Gi1/0/2`, usw. Ohne abschließendes Trennzeichen wird das Label mit der Einheit und dem Port-Index kombiniert, z.B. `Label 1/1`.

### Live-Vorschau

Während du Einheiten und Blöcke konfigurierst, wird am unteren Rand des Formulars eine Live-Port-Raster-Vorschau gerendert, damit du das Layout vor dem Speichern überprüfen kannst.

## Switches

### Switch erstellen

![Switch-Liste — synthetisches Beispiel, Demo-Daten, englischsprachige Oberfläche](/images/screenshot-switches-synthetic-current.png)

Navigiere zu **Switches** in der Seitenleiste und klicke auf **Erstellen**.

Felder:

- **Name** (erforderlich) -- z.B. "Core-SW-01"
- **Modell** -- Hardware-Modell
- **Hersteller** -- Hardware-Hersteller
- **Seriennummer** -- für die Inventarverfolgung
- **Standort** -- physischer Standort, z.B. "Serverraum A, Rack 3"
- **Rack-Position** -- Position innerhalb des Racks
- **Management-IP** -- muss eine gültige IPv4-Adresse sein
- **Management-Protokoll** -- HTTP oder HTTPS; beim Öffnen der Management-IP ist standardmäßig HTTPS eingestellt
- **Management-URL** -- optionale direkte HTTP(S)-Adresse (maximal 2.048 Zeichen, ohne Benutzername oder Passwort). Sie hat Vorrang vor Management-IP und Protokoll.
- **Firmware-Version** -- aktuell laufende Firmware
- **Layout-Template** -- wähle ein zuvor erstelltes Template; dies generiert das Port-Raster. Falls kein passendes Template existiert, klicke auf **Neue erstellen** neben dem Dropdown — das Schnell-Modal bietet zwei Tabs:
  - **Manuell** -- Name, Port-Anzahl und Port-Typ manuell eingeben.
  - **Aus Bibliothek importieren** -- Gerät in der NetBox Device Type Library suchen (nach Hersteller oder Modell), Port-Layout in der Vorschau prüfen und per **Import** das Template automatisch anlegen. Hersteller und Modell werden direkt aus der Gerätedefinition übernommen.

  In beiden Fällen wird das neue Template sofort zur Liste hinzugefügt und vorausgewählt. Wenn ein Template mit Hersteller- oder Modellangabe gewählt wird, werden diese Felder im Switch-Formular automatisch vorausgefüllt (editierbar; manuelle Änderungen sperren das Feld). Über **Vollen Editor öffnen** gelangst du zu erweiterten Optionen mit mehreren Units, Blöcken und PoE-Einstellungen.
- **Stack-Größe** -- Anzahl der Stacking-Mitglieder (1-8). Nur sichtbar, wenn ein Template ausgewählt ist. Bei mehr als 1 werden die Template-Ports für jedes Stack-Mitglied dupliziert, mit automatisch inkrementierten Port-Labels (z.B. GigabitEthernet1/0/1 für Mitglied 1, GigabitEthernet2/0/1 für Mitglied 2). Das Port-Raster zeigt eine visuelle Trennung zwischen Stack-Mitgliedern.
- **Rolle** -- Core, Distribution, Access oder Management
- **Tags** -- frei definierbare Tags; tippe und drücke Enter zum Hinzufügen, klicke auf einen Tag zum Entfernen
- **Notizen** -- Freitext

Beim Bearbeiten eines Switches entfernt das Leeren optionaler Textfelder (z. B. Modell, Hersteller, Seriennummer, Standort, Rack-Position, Management-IP, Management-URL, Firmware-Version, Notizen) beim Speichern explizit die zuvor gespeicherten Werte. Wird die Management-URL geleert, wird die Adresse wieder aus Management-IP und Protokoll gebildet.

Beim Umbenennen eines Switches auf der Detailseite wird die Browser-URL jetzt sofort auf den neuen Slug aktualisiert. Dadurch bleiben Folge-Bearbeitungen und Switch-Teilaktionen (Ports, VLANs, LAGs, Public-Token) nach dem Umbenennen auf der korrekten Route.

Wenn du einen Switch auf ein anderes Layout-Template umstellst, behält ezSWM jetzt passende Ports (gleiche Unit/Index/Typ) und deren komplette Konfiguration (VLANs, Verbindungen, LAG-Zuordnung, Helfer-Felder). Es werden nur neue, im Ziel-Template erwartete Ports ergänzt und nur nicht mehr passende Ports entfernt.

Wenn ein Template- oder Stack-Größen-Wechsel bestehende Ports entfernen würde, zeigt ezSWM vor dem Speichern einen Bestätigungsdialog. Der Dialog listet die betroffenen Ports, die gelöscht würden. Mit **Abbrechen** behältst du deine aktuellen Änderungen und kehrst ins Formular zurück; nur mit Bestätigung wird die Änderung übernommen.

### Port-Visualisierung

Auf der Switch-Detailseite werden Ports als visuelles Raster entsprechend dem Layout-Template dargestellt. Ports sind nach ihrem zugewiesenen VLAN farbcodiert. Trunk-Ports (mit mehreren VLANs) zeigen einen Kreis-Indikator mit Ring. Access-Ports zeigen einen quadratischen Indikator. Nicht zugewiesene Ports erscheinen in einer neutralen Farbe.

![Switch-Detail mit Port-Raster](/images/screenshot-switch-detail.png)

Unterhalb des Port-Rasters fasst eine **Legende** alle visuellen Indikatoren zusammen: Port-Status (aktiv/inaktiv/deaktiviert), Port-Typen (SFP/QSFP/Konsole/Mgmt), Port-Modus (Access/Trunk), aktive VLANs mit ihren Farben und LAG-Gruppen. Ein Mehrfachauswahl-Hinweis erinnert an die Port-Mehrfachauswahl (Strg/Cmd + Klick). Der Hinweis verschwindet automatisch, wenn Ports ausgewählt sind.

Die **Info-Leiste** oberhalb des Port-Rasters zeigt die wichtigsten Switch-Details (Modell, Standort, Management-IP, Port-Anzahl, Template). Klicke auf die Leiste, um das vollständige Detail-Panel mit allen Switch-Feldern inline aufzuklappen. **Management-Seite öffnen** öffnet die gespeicherte Management-URL oder die Management-IP mit dem ausgewählten Protokoll in einem neuen Tab. Derselbe Link erscheint in Karten- und Listenansicht für Admins und Viewer. Fehlende oder ungültige Adressen werden nicht verlinkt; die öffentliche Switch-Ansicht zeigt keine Management-Links.

Die **Aktionsleiste** oben rechts bietet schnellen Zugriff auf:

- **VLANs** — öffnet ein Seitenpanel zur Verwaltung der konfigurierten VLANs auf diesem Switch (hinzufügen/entfernen)
- **Details** — öffnet ein Seitenpanel mit zwei Tabs:
  - **Ports** — eine tabellarische Ansicht aller Ports mit Status-Zusammenfassung
  - **Aktivität** — letzte Änderungen an diesem Switch

### Ports bearbeiten

Klicke auf einen beliebigen Port im Raster, um ein Seitenpanel zu öffnen. Dort kannst du konfigurieren:

- **Native VLAN** -- das ungetaggte VLAN für diesen Port
- **Getaggte VLANs** -- zusätzliche VLANs auf einem Trunk
- **Geschwindigkeit** -- Standardgeschwindigkeit überschreiben
- **Status** -- up (grün), down (rot) oder disabled (grau), ausgewählt über eine Button-Gruppe statt eines Dropdowns
- **Verbundenes Gerät** -- was an diesem Port angeschlossen ist (siehe unten)
- **PoE** -- PoE für diesen spezifischen Port überschreiben oder deaktivieren (standardmäßig vom Template-Block geerbt)
- **Beschreibung** -- Port-spezifische Notizen

Optional ist im Footer des Port-Seitenpanels eine Quellport-Auswahl verfügbar. Öffne einen Port, klicke auf das **Kopieren/Duplizieren**-Symbol und wähle dann einen anderen Port desselben Switches als Quelle. Über das Suchfeld in der Quellliste kannst du die Ports filtern. Die gewählte Quelle füllt editierbare Konfigurationsfelder vor; prüfe oder passe die Werte an und speichere dann normal. Die Quellauswahl speichert niemals direkt, und **Zurücksetzen** bleibt eine separate Aktion.

**Port-Änderungen speichern:** Beim Speichern wird nur gesendet, was du tatsächlich geändert hast. Wenn du nur Beschreibung, MAC-Adresse oder Status änderst, bleiben Port-Modus, VLANs, Verbindung und Helfer-Einstellungen unberührt; nicht gesetzte, leere oder ausgeschaltete Werte bleiben genau so, wie sie waren. Wurde nichts geändert, sendet „Speichern“ keine Anfrage und schließt das Panel nur. Eine bewusste VLAN- oder Port-Modus-Änderung speichert Port-Modus, Access-, Native- und Tagged-VLANs gemeinsam (ein nicht gesetzter Modus wird zum im Panel angezeigten Modus), und eine geänderte Verbindung speichert die Verbindungsfelder gemeinsam; ist der Port mit einem Switch verbunden, behält die VLAN-Änderung diese Verbindung und synchronisiert die VLANs auf den verbundenen Switch. „Speichern“ bleibt kurz deaktiviert, solange das Panel seine Optionen lädt; was du in dieser Zeit eingibst, bleibt erhalten. Abbrechen funktioniert auch in diesem Moment: ohne Änderungen schließt es ohne Abfrage, und hast du etwas getippt, fragt es vor dem Verwerfen nach (Abbrechen behält deinen Entwurf, Verlassen verwirft ihn ohne Speichern).

### Massen-Port-Bearbeitung

Wähle mehrere Ports aus, indem du **Strg** (oder **Cmd** auf Mac) gedrückt hältst und klickst, dann verwende die Massenbearbeitungsaktion, um dasselbe VLAN, dieselbe Geschwindigkeit oder denselben Status auf alle ausgewählten Ports gleichzeitig anzuwenden.

Die Bulk-Statusauswahl nutzt jetzt explizite Buttons (**Up**, **Down**, **Disabled**) und behält zusätzlich den Zustand **No change**, damit du andere Felder ändern kannst, ohne bestehende Port-Status zu überschreiben.

Die Massenbearbeitung unterstützt ebenfalls Quell-Prefill: Im Quell-Dropdown kann jeder Port desselben Switches gewählt werden (auch Ports, die aktuell als Ziel ausgewählt sind). Die Auswahl füllt nur das Bulk-Formular vor. Du kannst die Werte prüfen und ändern; gespeichert wird erst mit **Anwenden**.

Beim Prefill werden Status, Geschwindigkeit, Port-Modus, VLAN-Felder, PoE-Auswahl und eigene/Helfer-Felder übernommen. Bei Verbindungen werden nur manuelle/Freitext-Peer-Werte übernommen (eigener Gerätename und Peer-Port). Echte Switch-zu-Switch-Links sowie IP-/Allocation-Links werden nie kopiert. Beschreibung und LAG-Mitgliedschaft werden ebenfalls nicht übernommen.

### Verbundene Geräte verknüpfen

Jeder Port kann erfassen, was an ihm angeschlossen ist. Zwei Modi sind verfügbar:

- **Freitext** -- gib einen Gerätenamen manuell ein (z.B. "AP-Floor2-West")
- **Switch-Referenz** -- verknüpfe mit einem anderen Switch und Port in ezSWM; dies erstellt eine bidirektionale Verbindung, die synchron bleibt, wenn eine Seite aktualisiert wird

Wenn du einen Switch und Port auswählst, legt ezSWM die wechselseitige Gegenstelle unabhängig von der optionalen VLAN-Kopie an. Ist die vorhandene Gegenstelle bereits der richtige Port, erscheint keine Überschreiben-Warnung; wählst du einen anderen, bereits belegten Gegenport, erscheint die Überschreiben-Warnung weiterhin.

Speicherst du eine Access-Verbindung zwischen zwei bekannten Switch-Ports und ein Ende ist up, das andere down, bietet ein Bestätigungsdialog an, beide anzugleichen. Die Option ist standardmäßig nicht ausgewählt: Ein normales Speichern übernimmt genau die Status-, Verbindungs- und VLAN-Änderungen deines Entwurfs, und **Abbrechen** schreibt nichts und behält den Entwurf. Sind beide Enden down, bietet der Dialog weiterhin die optionale Auswahl an, beide auf up zu setzen; sind beide up, erscheint kein Dialog. Eine neue, noch nicht konfigurierte Gegenstelle kann ihren bekannten Status übernehmen, ohne in einen Modus oder ein VLAN gezwungen zu werden; die bestehende optionale Access-/VLAN-Synchronisierung funktioniert wie bisher (die VLAN-Kopie gehört nicht zur Statusänderung). Trunk-, LAG-, unbekannte und deaktivierte Ports sind nicht berechtigt und werden nie automatisch geändert. Diese reinen Statusänderungen setzen nichts zurück und erhalten übrige Einstellungen.

Setzt du einen lokalen Access-Port (ohne LAG) zurück, der mit seinem wechselseitigen Access-Gegenport (ohne LAG) verbunden ist, zeigt eine optionale Checkbox Ziel-Switch-Name und Port. Ohne Haken (Standard) wird nur der lokale Port zurückgesetzt und die Verbindung auf beiden Seiten entfernt; der Gegenport behält seine Konfiguration. Mit Haken wird auch der Gegenport vollständig zurückgesetzt (Status down; Geschwindigkeit, Modus, VLANs, Verbindung, Zuordnung, Beschreibung und MAC gelöscht), während Port-Identität, PoE, Helfer-Einstellungen und die konfigurierte VLAN-Liste des Switches erhalten bleiben. Trunk- und LAG-Gegenstellen werden nie angeboten; LAG- und Massen-Reset funktionieren wie bisher.

Das Zurücksetzen eines Ports (einzeln oder mehrere) löscht seine Einstellungen und entfernt die Verbindung auf **beiden** Seiten. Standardmäßig behält der verknüpfte Port seine eigene Konfiguration -- nur die Verbindung wird entfernt (der optionale Gegenport-Reset oben gilt nur für das Zurücksetzen eines einzelnen Access-Ports; Massen-Resets bleiben lokal).

Ein LAG-Mitgliedsport kann nicht direkt zurückgesetzt werden. Verwalte seine Mitgliedschaft und Gegenstellen-Zuordnung im LAG-Editor; eine LAG braucht mindestens zwei Mitglieder. Würde das Entfernen eines Mitglieds weniger als zwei übrig lassen, wähle einen Ersatzport oder nutze den ausdrücklichen Dialog **LAG löschen** mit seinen optionalen Auswahlmöglichkeiten für Mitglieds-Reset und Remote-Spiegel. Eine LAG wird nie automatisch aufgelöst. Normale Port-Resets sowie Beschreibung, PoE und Helfer-Einstellungen jedes Ports bleiben unverändert. Bereits inkonsistente Spiegel-LAGs müssen manuell geprüft werden; sie werden nicht automatisch repariert.

> Bestätigungen (Ports zurücksetzen, LAG-Verbindungen überschreiben, Seite mit ungespeicherten Änderungen verlassen) nutzen In-App-Dialoge statt nativer Browser-Popups.

### Nebenläufigkeit und Konflikt-Refresh

Switch-Bearbeitung, einzelne Port-Bearbeitung, Massen-Port-Bearbeitung sowie LAG-Anlegen/-Bearbeiten verwenden jetzt konsequent optimistische Nebenläufigkeitsprüfungen. Wenn ein anderer Benutzer denselben Switch zuvor geändert hat, liefert ezSWM einen Konflikt und lädt die Switch-Daten neu, damit du mit dem aktuellen Stand erneut speichern kannst.

### Switches filtern

Die Toolbar der Switch-Liste bietet drei Filter-Dropdowns (Standort, Rolle, Tags). Jedes Dropdown zeigt nur Werte, die in den aktuell sichtbaren Switches vorhanden sind (site-gescopt bei einer einzelnen Site, global bei **Alle Standorte**). Wähle **Alle …** am Anfang eines Dropdowns, um diesen Filter zurückzusetzen. Jedes Dropdown hat ein führendes Icon zur schnellen visuellen Orientierung.

Auf Smartphones stehen Suchfeld und Filter-Dropdowns in voller Breite über den Ansichts- und Aktionssteuerelementen, und auf Touch-Geräten liegen die Aktionsschaltflächen der Karten im normalen Kartenlayout, statt die Überschrift zu überdecken. Auch die Filter der IP-Adressen sind auf Smartphones in voller Breite. Desktop-Layouts und Hover-/Fokusverhalten bleiben unverändert.

Jede Switch-Karte in der Switch-Übersicht (Karten- und Listenansicht) zeigt eine kompakte, schreibgeschützte Port-Miniatur. Ein Stack zeigt seine Member wie unten beschrieben; die Schaltfläche zum Aufklappen funktioniert per Touch und Tastatur und hängt nicht von Hover ab. Die Miniatur dient nur der Übersicht -- zum Bearbeiten der Ports öffne die Switch-Details. In der Kartenansicht stehen Modell, Standort/IP und Tags direkt unter dem Namen ohne leeren reservierten Platz. Tags verteilen sich auf mehrere Zeilen; lange Texte werden gekürzt.

Eine eingeklappte Stack-Karte zeigt die ersten zwei Member mit denselben Port-Quadraten wie ein einzelner Switch, die Member-Bezeichnung (M1, M2) steht innerhalb des Rahmens. Weitere Member werden in einer kurzen Zeile oberhalb der Rahmen genannt, etwa „+1 weiterer Member (M3)“ oder „+2 weitere Member (M3–M4)“, neben der Schaltfläche, die die Frontplatten aller Member auf- und wieder zuklappt. Ein Stack, dessen Member alle sichtbar sind, zeigt keine Schaltfläche (zwei Member). Ein Stack ohne passendes Layout-Template zeigt bis zum Aufklappen keine Vorschau.

### Switch-Gruppen (pro Site)

Switch-Gruppen sind **standardmäßig aktiviert** und werden pro Site verwaltet. In einer site-spezifischen Switch-Liste kannst du Gruppen anlegen und Switches einer Gruppe zuweisen.

![Switch-Gruppen gruppierte Ansicht](/images/screenshot-switch-groups-grouped-view.png)

![Switch-Gruppen Zuweisungsmenü](/images/screenshot-switch-groups-assignment-menu.png)

- **Gruppenzuweisung** -- jeder Switch kann für diese Site genau einer Gruppe zugewiesen werden.
- **Ansichtsmodus (lokal)** -- wähle zwischen gruppierter und flacher Anzeige in dieser Site. Diese Einstellung ist lokal für diese Site und beeinflusst andere Sites nicht.
- **Einklappzustand (lokal)** -- der Expand/Collapse-Zustand jeder Gruppe wird lokal pro Site gespeichert.
- **Sortierregeln** -- du kannst Gruppen umsortieren; Switches lassen sich nur innerhalb ihrer aktuellen Gruppe umsortieren.
- **Position Ungruppiert** -- ungruppierte Switches bleiben in einem festen Abschnitt **Ungruppiert** am Ende.
- **Löschen einer Gruppe** -- beim Löschen einer Gruppe werden keine Switches gelöscht; die Switches werden nur aus der Gruppe entfernt.

Du kannst Switch-Gruppen global in den **Einstellungen** deaktivieren/reaktivieren. Im deaktivierten Zustand wird gruppenbezogene UI ausgeblendet und die Group-Management-API wird gesperrt. Bereits vorhandene Gruppen und Switch-Zuweisungen bleiben in der Datenbank erhalten und sind nach dem Reaktivieren unverändert wieder sichtbar.

In der Ansicht **Alle Standorte** bleibt das Verhalten unverändert zu vorherigen Releases (keine per-Site-Gruppenverwaltung in dieser globalen Ansicht).

### Drag & Drop Sortierung

Auf der Switch-Listenseite folgt Drag & Drop in site-spezifischen Ansichten jetzt den Gruppengrenzen: Gruppen können umsortiert werden, und Switches können nur innerhalb ihrer eigenen Gruppe umsortiert werden. Der Abschnitt "Ungruppiert" bleibt fest am Ende. In **Alle Standorte** bleibt das Sortierverhalten unverändert.

### Favoriten-Switches

Klicke auf das **Herz-Symbol** auf einer Switch-Karte, um den Switch als Favorit zu markieren. Favorisierte Switches erscheinen oben in der Liste mit einem ausgefüllten Herz-Symbol und sind so leicht auffindbar. Favoriten werden pro Benutzer gespeichert und bleiben über Sitzungen hinweg bestehen.

### Switches drucken

Du kannst Switch-Port-Grids für Beschriftung oder Dokumentation ausdrucken.

**Einzelner Switch:** Fahre mit der Maus über eine Switch-Karte in der Liste und klicke auf das Drucker-Symbol (amber).

**Mehrere Switches:** Klicke auf das Drucker-Symbol in der Toolbar, um den Druck-Picker zu öffnen. Wähle Switches über Checkboxen aus (bei Ansicht aller Standorte nach Site gruppiert) und klicke "Ausgewählte drucken". Bei aktiven Filtern werden nur gefilterte Switches angezeigt.

Die Druckseite öffnet sich in einem neuen Tab und zeigt jeden Switch mit seinem Port-Grid auf weißem Hintergrund. Access-Ports sind mit ihrer VLAN-Farbe eingefärbt. Trunk-Ports sind mit einem schwarzen Punkt markiert. Eine kompakte VLAN-Legende unter jedem Switch zeigt die verwendeten VLANs.

Klicke **Drucken** um den Druckdialog des Browsers zu öffnen, oder nutze **Strg+P**. Die Ausgabe ist für A4-Querformat formatiert, jeder Switch auf einer eigenen Seite.

Der Switch-Port-Druck nutzt jetzt ein dichtes Single-Line-/kompaktes Querformat-Layout mit physisch geordneter Port-Reihenfolge, um Abschneiden bei Switches mit hoher Portanzahl zu vermeiden und das vollständige Grid sichtbar zu halten. Im kompakten Druck zeigen Access-Ports VLAN-ID + VLAN-Farbe, und Trunk-Ports nutzen einen **`T`**-Marker. Die VLAN-Legende zeigt weiterhin VLAN-ID, Name und Farbe. Falls der Browser Skalierungsoptionen anbietet, drucke mit **Tatsächliche Größe**.

### Öffentlicher QR-Zugang

Erzeuge einen QR-Code für jeden Switch, der zu einer öffentlichen, schreibgeschützten Mobilansicht führt — kein Login nötig. Ideal für LAN-Partys oder Events, bei denen nicht-technische Helfer die Portbelegung sehen müssen.

**QR-Code erzeugen:** Öffne eine Switch-Detailseite und klicke auf das **QR-Code-Symbol** in der Aktionsleiste oben rechts. Ein Drawer öffnet sich, in dem du:
- **Öffentlichen Link erstellen** — erzeugt einen einzigartigen 32-Zeichen-Token
- **Link kopieren** — kopiert die öffentliche URL in die Zwischenablage
- **SVG / PNG herunterladen** — lädt den QR-Code als Bilddatei herunter
- **Sticker drucken** — öffnet eine druckoptimierte Sticker-Seite (Einzel-Sticker-Druck unterstützt)
- **Token widerrufen** — macht den QR-Code sofort ungültig

**Viewer:** Ein Viewer sieht den vorhandenen, gültigen QR-Code eines Switches oder Patchpanels und kann den Link kopieren, SVG oder PNG herunterladen oder den Code mit einer externen Handy-Kamera scannen (es gibt keinen eingebauten Kamera-Scanner). Existiert kein gültiger Link (fehlend oder widerrufen), erscheint ein neutraler Hinweis. Viewer können Links nicht erstellen, neu erzeugen oder widerrufen; diese Bedienelemente sind Admins vorbehalten. Die öffentlichen URLs (`/p/<token>`, `/p/pp/<token>`) bleiben gleich, und Patchpanel-Links sind weiterhin nicht verfügbar, solange das Patchpanel-Modul deaktiviert ist.

**Sammel-QR-Druck:** Klicke in der Switches-Übersicht auf das **QR-Code-Symbol** in der Toolbar. Wähle Switches über Checkboxen aus und klicke "Sticker drucken". Tokens werden automatisch für Switches erstellt, die noch keinen haben. Die Druckseite zeigt ein 3-Spalten-Sticker-Raster mit QR-Code, Switch-Name, Modell und Standort.

Die Sticker-Ausgabe ist clean/unbranded und nutzt ein festes Layout mit **70 × 37 mm** in einem **3 × 8 Raster auf A4**. Die Druckvorschau bildet dieses feste Layout ab, sodass Vorschau und Ausdruck konsistent sind.

**Öffentliche Mobilansicht:** Beim Scannen des QR-Codes erscheint eine mobilfreundliche Seite mit:
- Switch-Name, Modell und Standort
- Alle Ports mit ihrer VLAN-Zuordnung und Zweck
- Für Ports, die zu einer LAG gehören: ein LAG-Badge und der vollständige LAG-Gruppenname auf den öffentlichen/shared Port-Karten
- Filter-Chips zur Anzeige bestimmter VLANs (z.B. Gaming, Server, Sleeping)
- Ein LAG-Filter-Chip, um nur Ports einer LAG-Gruppe zu zeigen
- Stabile, konsistente Farben für LAG-Badges
- Portliste in fester Standardreihenfolge: RJ45 → SFP → SFP+ → QSFP → Management → Konsole, danach nach Unit und Index; Uplink-, Tagged-VLAN- und Deaktiviert-Badges verschieben einen Port nicht innerhalb der Liste, und die Filter funktionieren wie bisher. Bei aktivem LAG-Filter wird zuerst nach LAG-Name gruppiert und danach nach Typ, Unit und Index sortiert. Das physische Port-Raster behält das Template-Layout des Switches
- Klare "Nur Technik — nicht benutzen" Warnungen für Infrastruktur-Ports
- Auf Smartphones: die schreibgeschützte Portübersicht horizontal über der Portliste, die unverändert bleibt; auf Desktop zusätzlich die visuelle Port-Grid-Darstellung. Bestehende öffentliche URLs bleiben unverändert, und die Übersicht fügt keine Daten und keine Token-Änderungen hinzu

Die öffentliche Ansicht erfordert keinen Login, zeigt keine sensiblen Daten (keine Management-IPs, Seriennummern oder interne IDs) und ist mit `noindex` markiert, um Suchmaschinen-Indexierung zu verhindern. LAG-Interna (Mitglieder, Zuordnungen und Remote-Link-Details) werden dort nicht offengelegt.

**Helfer-Nutzung (Port-Klassifikation):** Jeder Port kann explizit für die öffentliche Helfer-Ansicht klassifiziert werden. Öffne das Seitenpanel eines Ports und scrolle zum Abschnitt "Öffentliche Helfer-Ansicht":
- **Helfer-Ansicht Rolle** — wähle zwischen Automatisch, Teilnehmer, Telefon + PC, Access Point, Drucker, Orga oder Uplink (Nur Technik)
- **Eigenes Label** — überschreibt das Standard-Rollen-Label (z.B. "VIP-Bereich" statt "Orga")
- **In Helfer-Portliste anzeigen** — deaktivieren, um den Port aus der Helfer-Portliste auszublenden (im Desktop-Grid bleibt er sichtbar)

Bei "Automatisch" wird der Port per Legacy-Inferenz klassifiziert: Uplinks → Nur Technik, Trunk-Ports → Spezialgerät, Access-Ports → Teilnehmer.

Die Helfer-Rolle kann auch per Bulk-Editor auf mehrere Ports gleichzeitig gesetzt werden.

## Patch Panels (Optional)

Patch Panels sind optional und standardmäßig **deaktiviert**. Aktiviere sie in den **Einstellungen**.

![Patch-Panels-Einstellungsschalter](/images/screenshot-patch-panels-settings-toggle.png)

Wenn aktiviert, unterstützen Patch Panels sowohl standortbezogene Ansichten als auch eine Liste über **Alle Standorte**.

![Patch-Panels-Liste](/images/screenshot-patch-panels-list.png)

Die Patch-Panel-Liste bietet außerdem **Alle drucken** für die aktuell gefilterte Ergebnisliste.

Du kannst eigenständige Patch Panels mit unveränderlichen numerischen Ports erstellen: **12**, **24** oder **48**. Jede Nummer ist genau ein physischer Patch-Panel-Port. Pro Port kannst du optional die Remote-/Enddosen-Seite (**L/R**) setzen und speichern:

- Outlet-Nummer
- Standort
- Getestet-Status

![Patch-Panel-Detail](/images/screenshot-patch-panels-detail.png)

Jedes Patch Panel kann außerdem einen signierten/zufälligen öffentlichen **Read-only-Link** haben. In der Panel-Detailansicht können angemeldete Benutzer den Link **erstellen**, **kopieren** und **widerrufen**.

Die öffentliche Seite zeigt nur Patch-Panel-Informationen: Panel-Daten sowie pro Port Portnummer, Outlet-Nummer, Standort, optionalen L/R-Remote-Endpunkt und Getestet-Status. Bearbeitung ist dort nicht möglich; außerdem gibt es keine App-Navigation und keine Suche.

Der Patch-Panel-Druck nutzt ein kompaktes Layout mit genau einem Eintrag pro Portnummer und enthält Status, Outlet-Nummer, Standort sowie optionale L/R-Metadaten. Die visuellen Statusfarben bleiben erhalten.

Beim Bearbeiten einer Buchse wählst du die Seite über die sichtbaren Buttons **L** (grün) und **R** (blau) statt über ein Dropdown. Es kann nur eine Seite gewählt werden. Klicke den gewählten Button erneut, um die Auswahl aufzuheben (weder L noch R gewählt bedeutet keine Seite); dabei wird nur die Seite geändert, die übrigen Buchsenfelder bleiben unverändert. Im Formular steht der Hinweis „Erneut klicken, um die Auswahl aufzuheben.“

V1 ist nur standalone: Patch Panels sind nicht mit Switches oder Topologie verknüpft.

Wenn du die Funktion später wieder deaktivierst, bleiben die Patch-Panel-Daten erhalten, werden aber ausgeblendet, bis die Funktion wieder aktiviert wird. Öffentliche Patch-Panel-Links sind während der Deaktivierung nicht verfügbar.

## LAG-Gruppen (Link Aggregation)

### Was sie sind

LAG (Link Aggregation Group) kombiniert mehrere physische Ports zu einer einzigen logischen Verbindung für erhöhte Bandbreite und Redundanz. Bei LACP (Link Aggregation Control Protocol) Setups müssen beide Seiten einer Verbindung mit übereinstimmenden LAG-Gruppen konfiguriert sein.

![Port-Raster mit LAG-Streifen](/images/screenshot-lag-portgrid.png)

LAG-Ports werden visuell durch ein **diagonales Streifenmuster** als Overlay gekennzeichnet. Beim Hovern über einen LAG-Port zeigt ein Tooltip den LAG-Namen, die Port-Anzahl und das Remote-Gerät.

### LAG erstellen

1. Navigiere zu einer Switch-Detailseite
2. **Strg+Klick** auf zwei oder mehr Ports zur Mehrfachauswahl
3. Klicke auf die Schaltfläche **LAG erstellen** in der Auswahlleiste
4. Fülle die LAG-Details aus:
   - **Name** (erforderlich) -- z.B. "Uplink-Core"
   - **Beschreibung** -- optionale Notizen
   - **Remote-Gerät** -- wähle den Verbindungsmodus:
     - **Keines** -- kein Remote-Gerät
     - **Switch** -- wähle einen anderen Switch aus der Datenbank; ermöglicht Port-Zuordnung
     - **Freitext** -- gib einen Gerätenamen manuell ein
5. **Port-Zuordnung** -- wenn ein Remote-Gerät gesetzt ist, ordne jeden lokalen Port seinem entsprechenden Remote-Port zu
6. Klicke auf **Erstellen**

Beim Erstellen einer LAG mit einem Remote-Switch wird automatisch eine **Spiegel-LAG auf dem Remote-Switch** mit umgekehrter Port-Zuordnung erstellt.

::: tip
Die Erstellen-Schaltfläche ist deaktiviert mit einem Inline-Hinweis, wenn weniger als 2 Ports ausgewählt sind oder wenn ein ausgewählter Port bereits in einer anderen LAG ist.
:::

### Port-Zuordnung

Bei der Konfiguration einer LAG mit einem Remote-Switch zeigt das Seitenpanel eine Zuordnungstabelle:

| Lokaler Port | | Remote-Port |
|---|---|---|
| Gi1/0/1 | → | Dropdown mit Remote-Ports |
| Gi1/0/2 | → | Dropdown mit Remote-Ports |

Bei Freitext-Remote-Geräten ersetzen Texteingabefelder die Dropdowns.

**Konflikterkennung:**
- Remote-Ports, die bereits in einer anderen LAG auf dem Remote-Switch sind, werden **blockiert** (rote Warnung)
- Remote-Ports mit bestehenden Verbindungen zeigen eine **gelbe Warnung** mit der aktuellen Verbindung; nach Bestätigung kann trotzdem gespeichert werden

Konfliktinfos für Mitgliedsports behalten nach Synchronisierung lesbare Peer-Switch-Namen (kein durch Sync verursachtes `Unknown`).

### LAG bearbeiten

Klicke auf einen LAG-Chip in der Legende unterhalb des Port-Rasters, um das Bearbeitungs-Seitenpanel zu öffnen. Du kannst Mitglieder, Namen, Beschreibung, Remote-Gerät, Port-Zuordnung und VLAN-Konfiguration bearbeiten. Änderungen an Ports, Remote-Gerät oder Port-Zuordnung werden beim Speichern sowohl auf die lokale als auch auf die Spiegel-LAG angewendet.

### LAG duplizieren

Mit **Duplizieren** erstellst du eine mitgliedslose Kopie einer LAG. Die Kopie startet ohne Mitgliedsports und übernimmt keine physischen Verbindungen. Während des Duplizierens kannst du einen Remote-Switch und Remote-Zuordnungen auswählen; Remote-Abschnitte, Mapping-Zeilen und Konfliktwarnungen bleiben beim Konfigurieren sichtbar. Der ausgewählte Mitgliedsstatus wird gemeinsam auf alle ausgewählten lokalen und Remote-Mitglieder angewendet.

### Port-Konfiguration kopieren

Mit **Konfiguration kopieren** füllst du Felder aus einem anderen Port desselben Switches vor (über das **Kopieren/Duplizieren**-Symbol und die Quell-Auswahl). Du kannst die Quellliste per Suche filtern, die Werte prüfen und dann mit **Speichern** übernehmen. Das Prefill enthält auch Werte aus eigenen/Helfer-Feldern sowie manuelle/Freitext-Peer-Werte (eigener Gerätename und Peer-Port). Echte Switch-Links, IP-/Allocation-Links und LAG-Mitgliedschaften werden niemals kopiert. **Zurücksetzen** ist separat und wird durch das Prefill nicht ausgelöst. Ist das Ziel eine LAG, ist der Vorgang eingeschränkt, um Konflikte zwischen LAG-Mitgliedern zu verhindern.

### LAG löschen

Klicke auf den **X**-Button auf einem LAG-Chip in der Legende. Der Bestätigungsdialog zeigt:
- Welche lokalen Ports freigegeben werden
- Eine optionale Aktion zum Zurücksetzen freigegebener Mitgliedsports (löscht Mitgliedsport-Konfiguration und Verbindungen)
- Standardmäßig, dass die Remote-LAG erhalten bleibt
- Eine optionale Auswahl, um die entfernte Spiegel-LAG ebenfalls ausdrücklich zu löschen

### LAG-Legende

![LAG-Hover-Hervorhebung](/images/screenshot-lag-highlight.png)

Die LAG-Legende ist Teil der Legenden-Card unterhalb des Port-Rasters. Jede LAG-Gruppe wird als interaktiver Chip mit LAG-Name, Port-Anzahl und Remote-Gerät angezeigt.

Bei synchronisierten LAGs bleibt der Ziel-Switch-Name auf dem LAG-Chip in der Legende sichtbar.

- **Hover** über einen LAG-Chip hebt dessen Mitgliedsports hervor (Nicht-Mitglieder werden abgedunkelt)
- **Klick** auf einen Chip zum Bearbeiten der LAG
- **X-Button** zum Löschen der LAG
- Bei mehr als 3 LAGs wird ein **Alle anzeigen (N)** Toggle eingeblendet, der die vollständige Liste aufklappt

### LAG-Port-Synchronisierung

Beim Bearbeiten eines Ports, der zu einer LAG gehört, werden folgende Einstellungen automatisch mit allen anderen LAG-Mitgliedsports synchronisiert:

| Synchronisiert | Individuell |
|----------------|-------------|
| VLAN-Konfiguration (Native, Tagged, Access, Port-Modus) | Beschreibung |
| Geschwindigkeit | MAC-Adresse |
| Status | Verbundener Port (anderer physischer Port am selben Gerät) |
| Eigene/Helfer-Felder | |
| Verbundenes Gerät | |

Es werden nur die gemeinsamen Einstellungen synchronisiert, die du in diesem Speichervorgang tatsächlich geändert hast; bearbeitest du nur Beschreibung oder MAC-Adresse, wird kein anderes LAG-Mitglied angefasst, und unveränderte Verbindungsdetails werden nicht auf die anderen Mitglieder kopiert.

Bei manuellen/Freitext-Verbindungen wird das Paar aus Gerätename + Peer-Port identisch auf alle LAG-Mitgliedsports synchronisiert. Danach kannst du den gemeinsamen Gerätenamen bearbeiten; die Änderung wird auf die gesamte LAG übertragen.

### LAG im Port-Seitenpanel

Beim Anzeigen eines LAG-Ports im Seitenpanel zeigt ein **LAG-Gruppe**-Feld den LAG-Namen und einen **Aus LAG entfernen**-Button. Wenn das Entfernen des Ports weniger als 2 Mitglieder übrig lassen würde, wird die gesamte LAG gelöscht.

## Netzwerk-Topologie

### Übersicht

Die Topologie-Seite bietet eine interaktive, standortbezogene Graphen-Visualisierung Ihrer Switch-zu-Switch-Verbindungen. Sie zeigt, wie Switches über Port-Links verbunden sind und hilft dabei, die physische Netzwerkstruktur auf einen Blick zu verstehen.

![Topologie-Ansicht](/images/screenshot-topology.png)

Navigieren Sie zu **Topologie** in der Seitenleiste (nur sichtbar, wenn ein bestimmter Standort ausgewählt ist — nicht in der "Alle Standorte"-Ansicht).

### Graph-Layout

Switches werden hierarchisch nach ihrer Rolle angeordnet:

- **Core**-Switches erscheinen oben (größte Karten)
- **Distribution**-Switches in der Mitte
- **Access** und andere Switches unten

Der Graph passt sich beim Laden automatisch an den verfügbaren Canvas an. Sie können per **Drag** auf dem Canvas schwenken, per **Scrollrad** zoomen und einzelne Nodes per **Drag** neu positionieren. Verschobene Nodes werden gespeichert und beim nächsten Besuch wiederhergestellt.

### Verbindungstypen

Verbindungen zwischen Switches werden visuell unterschieden:

| Typ | Darstellung | Beschreibung |
|-----|-------------|--------------|
| **Link** | Dünne durchgezogene Linie | Einzelne Port-Verbindung |
| **Trunk** | Gestrichelte Linie | Verbindung mit mehreren VLANs |
| **LAG** | Dicke durchgezogene Linie (blaugrau) | Link Aggregation Group |

Die Legende am unteren Rand des Canvas erklärt alle visuellen Indikatoren.

### Detail-Panel

Klicken Sie auf einen Switch-Node, um das Detail-Panel zu öffnen. Es zeigt:

- Switch-Name, Rolle, Hersteller und Modell
- Standort und Management-IP
- Port-Statistiken (aktiv / inaktiv / deaktiviert)
- Alle Verbindungen gruppiert nach Ziel-Switch, mit Port-Zuordnungen und VLANs

![Topologie Detail-Panel](/images/screenshot-topology-detail.png)

Klicken Sie auf **Switch öffnen** am unteren Rand des Panels, um zur vollständigen Switch-Detailseite zu navigieren.

### Toolbar

Die schwebende Toolbar oben links bietet:

- **+/−** Vergrößern/Verkleinern
- **Einpassen** Ansicht zurücksetzen, um alle Nodes einzupassen
- **Zurücksetzen** Gespeicherte Positionen löschen und Layout neu berechnen
- **Exportieren** Aktuelle Ansicht als PNG-Bild herunterladen

### Gespeicherte Positionen

Wenn Sie einen Node an eine neue Position ziehen, werden alle Node-Positionen automatisch gespeichert. Beim nächsten Seitenaufruf wird das Layout wiederhergestellt. Positionen werden pro Switch (über dessen ID, nicht über den im Graphen angezeigten Namen) gespeichert; zwei Switches, deren Namen im Graphen gleich aussehen, weil die Beschriftung gekürzt wird, behalten daher bei aufeinanderfolgenden Verschiebungen und beim Neuladen ihre eigenen Positionen. Verwenden Sie den **Zurücksetzen**-Button, um gespeicherte Positionen zu löschen und zum automatischen hierarchischen Layout zurückzukehren.

## VLANs

### VLANs erstellen

![VLAN-Liste](/images/screenshot-vlans.png)

Navigiere zu **VLANs** in der Seitenleiste und klicke auf **Erstellen**.

Felder:

- **VLAN-ID** (erforderlich) -- Ganzzahl von 1 bis 4094
- **Name** (erforderlich) -- beschreibender Name, z.B. "Gast-WiFi"
- **Beschreibung** -- optional
- **Status** -- Aktiv oder Inaktiv
- **Routing-Gerät** -- welcher Router/L3-Switch dieses VLAN verarbeitet
- **Farbe** (erforderlich) -- Hex-Farbcode; eine eindeutige Farbe wird automatisch vorgeschlagen, um Duplikate zu vermeiden

### Farbsystem

Jedes VLAN hat eine eindeutige Farbe, die in den Port-Visualisierungen aller Switches angezeigt wird. So lässt sich visuell schnell erkennen, welchem VLAN ein Port zugeordnet ist. Der Farbwähler enthält sowohl eine visuelle Auswahl als auch ein Hex-Eingabefeld.

### VLAN-Detail-Sidepanel

Klicke auf ein VLAN in der Liste, um ein Detail-Sidepanel auf der rechten Seite zu öffnen. Das ausgewählte VLAN wird in der Liste hervorgehoben, was eine klare Master-Detail-Beziehung schafft. Das Sidepanel zeigt:

- Status- und Farb-Badges
- Routing-Gerät
- Beschreibung
- Verknüpfte Subnetze mit Links

![VLAN-Detail-Sidepanel](/images/screenshot-vlans-detail.png)

### Bearbeiten und Löschen

Im Sidepanel klicke auf das **Bearbeiten-Symbol**, um in den Bearbeitungsmodus zu wechseln. Klicke auf das **Papierkorb-Symbol**, um das VLAN zu löschen. Du kannst auch eine vollständige Detailseite für jedes VLAN mit zusätzlichen Informationen aufrufen.

## Subnetze & IP-Verwaltung

### Subnetze erstellen

![Subnetz-Liste](/images/screenshot-networks.png)

Navigiere zu **Subnetze** in der Seitenleiste und klicke auf **Erstellen**. Die Subnetz-Liste unterstützt Sortierung nach Name, Subnetz (numerisch korrekt) und Gateway. Such-, Filter- und Sortierzustand wird in der URL und über Sessions hinweg via localStorage gespeichert.

**Klick-zum-Kopieren**: Auf der Subnetz-Detailseite kannst du auf jede IP-Adresse, Subnetz, Gateway oder Maske klicken um den Wert in die Zwischenablage zu kopieren. Eine Bestätigung erscheint als Toast unten rechts. Dies funktioniert auf allen Detailseiten (Subnetze, Switches, Subnetz-Rechner, Topologie-Panel).

Felder:

- **Name** (erforderlich) -- z.B. "Server-LAN"
- **Subnetz** (erforderlich) -- CIDR-Notation, z.B. `10.0.1.0/24`
- **Gateway** -- z.B. `10.0.1.1`
- **DNS-Server** -- kommagetrennte Liste, z.B. `8.8.8.8, 8.8.4.4`
- **VLAN** -- dieses Subnetz mit einem VLAN aus dem Dropdown verknüpfen
- **Beschreibung** -- optional

**Eindeutigkeit:** Ein Subnetz (verglichen über das kanonische CIDR, `10.0.0.5/24` entspricht `10.0.0.0/24`) darf pro Standort und VLAN nur einmal existieren; Subnetze ohne VLAN teilen sich pro Standort einen „ungetaggten" Bereich. Dasselbe Subnetz darf in einem anderen Standort, einem anderen VLAN oder getaggt vs. ungetaggt erneut verwendet werden, und unterschiedliche überlappende Subnetze sind erlaubt. Eine IP-Adresse ist nur innerhalb ihres eigenen Subnetzes eindeutig. Konflikte werden mit einem 409-Fehler abgelehnt; bestehende Duplikate bleiben erhalten. Das Löschen eines VLANs wird abgelehnt (nichts ändert sich), wenn das Entfernen des Tags ein solches Duplikat erzeugen würde.

### Subnetz-Detail & IP-Übersicht

Die Subnetz-Detailseite zeigt Subnetz-Statistiken (Subnetz, Gateway, Maske, Hosts, Zugewiesene Anzahl, verknüpftes VLAN) in einer kompakten Info-Leiste oben. Klicke auf die Info-Leiste, um zusätzliche Details aufzuklappen (Netzwerkadresse, Broadcast, DNS-Server, Beschreibung) -- dasselbe Muster wie auf der Switch-Detailseite. Ein Auslastungsbalken darunter visualisiert zugewiesene, DHCP-, reservierte und freie Adressbereiche. Zum Bearbeiten des Subnetzes klicke auf das **Stift-Symbol** oben rechts -- dies öffnet ein Sidepanel.

Feature (Minor-Release): Im Subnetz-Bearbeitungs-Sidepanel kannst du mit **Von Dashboard-Auslastung ausschließen** ein Subnetz in der Inventarisierung belassen, aber aus dem Dashboard-Widget zur IP-Auslastung und aus den High-Usage-Warnungen ausblenden. Subnetz-Anzahl, Favoriten und die Auslastung im Subnetz-Detail bleiben unverändert.

![Subnetz-Detail mit IP-Übersicht](/images/screenshot-network-detail.png)

Unter der Info-Leiste zeigt die **IP-Übersicht** alle Einträge in einer einheitlichen, sortierten Liste:

- **Feste Zeilen** (Netzwerkadresse, Gateway, Broadcast) -- in gedämpftem Stil dargestellt
- **IP-Zuweisungen** -- einzelne Host-Einträge mit Hostname, Gerätetyp-Badge, Status-Badge und optionaler MAC-Adresse / Beschreibung
- **IP-Bereiche** -- DHCP-, statische oder reservierte Blöcke mit farbcodiertem linken Rand und IP-Anzahl

**Klick auf eine Zuweisung oder einen Bereich** öffnet das entsprechende Bearbeiten-Sidepanel. Die ausgewählte Zeile wird hervorgehoben, um die Master-Detail-Beziehung zu zeigen. Hover-Aktionen (Bearbeiten/Löschen-Buttons) erscheinen rechts in jeder Zeile.

**Adress-Karte:** Die beiden Buttons neben **Hinzufügen** wechseln zwischen der Liste und einer Karte mit einer Kachel pro Adresse, in den Farben des Auslastungsbalkens. `N`, `G` und `B` markieren Netzwerk-, Gateway- und Broadcast-Adresse. Zeige auf eine Kachel, um Adresse, Hostname, Gerätetyp, Status, MAC-Adresse und Beschreibung zu sehen. Ein Klick auf eine zugewiesene Kachel öffnet den Eintrag, ein Klick auf eine freie oder reservierte legt eine Zuweisung dafür an; DHCP-Adressen lassen sich nicht zuweisen. Auf Touch-Geräten öffnet Antippen den Eintrag direkt. Mit der Tastatur wechselst du per Pfeiltasten zwischen den Kacheln. Subnetze größer als /24 werden in /24-Blöcken gezeigt; ab /16 gibt es nur die Liste.

### IP-Zuweisungen

Klicke auf **Hinzufügen**, um das Hinzufügen/Bearbeiten-Sidepanel zu öffnen. Es schlägt die nächste freie Adresse vor: zuerst aus einem statischen Bereich, sonst außerhalb aller Bereiche, und nie das Gateway. Du kannst sie ändern. Jede Zuweisung erfasst:

- **IP-Adresse** (erforderlich)
- **Hostname** -- wird als primäre Kennung in der IP-Übersicht angezeigt
- **Gerätetyp** -- Server, Switch, Router, Firewall, Drucker, Telefon, AP, Kamera oder Sonstige (als Badge dargestellt)
- **Status** -- Aktiv, Reserviert oder Inaktiv
- **MAC-Adresse** -- als sekundäre Info in der Zeile angezeigt
- **Beschreibung** -- als sekundäre Info in der Zeile angezeigt

Admins verwalten Kategorien unter **Einstellungen → Kategorien**. Änderungen gelten für alle Standorte und werden sofort gespeichert. Die neun integrierten Kategorien bleiben übersetzt und können weder umbenannt noch gelöscht werden. Beim Deaktivieren stehen sie für neue Zuweisungen nicht mehr zur Auswahl; bestehende Zuweisungen bleiben unverändert. Eigene Kategorien lassen sich hinzufügen, umbenennen, aktivieren oder deaktivieren. Eine eigene Kategorie kann nur gelöscht werden, wenn sie von keiner IP-Zuweisung verwendet wird; verwendete Kategorien zeigen ihre Anzahl und können stattdessen deaktiviert werden. Inaktive eigene Kategorien und ältere unbekannte Werte bleiben bei bestehenden Zuweisungen und in Filtern sichtbar. Eigene Namen werden genau wie eingegeben angezeigt und nicht übersetzt. Diese Kategorien beschreiben ausschließlich IP-Zuweisungen; sie klassifizieren keine Switches oder anderen Inventarobjekte.

### IP-Bereiche

IP-Bereiche kennzeichnen Adressblöcke für bestimmte Zwecke:

- **DHCP** -- dynamisch vergebene Adressen (blauer Indikator)
- **Statisch** -- manuell zugewiesene Adressen (grüner Indikator)
- **Reserviert** -- für Infrastruktur zurückgehaltene Adressen (gelber Indikator)

Jeder Bereich hat eine Start-IP, End-IP, einen Typ und eine optionale Beschreibung. Die IP-Anzahl wird inline angezeigt.

### Spezielle Subnetze (/31 und /32)

ezSWM behandelt IPv4-Sondersubnetze gemäß ihren RFCs:

- **/31 (Point-to-Point, RFC 3021)** -- Beide Adressen sind nutzbare Endpunkte. Die Detailseite zeigt "Endpunkt A" und "Endpunkt B" statt "Netzwerk" und "Broadcast", mit einem "Point-to-Point"-Badge. DHCP-Bereiche können für /31-Netze nicht erstellt werden.
- **/32 (Host Route)** -- Einzelne Host-Adresse. Die Detailseite zeigt "Host-Adresse" mit einem "Host Route"-Badge. Keine Broadcast-Zeile wird angezeigt. DHCP-Bereiche können für /32-Netze nicht erstellt werden.

Der Subnetz-Rechner verwendet dieselben Labels und Badges.

### IPv6-Subnetze

Trage im Feld Subnetz ein IPv6-Präfix wie `2001:db8:10::/64` ein, um ein IPv6-Subnetz anzulegen. Ein IPv4- und ein IPv6-Subnetz können sich ein VLAN teilen. ezSWM speichert Präfixe und Adressen in der Kurzform; aus `2001:DB8:10:0::5/64` wird `2001:db8:10::/64`.

Jede Adresse trägst du von Hand ein, auf der Subnetz-Seite oder unter **IP-Adressen**, nachdem du das IPv6-Subnetz gewählt hast. Hostname, Gerätetyp, Status, MAC-Adresse und Beschreibung lassen sich später ändern. Präfix und VLAN eines Subnetzes sowie Adresse und Subnetz eines Eintrags nicht: Lösche den Eintrag und lege ihn neu an.

Für IPv6 nicht verfügbar: Gateway und DNS-Server, IP-Bereiche, Vorschläge für freie Adressen, Auslastung, Adress-Karte, Subnetz-Rechner, die Verknüpfung einer Adresse mit einem Switch-Port und das Rückgängigmachen über das Aktivitätsprotokoll. Das Dashboard zählt IPv6-Subnetze und -Adressen mit, lässt sie aber bei der Auslastung weg.

### Auslastungsverfolgung

Der Auslastungsbalken oben auf der Subnetz-Detailseite visualisiert die Adressraum-Nutzung. Die Legende zeigt Zugewiesene, DHCP, Reservierte und Freie Anzahlen.

## IP-Adressen (site-übergreifend)

Die Seite **IP-Adressen** in der Seitenleiste zeigt eine flache, tabellarische Übersicht aller IP-Zuweisungen über alle Subnetze der aktuellen Site (bzw. aller Sites im „Alle Standorte"-Modus). Praktisch, wenn du eine IP scannen, filtern oder nachschlagen willst, ohne erst in ein bestimmtes Subnetz zu navigieren.

**Spalten:** IP · Hostname · MAC · Subnetz (Name + CIDR) · VLAN (farbiges Badge) · Gerätetyp · Status. Im „Alle Standorte"-Modus kommt zusätzlich eine Standort-Spalte hinzu.

**Filter & Sortierung:** ein Suchfeld matched IP / Hostname / MAC, dazu separate Dropdowns für VLAN, Status und Gerätetyp. Der Filter-Zustand wird in der URL und sessionsübergreifend via localStorage gespeichert. Ein Klick auf den IP-Spaltenkopf sortiert numerisch (`.10` kommt also nach `.9`, nicht nach `.1`). Der Tabellen-Body scrollt intern — Seiten-Header, Filter-Leiste und Spaltenköpfe bleiben sichtbar, auf Desktop und Mobile.

**Zeilen-Klick → Bearbeiten:** ein Klick auf eine Zeile öffnet das Bearbeiten-Sidepanel. Löschen sitzt im Header des Sidepanels — so muss die Tabelle nicht mit Action-Buttons pro Zeile vollgestopft werden.

**IP in ein anderes Subnetz verschieben:** Bearbeite die IP-Adresse und speichere. Wenn die neue Adresse zu einem anderen Subnetz derselben Site gehört, fragt ezSWM nach Bestätigung und zeigt alte/neue IP, Subnetz und VLAN vor dem Speichern an. Wenn mehrere Subnetze passen, wählst du das Ziel-Subnetz explizit aus.

**IP anlegen:** Klick auf **IP-Adresse hinzufügen**. Sobald du eine gültige IP eintippst, wählt das **Subnetz**-Dropdown automatisch das Subnetz, dessen CIDR sie enthält — kein manuelles Picken nötig. Du kannst die Auswahl jederzeit überschreiben (sinnvoll im „Alle Standorte"-Modus, wenn sich Bereiche über mehrere Sites überlappen). Das zum Subnetz gehörende VLAN wird daneben read-only angezeigt.

**DHCP-Range-Schutz:** Wenn die IP, die du anlegen oder per Bearbeiten dorthin verschieben willst, in eine bestehende DHCP-Range fällt, lehnt das Formular sie mit einer klaren Meldung ab: *IP x.x.x.x is inside a DHCP dynamic range (start – end). Static IPs cannot be assigned within dynamic DHCP ranges.* Das gilt sowohl beim **Anlegen** als auch beim **Bearbeiten**, sodass du eine statische Zuweisung nicht versehentlich durch eine IP-Änderung in den DHCP-Bereich rutschen lassen kannst.

## Globale Suche

Drücke **/** oder klicke auf die Suchleiste in der Kopfleiste, um die globale Suche zu öffnen. Sie durchsucht:

- Switches (nach Name, Standort, Management-IP, Modell, Hersteller, Tags)
- VLANs (nach Name, VLAN-ID)
- Subnetze (nach Name, CIDR)
- IP-Zuweisungen (nach IP, Hostname)
- IP-Bereiche (nach Start-/End-IP, Typ, Subnetz-Name)
- Layout-Templates (nach Name)
- LAG-Gruppen (nach Name, Beschreibung, Remote-Gerät)
- Patch Panels (nach Panel-Name, Buchsen-Standort und Outlet-Nummer; nur wenn Patch Panels aktiviert sind)

Verwende die Pfeiltasten zur Navigation der Ergebnisse und Enter zum Springen zum ausgewählten Element. LAG-Suchergebnisse verlinken direkt zur Switch-Detailseite mit geöffnetem LAG-Bearbeitungs-Seitenpanel.

## Subnetz-Rechner

Navigiere zum **Subnetz-Rechner** in der Seitenleiste. Gib eine beliebige IPv4-Adresse mit CIDR-Präfix ein (z.B. `192.168.1.0/24`) und der Rechner zeigt:

![Subnetz-Rechner](/images/screenshot-subnet-calculator.png)

- Netzwerkadresse und Broadcast-Adresse
- Nutzbarer Host-Bereich (erster und letzter Host)
- Gesamtanzahl der Adressen und nutzbare Hosts
- Subnetzmaske in Punkt-Dezimal- und Binärnotation
- Wildcard-Maske
- CIDR-Notation
- IP-Klasse

Dies ist ein rein clientseitiges Werkzeug — es werden keine Daten gespeichert. Nützlich für schnelle Subnetz-Berechnungen bei der Netzwerkplanung.

## Datenverwaltung

### Export

![Datenverwaltung](/images/screenshot-data-management.png)

Jeder Entitätstyp (Switches, VLANs, Subnetze, IP-Zuweisungen, IP-Bereiche, Layout-Templates) kann einzeln als JSON oder CSV exportiert werden. Der Tab **Backup & Restore** liefert zusätzlich einen einzelnen JSON-Dump aller Tabellen, markiert mit `schema: "sqlite-v1"`, oder `"sqlite-v2"`, sobald es IPv6-Subnetze gibt.

Die API-Exporte pro Entität (`/api/export/:entity`) enthalten nur IPv4 und nennen die Zahl der ausgelassenen IPv6-Einträge im Header `X-Export-Omitted-IPv6`. Die vollständige Kopie mit IPv6 ist das Voll-Backup. IPv6-Zeilen lassen sich nicht über **Import** einlesen.

### Import und vollständige Wiederherstellung

Über den Tab **Import** fügst du neue Einträge aus einer unterstützten CSV- oder JSON-Datei hinzu. Wähle den Entitätstyp, lade bei Bedarf eine Vorlage herunter, lade die Datei hoch und prüfe Vorschau und Validierungsergebnisse. Nur gültige Zeilen werden importiert; vorhandene Einträge werden nicht ersetzt.

Für eine vollständige Wiederherstellung verwende **Backup & Restore** mit einem vollständigen Administrator-Backup. Ein vollständiger Restore ersetzt den aktuellen Datenbestand durch den Backup-Snapshot. Lade deshalb vor dem Restore ein aktuelles Voll-Backup herunter.

### Backup-Format

Backups sind JSON-Dumps der zugrundeliegenden SQLite-Tabellen, ein Array pro Entity, mit einem `schema`-Marker am Anfang: `"sqlite-v1"`, oder `"sqlite-v2"`, sobald es mindestens ein IPv6-Subnetz gibt. Versionen vor 0.50.0 können `sqlite-v2` nicht wiederherstellen. JSON-Spalten (Tags, `configured_vlans`, `tagged_vlans` auf Ports, Template-`units`, Activity-`changes`/`previous_state`) bleiben als JSON-Strings — der Restore-Pfad parsed sie beim Wiedereinspielen.

Das Administrator-Voll-Backup enthält Patch-Panel-Daten (`patchPanels`, `patchPanelSockets`, `patchPanelTokens`). Es enthält Passwort-Hashes und – sofern konfiguriert – das OIDC-Client-Secret in verschlüsselter Form; bewahre die Datei deshalb vertraulich auf. Klartext-OIDC-Client-Secret, OIDC-Verschlüsselungsschlüssel und offene Login-Transaktionen sind nicht enthalten. Die öffentlichen Patch-Panel-Tokenwerte sind nutzbare Zugriffsberechtigungen; veröffentliche die Datei niemals. Einzelne CSV-/JSON-Exporte unter **Export** enthalten nur ausgewählte Entitätstypen und sind keine Voll-Backups für die vollständige Wiederherstellung.

Beim Restore wird ein Backup ohne alle drei Patch-Panel-Schlüssel (älteres Backup) nur akzeptiert, wenn aktuell keine Patch Panels, Sockets oder Tokens existieren; andernfalls wird es vor jeder Änderung abgelehnt – erstelle zuerst ein aktuelles Voll-Backup. Ist einer der drei Schlüssel vorhanden, müssen alle drei als Listen vorhanden sein. Drei leere Listen sind ein bewusster leerer Snapshot und löschen die vorhandenen Patch Panels.

## Einstellungen

### Allgemeine Einstellungen

![Einstellungen](/images/screenshot-settings.png)

Öffne die Einstellungen über das Benutzermenü in der Kopfleiste oder die Seitenleiste. Allgemeine Einstellungen umfassen die anwendungsweite Konfiguration.

In den allgemeinen Einstellungen kannst du die optionale Patch-Panel-Funktion aktivieren oder deaktivieren.

Basis- und optionale Funktionen (Patch Panels, Switch-Gruppen) werden gemeinsam mit einer einzigen **Speichern**-Aktion gespeichert.

Switch-Gruppen werden ebenfalls in den allgemeinen Einstellungen gesteuert (Standard: aktiviert). Beim Deaktivieren wird die Switch-Gruppen-Verwaltung in der UI ausgeblendet und die Gruppen-Endpunkte werden abgeschaltet, ohne bestehende Gruppen oder Mitgliedschaften zu löschen.

![Switch-Gruppen Einstellungsschalter](/images/screenshot-switch-groups-settings-toggle.png)

Das ezSWM-Logo wird auf der Login-Seite und in der Seitenleiste angezeigt, mit hellen und dunklen Varianten passend zum aktiven Theme.

### API-Tokens

Unter **Einstellungen → Konto → API-Tokens** kannst du ein benanntes Token mit optionalem Ablaufdatum erstellen. Kopiere das Secret sofort und blende es anschließend aus. Es lässt sich nicht erneut abrufen; ersetze ein verlorenes Token. Namen sind innerhalb deines Kontos eindeutig und unterscheiden Groß-/Kleinschreibung. Pro Konto sind höchstens zehn Tokens erlaubt. Die Liste zeigt Erstellungs-, Nutzungs- und Ablaufdaten, niemals das Secret. Widerrufe einzelne Tokens oder **Alle widerrufen**, um den Zugriff zu beenden. Lokale und SSO-Konten (OIDC) können im angemeldeten Zustand eigene Tokens erstellen; SSO-Tokens funktionieren nur, solange SSO aktiviert und nutzbar ist.

Sende das Token ausschließlich im Header `Authorization: Bearer <token>` über HTTPS, niemals in einer URL oder einem Cookie. Behandle es wie ein Passwort: nicht teilen, einchecken oder protokollieren. Jede Anfrage verwendet die aktuelle Rolle des Eigentümers; Rollenänderungen gelten sofort und das Löschen des Benutzers löscht seine Tokens. Tokens überstehen eine normale Abmeldung, und ein Token ohne Ablauf bleibt gültig, bis du es manuell widerrufst, außer es greift der automatische SSO-Widerruf (unten) oder die Kontolöschung. **Eine Passwortänderung widerruft Tokens nicht**; widerrufe sie bei Verdacht auf einen Verlust separat.

API-Tokens dürfen keine Konten, Zugangsdaten oder Backups verwalten, Einstellungen ändern, Standorte, Switches oder Kategorien löschen, rohe Aktivitäts-/Dashboard-Verläufe lesen oder die JWT-only-Aktivitäts-Undo-Route (`/api/activity/:id/undo`) nutzen. Ausgewählte Dokumentationsimporte und bereinigte Exporte sind erlaubt. Unterstützte Löschvorgänge für Netzwerke, Zuweisungen, Bereiche, VLANs und LAGs benötigen vor der Bestätigung eine Vorschau mit passendem Impact-Token. Bereits protokollierte Änderungen erhalten eine Token-Zuordnung; nicht jede Änderung wird protokolliert. Tokens sind nicht auf die MCP-Werkzeugliste begrenzt: Andere REST-Dokumentationsoperationen bleiben gemäß Rolle und Token-Richtlinie erreichbar. Das eigenständige MCP-Paket bietet lesende und schreibende Werkzeuge, darunter ein begrenztes, bestätigungspflichtiges `undo_activity` über `/api/activity/mcp/:id/undo`. Die [MCP-Anbindung](./mcp) beschreibt stdio, gehostetes HTTP und Client-Konfigurationen einschließlich der Grenzen des separaten statischen HTTP-Secrets.

**SSO-Tokens und Widerruf:** Änderungen von Gruppen im Identity-Provider sind ezSWM erst beim nächsten validierten SSO-Login bekannt; bis dahin gilt bei jedem Aufruf die gespeicherte Datenbankrolle. Wird ein validierter SSO-Login durch das Gruppen-Mapping abgelehnt, werden die Sitzungen dieses Benutzers ungültig und alle seine API-Tokens dauerhaft gelöscht. Jede gespeicherte Änderung einer sicherheitsrelevanten SSO-Einstellung (Aktivierung/Deaktivierung, Issuer, Client, Secret, Scopes, Gruppen-Claim, Gruppenrichtlinie) löscht dauerhaft **alle** SSO-API-Tokens; ein erneutes Aktivieren von SSO stellt sie nicht wieder her. Kosmetische Änderungen (Anbietername), beobachtete Gruppen und unveränderte Speicherungen widerrufen nichts. Ist SSO nur vorübergehend nicht nutzbar, werden SSO-Tokens ausgesetzt, nicht gelöscht. Lokale Tokens bleiben unberührt.

**Backups und Wiederherstellung:** JSON-Backups und Datenexporte enthalten keine API-Token-Zeilen oder -Hashes. Jede vollständige Wiederherstellung, auch aus einem älteren Backup, widerruft alle vorhandenen API-Tokens; erstelle sie anschließend neu. Diese Backups enthalten weiterhin andere sensible Zugangsdaten und müssen vertraulich bleiben. Direkte Datei-/Datenbankkopien und automatische SQLite-Sicherungen vor Upgrades sind davon zu unterscheiden: Sie enthalten die Datenbank einschließlich Token-Hashes und sind sensibel.

### Kontoeinstellungen

Ändere deinen Anzeigenamen und deine bevorzugte Sprache (Englisch oder Deutsch). Unter **Einstellungen → Konto → Profil** kannst du für dein Konto einen **Startstandort** festlegen oder **Automatisch** wählen, um den zuletzt in diesem Browser mit diesem Konto besuchten Standort zu öffnen. Gibt es noch keinen gespeicherten Besuch oder wurde dieser Standort gelöscht, öffnet ezSWM den ersten Standort nach Namen. Der Browserverlauf ist pro Konto getrennt und ändert die gespeicherte Einstellung nicht. Ein fester Startstandort hat immer Vorrang, auch wenn du einen anderen Standort direkt öffnest. Lokale Konten können hier auch das lokale Passwort ändern. Bei SSO-Konten zeigt die Seite den Hinweis, dass das Passwort vom Identity-Provider verwaltet wird.

### Authentifizierung (OIDC / SSO)

Admins können Benutzern die Anmeldung über einen Standard-OpenID-Connect-Provider ermöglichen (Authorization-Code-Flow mit PKCE, State und Nonce; Signatur, Issuer und Nonce des ID-Tokens werden gegen die JWKS des Providers geprüft). Die Funktion ist provider-unabhängig und wird unter **Einstellungen → Authentifizierung** konfiguriert (nur Admins). Der Provider sollte ID-Tokens asymmetrisch signieren (z. B. RS256); der Provider muss einen unterstützten asymmetrischen Signaturalgorithmus anbieten (z. B. RS256). HS256-ID-Tokens (gemeinsames Secret) werden nicht unterstützt und abgelehnt. Fehlt in der Discovery-Antwort des Providers die Liste der Signaturalgorithmen, nimmt ezSWM aus Kompatibilität mit unvollständiger Discovery RS256 an (der Standard schreibt das Feld vor). Ist die Liste vorhanden, aber fehlerhaft, leer oder enthält nur nicht unterstützte Algorithmen, meldet **Verbindung prüfen** `unsupported_id_token_alg`; Benutzer sehen auf der Login-Seite nur die allgemeine Meldung, dass die Anmeldung nicht verfügbar ist.

**Voraussetzungen**

- `PUBLIC_BASE_URL` auf den kanonischen `https`-Origin von ezSWM setzen und die exakte Callback-URL `<PUBLIC_BASE_URL>/api/auth/oidc/callback` beim Provider registrieren (die Einstellungsseite zeigt sie mit Kopieren-Button).
- Öffentlicher Client (kein Client-Secret): **kein Verschlüsselungsschlüssel nötig.**
- Vertraulicher Client (mit Client-Secret): separaten, eigenen `OIDC_ENCRYPTION_KEY` setzen (32 Bytes, siehe [Installation](./installation.md#oidc-sso-optional); `NUXT_OIDC_ENCRYPTION_KEY` ist das Laufzeit-Äquivalent im Container; kein Fallback auf `JWT_SECRET`). Ein fehlender oder falscher Schlüssel deaktiviert nur das vom Secret abhängige SSO; lokaler Login und lokale Wiederherstellung bleiben unberührt.
- Den Schlüssel **außerhalb** der Backups aufbewahren. Mit exakt demselben Schlüssel stellt ein Restore das gespeicherte Secret wieder her; mit einem anderen Schlüssel gelingt der Restore, aber SSO wird abgeschaltet (das Aktiviert-Flag wird zurückgesetzt) und eine Warnung angezeigt. Der lokale Admin muss das Client-Secret neu eingeben **und** SSO wieder aktivieren. Der lokale Login funktioniert durchgehend.

**Konfigurationsfelder** (in der GUI gespeichert, nicht in Umgebungsvariablen)

- **Aktiviert** – blendet den SSO-Button auf der Login-Seite ein oder aus.
- **Anzeigename des Providers** (optional) – Klartext, getrimmt, maximal 64 Zeichen. Er wird zur Beschriftung des Login-Buttons („Anmelden mit …“); leer = allgemeine Beschriftung. Der Name ist rein kosmetisch: Eine Änderung meldet niemanden ab und macht keine laufenden Logins ungültig.
- **Issuer**, **Client-ID**, **Client-Secret** – das Secret wird nie zurückgegeben oder erneut angezeigt; das Formular zeigt nur, dass eines konfiguriert ist. Leer lassen, um es zu behalten, oder die Entfernen-Option nutzen.
- **Callback-URL** – kopieren und beim Provider registrieren.
- **Scopes** und **Groups-Claim** – der Claim kann ein einfacher Name oder ein Punkt-Pfad sein (z. B. `realm_access.roles`); ein exakter Top-Level-Schlüssel (z. B. ein URL-Claim) hat Vorrang vor der Punkt-Pfad-Auflösung. Zusätzliche Scopes ergänzen und den Provider so konfigurieren, dass er den Groups-Claim liefert.
- **Admin-Gruppen** / **Viewer-Gruppen** – beliebige, exakt verglichene Gruppennamen. Wer in beiden Listen steht, ist Admin.
- **Benutzer ohne passende Gruppe als Viewer zulassen** – Standard **aus**: Benutzer ohne passende Gruppe werden abgelehnt, es wird kein Konto angelegt. **An**: Benutzer, deren Groups-Claim fehlt, leer oder nicht zugeordnet ist, melden sich als Viewer an; ein fehlerhafter oder Overage-Claim wird weiterhin abgelehnt.
- **HTTP-Issuer erlauben** – HTTPS ist die normale und standardmäßige Anforderung, auch für interne Provider oder Provider im privaten Netz (RFC 1918): eine private Adresse ist kein Grund, dies zu aktivieren. Das Kontrollkästchen ist eine bewusste Ausnahme nur für einen kontrollierten, vertrauenswürdigen, isolierten internen Provider oder Lab-Provider; nicht für den Produktivbetrieb im öffentlichen Internet. Es gilt für den sichtbaren Issuer **und** für die vom Provider angekündigten Endpunkte (Authorization, Token, JWKS, UserInfo). HTTP kann Autorisierungscodes, Client-Zugangsdaten und Claims offenlegen und erlaubt es, Discovery-/JWKS-Antworten zu manipulieren. Das JWKS enthält öffentliche Prüfschlüssel, nicht den privaten Signaturschlüssel des Providers. TLS bleibt daher auch im LAN empfohlen. Die Aktivierung zeigt eine Warnung. ezSWM filtert nicht nach Adressbereichen und deaktiviert nie die TLS-Zertifikatsprüfung.

Alle sicherheitsrelevanten Änderungen (Issuer, Client, Secret, Scopes, Mapping, Aktivieren/Deaktivieren) erhöhen die Konfigurationsrevision und machen bestehende SSO-Sitzungen und laufende Logins ungültig.

**Erst speichern, dann prüfen.** **Verbindung prüfen** liest das Discovery-Dokument für die *gespeicherte* Konfiguration. Es ist kein echter Login und gibt keine Secrets preis.

**Gruppen sind kein OIDC-Standardverzeichnis.** ezSWM kann die Gruppen Ihres Providers nicht auflisten. Gruppennamen aus erlaubten, erfolgreichen SSO-Logins erscheinen als *beobachtete Vorschläge* (keine Verzeichnis-API, kein Live-Abruf, kein Push). Vorschläge werden in Echtzeit gegen die noch ungespeicherten Entwurfs-Zuordnungen gefiltert: Hinzufügen blendet aus, Entfernen blendet wieder ein. Das Ausblenden eines zugeordneten Vorschlags löscht die beobachtete Gruppenhistorie nicht; wird die Zuordnung entfernt, erscheint der Vorschlag wieder. Sie können auch eine noch nie beobachtete Gruppe manuell eintragen. Vorschläge gewähren nie von selbst Zugriff.

**Identität und Rollen**

- Benutzer werden über **Issuer + `sub`** identifiziert; es gibt kein Verknüpfen über Benutzername oder E-Mail. Konten werden beim ersten erfolgreichen Login angelegt.
- Die Rolle ergibt sich aus dem Mapping und wird bei **jedem** SSO-Login neu bestimmt; die Datenbank ist maßgeblich, veraltete Sitzungen werden widerrufen. OIDC-Benutzer können nicht manuell hochgestuft werden und haben kein ezSWM-Passwort.
- Lokale Konten behalten den Passwort-Login. Die Login-Seite zeigt immer zuerst das lokale Formular, darunter SSO. Der letzte lokale Administrator kann weder gelöscht noch herabgestuft werden, sodass stets ein lokaler Notfall-Admin bleibt.

**Viewer-Rolle:** Viewer haben nur Lesezugriff auf Infrastrukturdaten und keinen Zugriff auf Admin-Funktionen: Einstellungen ändern, Benutzerverwaltung, Backups und OIDC-Konfiguration. Eigene Ausnahmen: Anzeigename und Sprache ändern, lokales Passwort (nur lokale Konten) ändern und sich abmelden.

**Was ein Viewer sieht (Lesezugriff-Oberfläche):** Die **Switch-Seiten** (Switch-Liste, Details, Ports, LAG-Gruppen, Switch-Anlage, öffentlicher Zugriff und QR-Druck) und die **Standort- und VLAN-Seiten** (Standortliste, Standort-Anlage und Dashboard; VLAN-Liste, -Anlage und -Details) sowie die **Netzwerk- und IP-Adress-Seiten** (Netzwerkliste, -Anlage und -Details; IP-Adressübersicht) und die **Patchpanel- und Layout-Vorlagen-Seiten** (Listen, Details, Vorlagen-Anlage und -Bearbeitung) sowie die **Topologie-Seite** sind so angepasst, dass Viewer keine Bedienelemente mehr sehen, die sie nicht nutzen können. Admins behalten vollen Zugriff und sehen alle Bearbeitungsfunktionen. Seiten außerhalb der genannten Bereiche wurden in diesem Stand nicht angepasst (siehe unten); der Server lehnt Infrastruktur-Schreibzugriffe von Viewern überall ab.

- **Für Viewer verfügbar:** Übersichten und Detailseiten zu Standorten, Switches, Ports, LAG-Gruppen, VLANs, Netzwerken, IP-Adressen, Patchpanels, Layout-Vorlagen und Topologie; globale Suche; Filter, Sortierung und lokal im Browser gespeicherte Anzeigeeinstellungen; die normalen Datenexporte, der Import-Vorlagen-Download und Druckseiten; das eigene Profil (Anzeigename, Sprache), das lokale Passwort (aktuelles Passwort erforderlich; über OpenID Connect verwaltete Konten haben kein ezSWM-Passwort) und die Abmeldung. Die Export-Regeln sind unverändert: aktuelle Exporte können öffentliche Zugriffstokens enthalten, daher vertraulich behandeln.
- **Switch-Seiten, für Viewer ausgeblendet oder schreibgeschützt:** Anlegen, Bearbeiten, Löschen und Duplizieren von Switches, Switch-Gruppen, Favoriten und gespeicherte Reihenfolge (lokales Filtern und Anzeigeeinstellungen funktionieren weiterhin), Port- und LAG-Bearbeitung, Mehrfachbearbeitung sowie Erstellen oder Widerrufen öffentlicher Zugriffstokens. Ports und LAG-Gruppen öffnen sich per Maus oder Tastatur als reine Detailansicht. Ein direkter Link auf die Switch-Anlegeseite führt zurück zur Switch-Liste. Wo sinnvoll, steht dort: „Sie haben nur Lesezugriff. Änderungen können nur Admins vornehmen."
- **QR-Druck (Switches):** Viewer können einen vorhandenen, gültigen QR-Code für den öffentlichen Zugriff drucken. Fehlt ein gültiger Link (nicht vorhanden oder widerrufen), wird der QR-Code mit Hinweis weggelassen; Viewer erstellen oder reaktivieren niemals Links. Das normale Drucken von Switches bleibt verfügbar.
- **Standorte und VLANs:** Viewer sehen auf der Standortliste, im Standort-Dashboard und auf den VLAN-Seiten keine Bedienelemente zum Anlegen, Bearbeiten oder Löschen. Ein direkter Link auf die Anlegeseite für Standorte oder VLANs führt mit kurzem Hinweis zurück zur nächstliegenden Liste. VLAN-Details und das VLAN-Panel öffnen sich schreibgeschützt mit zugehörigen Netzwerken und Links; lokales Sortieren und Filtern funktioniert weiterhin. Im Standort-Dashboard können Viewer Warnungen für sich ausblenden. Dort werden nur die Schnellzugriffe, der Hinweis zum Anlegen eines Netzwerks und die Aktion zum Anlegen eines Switches im Leerzustand ausgeblendet. Verliert ein Admin beim Bearbeiten die Rolle, wird ein geöffneter Standort-Editor geschlossen, Entwürfe werden verworfen und ein geöffnetes VLAN-Panel bleibt schreibgeschützt; die erste abgelehnte Anfrage aktualisiert die Rolle einmal mit einem einzelnen Hinweis und ohne Wiederholung.
- **Netzwerke und IP-Adressen:** Viewer sehen auf der Netzwerkliste, den Netzwerkseiten und der IP-Adressübersicht keine Bedienelemente zum Anlegen, Bearbeiten, Löschen, Hinzufügen oder Verschieben zwischen Netzwerken. Ein direkter Link auf die Netzwerk-Anlegeseite führt mit kurzem Hinweis zurück zur Netzwerkliste. Netzwerkdetails (Subnetz-Informationen und Auslastung) bleiben lesbar; IP-Zuweisungen und IP-Bereiche öffnen sich als schreibgeschützte Detailansicht mit Schließen-Schaltfläche, und die IP-Adresstabelle öffnet beschriftete Lese-Details. Lokales Filtern und Sortieren funktioniert weiterhin. Verliert ein Admin die Rolle, während ein Editor geöffnet ist, werden Entwürfe verworfen, die geöffnete Detailansicht bleibt schreibgeschützt, und die erste abgelehnte Anfrage aktualisiert die Rolle einmal mit einem einzelnen Hinweis und ohne Wiederholung.
- **Patchpanels und Layout-Vorlagen:** Viewer sehen auf den Patchpanel- und Vorlagenseiten keine Bedienelemente zum Anlegen, Bearbeiten, Löschen, Duplizieren oder für die Verwaltung öffentlicher Links. Patchpanel-Anschlüsse öffnen sich per Maus, Tastatur oder Touch als beschriftete schreibgeschützte Detailansicht mit Schließen-Schaltfläche. Direkte Links auf die Vorlagen-Anlage (auch Import und Klonen) und die Vorlagen-Bearbeitung führen mit kurzem Hinweis zur Vorlagenliste bzw. Detailseite, ohne Formular, Bibliothek oder Editor zu zeigen. Admins behalten den Seiten-Umschalter (erneutes Klicken auf das aktive L oder R hebt die Auswahl auf) und verwalten den öffentlichen Link; ein gültiger öffentlicher Patchpanel-Link bleibt ohne Anmeldung lesbar. Das normale Drucken von Patchpanels ist unverändert. Verliert ein Admin die Rolle, während ein Anschluss- oder Vorlagen-Editor geöffnet ist, aktualisiert das erste abgelehnte Speichern die Rolle einmal mit einem einzelnen Hinweis und ohne Wiederholung, und der Editor fällt auf die Leseansicht zurück.
- **Topologie:** Viewer können die Topologie lesen, die Ansicht verschieben, zoomen und einpassen und einen Switch anklicken, um eine schreibgeschützte Detailansicht mit seinen Verbindungen zu öffnen (Schließen zum Beenden). Knoten lassen sich nicht ziehen, die Schaltfläche „Layout zurücksetzen“ wird nicht angezeigt, und es wird kein Layout gespeichert. Admins ziehen Knoten, um sie anzuordnen (Positionen werden kurz nach dem Ziehen automatisch gespeichert), und können „Layout zurücksetzen“ nutzen, um das gespeicherte Layout ohne Bestätigung zu löschen; solange „Layout zurücksetzen“ auf ein laufendes Speichern wartet und das Layout löscht, werden neue Positionsspeicherungen blockiert. Wird ein Admin dabei auf dem Server herabgestuft, wird ein danach gesendetes Speichern einmal mit einem einzelnen Hinweis und ohne Wiederholung abgelehnt, und das gespeicherte Layout bleibt unverändert; sobald die Seite die neue Rolle kennt, wird sie schreibgeschützt und anstehende Speichervorgänge werden abgebrochen. Der gezogene Knoten kann bis zum Neuladen an der nicht gespeicherten Position stehen bleiben. Ein bereits gesendetes Speichern lässt sich nicht abbrechen.
- **Andere Bereiche:** Der Server lehnt Infrastruktur-Schreibzugriffe von Viewern weiterhin ab; ein noch sichtbares Bearbeitungselement führt daher zu einem Berechtigungsfehler und ändert nichts.
- **Öffentliche Seiten** (geteilte Links) sind nicht betroffen.
- **Einstellungen und Datenverwaltung:** Die Seite **Datenverwaltung** (`/data-management`) ist in der Oberfläche Admins vorbehalten: Viewer sehen den Seitenleisten-Eintrag nicht, ein direkter Aufruf zeigt keinen Seiteninhalt, und der Inhalt wird ausgeblendet, wenn ein Admin die Rolle bei geöffneter Seite verliert; Profil und Einstellungen bleiben verfügbar. Die normalen Export- und Import-Vorlagen-Endpunkte selbst sind unverändert und für Viewer serverseitig weiterhin erlaubt. In den Einstellungen sehen Viewer nur den Reiter Konto; die Admin-Reiter (Allgemein, Authentifizierung, Backup & Wiederherstellung, Import) sind Admins vorbehalten. Verliert ein Admin die Rolle, während diese Seiten geöffnet sind, aktualisiert die nächste abgelehnte Admin-Anfrage die Rolle einmal (ohne Wiederholung), zeigt einen einzelnen Hinweis, schließt die Admin-Dialoge, verwirft Admin-Zustand (z. B. eine ausgewählte Backup- oder Import-Datei oder OIDC-Geheimnisfelder) und die Einstellungen fallen auf Konto zurück, während die Datenverwaltung zum Dashboard weiterleitet; späte Datei- oder OIDC-Antworten werden ignoriert, und noch nicht gestartete Wiederherstellungs- oder Importanfragen werden blockiert, sobald die Oberfläche den Rollenverlust bestätigt hat. Bereits gesendete Anfragen werden nicht abgebrochen. Eigene ungespeicherte Konto- und Passwortänderungen bleiben erhalten und durch die Verlassen-Bestätigung geschützt. Backup und Wiederherstellung bleiben Admin-Funktionen, Exporte (die öffentliche Zugriffstokens enthalten können) sind unverändert. Das Speichern des eigenen Profils aktualisiert Name in der Kopfzeile und Sprache nach erfolgreicher Sitzungsaktualisierung.
- Berechtigungen werden vom Server durchgesetzt und durch diese Oberflächenarbeit nicht geändert. Nach einer Rollenänderung kann die Oberfläche bis zur nächsten Navigation oder zum Neuladen die alte Rolle anzeigen; wird ein Speichern wegen der Rollenänderung abgelehnt, prüft die App Ihre Rolle einmal erneut und wechselt, wenn diese Prüfung abgeschlossen wird, in den Lesemodus (Netzwerkfehler oder vorübergehende Serverfehler lassen die zuletzt bekannte Rolle bestehen, und eine abgelaufene oder ungültige Sitzung beendet die Sitzung wie bisher). Wird ein Admin herabgestuft, während ein Port-Editor geöffnet ist, lehnt der Server das nächste Speichern einmal ab (ohne automatischen Wiederholversuch); nach erfolgreicher Rollenprüfung wird der Editor schreibgeschützt mit genau einem Hinweis, und es wird nichts gespeichert.

### Benutzer (Admin)

Admins sehen in der Seitenleiste eine Seite **Benutzer** mit den in ezSWM angelegten Konten: Benutzername, Anzeigename, Rolle, Anmeldemethode (lokal oder OpenID Connect) und Erstellungsdatum. Das Erstellungsdatum hilft, Konten mit gleichem Anzeigenamen zu unterscheiden; die Provider-Identität (Issuer oder Subject) wird nicht angezeigt. Die Seite listet nur ezSWM-Konten auf — kein Verzeichnis Ihres Identity-Providers. Viewer sehen den Eintrag nicht und haben keinen Zugriff auf die Admin-Benutzerliste oder die Verwaltungs-API (ihre eigenen Profileinstellungen bleiben unberührt).

**Viewer (oder anderes lokales Konto) anlegen:** Klicke auf **Konto erstellen** und gib Benutzername (3–50 Buchstaben, Ziffern, Unterstriche), Anzeigename, ein Passwort mit mindestens 8 Zeichen und eine Sprache ein. Die Rolle ist standardmäßig **Viewer**; wähle Admin nur bei Bedarf.

**Konto bearbeiten:** Nutze die Bearbeiten-Aktion in der Zeile. Bei lokalen Konten lassen sich Anzeigename, Rolle und Sprache ändern; der Benutzername nicht. SSO-Konten (OpenID Connect) werden vom Identity-Provider verwaltet und können auf dieser Seite nicht bearbeitet werden; ihre Rollen folgen der Provider-Zuordnung.

**Konto löschen:** Nutze die Löschen-Aktion und bestätige. Das eigene Konto kann nicht gelöscht werden, und der letzte lokale Notfall-Admin kann weder gelöscht noch zum Viewer herabgestuft werden (der Server lehnt dies mit 409 ab). Das Löschen eines SSO-Kontos widerruft den Zugriff beim Identity-Provider nicht; das Konto kann bei der nächsten erlaubten SSO-Anmeldung neu angelegt werden. Beim Löschen eines Kontos bleibt sein Aktivitätsverlauf erhalten, die Autorenzuordnung wird entfernt.

### Passwort ändern

Ändere dein Passwort auf der Kontoeinstellungsseite. Du musst dein aktuelles Passwort eingeben und das neue bestätigen.

## Standorte

### Was sie sind

Standorte repräsentieren physische Orte oder logische Gruppierungen für deine Infrastruktur. Jeder Standort hat eigene Switches, VLANs, Subnetze, Topologie und (wenn aktiviert) Patch Panels. Verwende Standorte, um verschiedene Orte zu trennen (z.B. "Rechenzentrum", "Büro", "LAN-Party Halle A").

![Standorte — synthetisches Beispiel, Demo-Daten, englischsprachige Oberfläche](/images/screenshot-sites-synthetic-current.png)

### Standorte verwalten

Navigiere zu **Standorte** in der Seitenleiste, um alle Standorte zu sehen. Klicke auf **Standort erstellen**, um einen neuen hinzuzufügen. Jeder Standort hat einen Namen und eine optionale Beschreibung.

Beim Löschen eines Standorts werden auch seine zugehörigen Switches, VLANs, Subnetze, IP-Zuweisungen, IP-Bereiche, Topologie-Layouts und passenden Activity-Log-Einträge gelöscht. Globale Daten wie Benutzer und Layout-Templates bleiben erhalten.

Wenn du einen Standort im Dropdown der Seitenleiste auswählst, werden alle Ansichten (Switches, VLANs, Subnetze, Topologie) auf diesen Standort eingeschränkt. Wähle "Alle Standorte", um alles standortübergreifend zu sehen.

### Erste Site

Die erste Site wird im [Einrichtungsassistenten](#erste-anmeldung) angelegt und du wählst den Namen selbst. Du kannst sie später umbenennen oder jederzeit weitere Sites hinzufügen.

## Architekturübersicht

Das folgende Diagramm zeigt, wie Anfragen durch ezSWM fließen:

```mermaid
flowchart LR
    Browser -->|HTTP| Nuxt[Nuxt Server]
    Nuxt -->|API Routes| Repos[Repositories]
    Repos -->|Prisma| SQLite[(SQLite\n/app/data/db.sqlite)]
    Nuxt -->|Auth| JWT[JWT Middleware]
```

### Upgrade auf 0.21.x

Mit 0.21.0 ist der Storage von flachen JSON-Files auf eingebettetes SQLite umgestellt. Beim ersten Start des neuen Images erkennt die App die alten `data/*.json` neben einer leeren Datenbank, führt die einmalige Migration in einer einzigen Transaktion aus (jeder Datensatz bekommt eine frische UUIDv4, alle Cross-References werden gemappt) und verschiebt die originalen JSON-Files nach `data/_archive_<ISO>/`. URLs ändern sich, weil die IDs neu generiert werden — Bookmarks auf einzelne Entities brechen einmalig, das UI selbst ist unverändert. Die exakte Abfolge und der Fehler-Pfad stehen im [Installations-Guide](/de/guide/installation#upgrade-von-0-20-x-auf-0-21-x).

### Automatische Pre-Upgrade-Backups

Beim Containerstart prüft ezSWM vor Schema-Migrationen den Marker `/app/data/.version` gegen die aktuelle App-Version. Wenn die vorhandene `/app/data/db.sqlite` zu einer anderen Version gehört (oder der Marker fehlt), erstellt ezSWM automatisch ein Backup unter `/app/data/backups/` und behält die neuesten 5 Backups.

Jedes Backup enthält `db.sqlite` und – falls vorhanden – `db.sqlite-wal` / `db.sqlite-shm`. Wenn das Backup fehlschlägt, werden Migrationen nicht ausgeführt. Der Versionsmarker wird erst nach erfolgreich abgeschlossenen Migrationen aktualisiert.

**Zurück zu einer Version vor 0.50.0:** Stoppe ezSWM und stelle die Kopie des Datenverzeichnisses oder das Backup wieder her, das **vor** dem Upgrade entstanden ist. Starte nie eine ältere Version mit einer Datenbank, die eine neuere bereits migriert hat. Eine ältere Version lehnt ein `sqlite-v2`-Backup ab.
