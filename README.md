# Svenska – Schwedisch lernen von Deutsch aus

Statische Lernseite mit Lektionen, interaktiven Prüfungen und Vokabeltests.
Live: **https://svenska.logikkreise.de**

- Kein Build-Schritt: Alles in `site/` wird so ausgeliefert, wie es ist.
- Jeder Push/Merge auf `main` wird per GitHub Action auf den Server kopiert (rsync über SSH).
- Fortschritt (bestes Ergebnis je Test) wird nur im Browser gespeichert (localStorage), jede Person hat ihren eigenen.

## Aufbau

```
site/
  index.html            Startseite
  lernpfad.html         Lernpfad A2 → B2, Fortschritt, Export/Import
  konto.html            Anmelden mit Zugangscode, Fortschritt auf allen Geräten
  modul-01.html         Modul 1: Vergangenheit erzählen
  grundlagen.html       Grammatik-Begriffe + Übung
  denkverben.html       tro / tycka / tänka + Prüfung
  v2-regel.html         V2-Regel + Prüfung + Satzbau
  vokabeltest-1.html    Vokabeltest 1: Alltag und Arbeit
  assets/style.css      gemeinsames Design (Hell/Dunkel)
  assets/quiz.js        Quiz-Engine
  assets/stack.js       Tabellen auf dem Handy
  assets/modules.js     Modul-Liste des Lernpfads (Titel, Ziele, Stunden, Tests, Links)
  assets/lernpfad.js    Fortschrittsberechnung und Export/Import
  assets/cards.js       Karteikarten (window.CARDS)
  assets/sync.js        Konto-Synchronisierung (Fortschritt ↔ Server)
deploy/nginx-…conf      nginx-Konfiguration
deploy/nginx-konten.conf  nginx-Snippet für Konten
deploy/setup-konten.sh    legt Konten und Zugangscodes an
.github/workflows/      Deploy-Workflow
```

## Einmalige Einrichtung

### 1. DNS
A-Record (und ggf. AAAA) für `svenska.logikkreise.de` auf die IP der VM setzen.

### 2. Server (Ubuntu + nginx, läuft bereits mit Setto und Nova)

nginx, certbot und die Firewall sind schon eingerichtet. Die Lernseite bekommt einen **eigenen** Server-Block und einen **eigenen** Ordner, die anderen Seiten werden nicht angefasst.

```bash
# Nur prüfen, nichts ändern
sudo ufw status                 # 22, 80, 443 sollten offen sein
ls /etc/nginx/sites-enabled/    # bestehende Seiten
grep -R "default_server" /etc/nginx/sites-enabled/   # nur zur Info

# Eigener Deploy-Benutzer (kein sudo) und eigener Ordner
sudo adduser --disabled-password --gecos "" svenska
sudo mkdir -p /var/www/svenska
sudo chown svenska:svenska /var/www/svenska
command -v rsync || sudo apt install -y rsync

# Neuer Server-Block nur für svenska.logikkreise.de
sudo cp deploy/nginx-svenska.logikkreise.de.conf /etc/nginx/sites-available/svenska.logikkreise.de
sudo ln -s /etc/nginx/sites-available/svenska.logikkreise.de /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx   # reload nur, wenn -t ok meldet

# Zertifikat nur für die neue Domain
sudo certbot --nginx -d svenska.logikkreise.de
```

Ein eigener Benutzer pro Projekt hält die Seiten getrennt: Der Schlüssel dieses Repos kann nur `/var/www/svenska` beschreiben, nicht Setto oder Nova. Wer lieber den bestehenden Deploy-Benutzer verwendet, setzt `SSH_USER` und die Variable `DEPLOY_PATH` entsprechend.

### 3. SSH-Schlüssel nur für GitHub Actions
Auf deinem eigenen Rechner:

```bash
ssh-keygen -t ed25519 -f svenska_deploy -N "" -C "github-actions svenska"
```

Den Inhalt von `svenska_deploy.pub` auf dem Server in `/home/svenska/.ssh/authorized_keys` eintragen:

```bash
sudo -u svenska mkdir -p -m 700 /home/svenska/.ssh
sudo -u svenska tee -a /home/svenska/.ssh/authorized_keys < svenska_deploy.pub
sudo chmod 600 /home/svenska/.ssh/authorized_keys
```

Host-Schlüssel für `known_hosts` holen und den Fingerprint mit dem Server vergleichen:

