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
  grundlagen.html       Grammatik-Begriffe + Übung
  denkverben.html       tro / tycka / tänka + Prüfung
  v2-regel.html         V2-Regel + Prüfung + Satzbau
  vokabeltest-1.html    Vokabeltest 1: Alltag und Arbeit
  assets/style.css      gemeinsames Design (Hell/Dunkel)
  assets/quiz.js        Quiz-Engine
  assets/stack.js       Tabellen auf dem Handy
deploy/nginx-…conf      nginx-Konfiguration
.github/workflows/      Deploy-Workflow
```

## Einmalige Einrichtung

### 1. DNS
A-Record (und ggf. AAAA) für `svenska.logikkreise.de` auf die IP der VM setzen.

### 2. Server (Ubuntu + nginx)

```bash
# Deploy-Benutzer ohne Passwort und ohne sudo
sudo adduser --disabled-password --gecos "" deploy
sudo mkdir -p /var/www/svenska
sudo chown deploy:deploy /var/www/svenska
sudo apt install -y rsync

# nginx-Konfiguration aus deploy/ übernehmen
sudo cp deploy/nginx-svenska.logikkreise.de.conf /etc/nginx/sites-available/svenska.logikkreise.de
sudo ln -s /etc/nginx/sites-available/svenska.logikkreise.de /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

# HTTPS mit Let's Encrypt
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d svenska.logikkreise.de
```

### 3. SSH-Schlüssel nur für GitHub Actions
Auf deinem eigenen Rechner:

```bash
ssh-keygen -t ed25519 -f svenska_deploy -N "" -C "github-actions svenska"
```

Den Inhalt von `svenska_deploy.pub` auf dem Server in `/home/deploy/.ssh/authorized_keys` eintragen:

```bash
sudo -u deploy mkdir -p -m 700 /home/deploy/.ssh
sudo -u deploy tee -a /home/deploy/.ssh/authorized_keys < svenska_deploy.pub
sudo chmod 600 /home/deploy/.ssh/authorized_keys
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
| `SSH_USER` | Secret | `deploy` |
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
