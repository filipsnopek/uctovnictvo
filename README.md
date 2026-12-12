# Domáce účtovníctvo

Súkromná aplikácia na evidenciu príjmov a výdavkov.

- **Aplikácia** (`index.html`, `app.js`) beží na GitHub Pages. Je verejne dostupná, ale bez prihlásenia ukáže len prihlasovaciu obrazovku.
- **Dáta** sú len v tvojej Google tabuľke (hárky „Záznamy“, „Kategórie“, „Pravidelné“). V repozitári nie sú nikdy.
- **API** (`backend/`) beží v Apps Scripte pod tvojím účtom. Pri každom volaní overí podpísaný prístupový kľúč a zoznam povolených e-mailov. Bez platného kľúča nevráti žiadne dáta.

## Nasadenie

### 1. Google Cloud: Client ID pre prihlásenie
1. V [Google Cloud Console](https://console.cloud.google.com/) vytvor projekt (alebo použi existujúci, napr. ten z Julkiných štatistík).
2. **APIs & Services > OAuth consent screen**: typ External, vyplň názov a e-mail. Ak je aplikácia v stave Testing, pridaj oba e-maily do **Test users**.
3. **APIs & Services > Credentials > Create credentials > OAuth client ID**: typ **Web application**.
4. **Authorized JavaScript origins**: `https://TVOJE-MENO.github.io` (bez cesty a bez lomky na konci).
5. Skopíruj Client ID (končí na `.apps.googleusercontent.com`).

### 2. Apps Script (backend)
1. Otvor Google tabuľku s dátami > **Extensions > Apps Script**.
2. Obsah súboru `Code.gs` nahraď súborom `backend/Code.gs`.
3. Cez **+ > Script** pridaj súbor **Api** a vlož `backend/Api.gs`.
4. **Zmaž súbor `Index`** (stará verzia stránky), ak v projekte je. Tento projekt nesmie obsahovať stránku cez HtmlService.
5. V `Api.gs` vyplň `ALLOWED_EMAILS` (malými písmenami) a `GOOGLE_CLIENT_ID`.
6. **Project Settings > Show "appsscript.json" manifest file** a obsah nahraď súborom `backend/appsscript.json`.
7. Vyber funkciu `nastavPristup` a klikni **Run**. Povoľ oprávnenia. Výsledok musí hlásiť „Hotovo“.
8. **Deploy > New deployment > Web app**: *Execute as* **Me**, *Who has access* **Anyone**. Skopíruj adresu končiacu na `/exec`.
9. Ak máš staré nasadenie s prístupom „Only myself“, v **Deploy > Manage deployments** ho archivuj.

#### Automatická mesačná záloha (voliteľné)
1. V Apps Scripte cez **+ > Script** pridaj súbor **Backup** a vlož `backend/Backup.gs`.
2. Vyber funkciu `setupBackup` a klikni **Run**. Povoľ prístup k Disku. Funkcia nastaví mesačné spúšťanie a hneď vytvorí prvú zálohu.
3. Zálohy (kópie celej tabuľky) sú v priečinku **Domáce účtovníctvo – zálohy** na tvojom Disku. Ponechajú sa posledné 3 (`BACKUP_KEEP`), staršie idú do koša.
4. Vypnutie: spusti `stopBackup`.

### 3. Nastavenie stránky
V `config.js` vyplň `apiUrl` (adresa z kroku 2.8) a `clientId` (z kroku 1.5). Oba údaje sú verejné, nie sú to heslá.

### 4. GitHub Pages
1. Vytvor repozitár a nahraj do neho tieto súbory (nikdy nie tabuľku ani export dát, `.gitignore` to blokuje).
2. **Settings > Pages > Source: GitHub Actions**. Po prvom pushi do `main` sa stránka nasadí sama.
3. Otvor `https://TVOJE-MENO.github.io/NAZOV-REPOZITARA/` a prihlás sa.

Súkromný repozitár s Pages vyžaduje platený plán GitHubu. Verejný repozitár je v poriadku, lebo neobsahuje dáta ani tajomstvá.

## Overenie bezpečnosti (urob po nasadení)

1. **Bez kľúča nič nevráti.** V termináli: 
   `curl -sL -X POST -H 'Content-Type: text/plain' -d '{"fn":"getInitialData"}' 'ADRESA/exec'`
   Odpoveď musí byť `{"ok":false,"code":"auth",...}` a žiadne dáta.
2. **Cudzí účet.** Skús sa prihlásiť účtom, ktorý nie je v `ALLOWED_EMAILS`. Musí hlásiť, že nemá prístup.
3. **Tabuľka** nie je zdieľaná s nikým okrem teba (a prípadne manželky).
4. **Odhlásenie** (Pravidelné > Odhlásiť sa, alebo ľavý panel na počítači) zmaže kľúč aj dáta zo stránky.

## Správa

- **Zrušiť prístup jednej osobe:** odstráň e-mail z `ALLOWED_EMAILS`. Platí okamžite, aj pre už prihlásené zariadenia.
- **Odhlásiť všetky zariadenia:** v Apps Script **Project Settings > Script properties** zmaž `SESSION_SECRET`. Vygeneruje sa nový.
- **Zmena backendu:** upravíš kód a v **Deploy > Manage deployments > ceruzka > New version** nasadíš. Adresa ostane rovnaká.
- Prihlásenie platí 30 dní (`SESSION_DAYS`). Kľúč je uložený len v tomto prehliadači.
- Aplikáciu môžeš pridať na plochu telefónu (Add to Home Screen).