```bash
ssh-keyscan -t ed25519 svenska.logikkreise.de        # auf deinem Rechner
ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub      # auf dem Server, Fingerprint muss passen
```

### 4. GitHub Secrets
Repo → Settings → Secrets and variables → Actions:

| Name | Typ | Wert |
|---|---|---|
| `SSH_HOST` | Secret | `svenska.logikkreise.de` oder IP |
| `SSH_USER` | Secret | `svenska` |
| `SSH_PRIVATE_KEY` | Secret | Inhalt von `svenska_deploy` (privater Schlüssel) |
| `SSH_KNOWN_HOSTS` | Secret | Ausgabe von `ssh-keyscan` |
| `SSH_PORT` | Secret, optional | nur wenn nicht 22 |
| `DEPLOY_PATH` | Variable, optional | Standard `/var/www/svenska` |

Danach den privaten Schlüssel lokal löschen. Solange die Secrets fehlen, läuft der Workflow durch und überspringt nur den Deploy-Schritt.

Erster Deploy: Actions → Deploy → **Run workflow**.

### 5. Optional: „Merge“ erzwingen
Settings → Branches → Regel für `main`: *Require a pull request before merging*. Dann wird wirklich nur nach einem Merge veröffentlicht.

## Neue Übungen anlegen

Jede Übungsseite setzt `window.QUIZ` und bindet `assets/quiz.js` ein:

```html
<div id="quiz"></div>
<script>window.QUIZ = {id: "vokabel2", sections: [{title: "…", intro: "…", items: [ … ]}]};</script>
<script src="assets/quiz.js"></script>
```

| Typ | Felder |
|---|---|
| `mc` | `q`, `o` (Optionen, richtige zuerst oder Index in `a`), `e` (Erklärung), optional `fixed`, `compact` |
| `build` | `w` (Wortbausteine), `acc` (akzeptierte Sätze), `pre`, `e` |
| `input` | `q`, `hint`, `acc` (akzeptierte Antworten), `e` |
| `cloze` | `text` mit `(1)`, `(2)` …, `bank`, `answers`, `e` |

Neue Seite auf der Startseite (`index.html`) als Kachel mit `data-id` = Quiz-`id` verlinken.

Neues Modul: Seite `modul-NN.html` mit Quiz-`id` `mNN` anlegen und in `assets/modules.js` beim Modul `links` setzen. Ein Modul gilt als geschafft, wenn alle `tests` mindestens 70 % erreichen.

## Konten (Fortschritt auf allen Geräten)

Ohne eigenen Server-Dienst: nginx speichert pro Konto eine JSON-Datei unter `/var/lib/svenska/sync/<konto>.json`.
Angemeldet wird mit einem zufälligen Zugangscode (Header `X-Svenska-Code`), den `setup-konten.sh` erzeugt.

**Einrichtung auf dem Server (einmalig):**

```bash
# 1. Skript und Snippet auf den Server holen (oder Inhalt kopieren)
curl -fsSLO https://raw.githubusercontent.com/logikkreise/svenska-learning/main/deploy/setup-konten.sh
curl -fsSLO https://raw.githubusercontent.com/logikkreise/svenska-learning/main/deploy/nginx-konten.conf
#   (privates Repo: Dateien stattdessen per Copy & Paste anlegen)

# 2. Konten anlegen – gibt die Zugangscodes aus
sudo bash setup-konten.sh name1 name2

# 3. Snippet in den 443-server-Block von /etc/nginx/sites-available/svenska.logikkreise.de einfügen
sudo nano /etc/nginx/sites-available/svenska.logikkreise.de

# 4. Prüfen und neu laden
sudo nginx -t && sudo systemctl reload nginx
```

Prüfen (ersetze CODE): `curl -i -H "X-Svenska-Code: CODE" https://svenska.logikkreise.de/sync/state`
→ `404` mit `X-Svenska-Konto: name1` heißt: eingerichtet, noch keine Daten. `403` heißt: Code falsch.

**Weitere Konten oder neuer Code:** `sudo bash setup-konten.sh name3` (bestehende Codes bleiben), danach `sudo systemctl reload nginx`.
Alle Codes stehen in `/root/svenska-zugangscodes.txt`.

**Zusammenführen:** beste Ergebnisse → höheres gewinnt; angefangene Tests und Lernzeit → neuere Änderung gewinnt (inkl. abgeschlossener Tests).
Schutz: unbekannte Codes werden nach 10 schnellen Versuchen pro IP gebremst (429), nur GET und PUT erlaubt, max. 1 MB.
