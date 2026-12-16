/**
 * Automatické zálohy tabuľky na tvojom Google Disku, v priečinku "Domáce účtovníctvo – zálohy".
 * Denná záloha (každú noc okolo 3:00), ponechá sa posledných BACKUP_DAILY_KEEP dní.
 * (Staršie mesačné zálohy "Záloha – …" zostávajú na Disku, v appke sa nezobrazujú a nové sa už nevytvárajú.)
 * Staršie zálohy sa dajú do koša (z koša sa dajú ešte 30 dní vrátiť).
 *
 * Zapnutie: v editore Apps Script vyber funkciu setupBackup a klikni na Spustiť (jednorazovo).
 * Pri prvom spustení Google vypýta povolenie na prístup k Disku. Opätovné spustenie je bezpečné
 * (staré spúšťače sa nahradia, nič sa nezdvojí).
 * Z appky (Nastavenia > Zálohy) sa volá len backupInfo; je v apiFuncs_ v Api.gs a vyžaduje prihlásenie.
 * Ostatné funkcie z tohto súboru sa z appky ani zvonka zavolať nedajú.
 */

const BACKUP_FOLDER = 'Domáce účtovníctvo – zálohy';
const BACKUP_DAILY_PREFIX = 'Denná záloha – Domáce účtovníctvo – ';
const BACKUP_DAILY_KEEP = 30; // koľko denných záloh sa ponechá
const BACKUP_TZ = 'Europe/Bratislava';

function backupFolder_() {
  const it = DriveApp.getFoldersByName(BACKUP_FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(BACKUP_FOLDER);
}

// Vytvorí kópiu tabuľky s daným názvom (rovnomenná sa nahradí) a ponechá len `keep` najnovších s týmto prefixom.
function backupRun_(prefix, stamp, keep) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const src = DriveApp.getFileById(ss_().getId());
    const folder = backupFolder_();
    const name = prefix + Utilities.formatDate(new Date(), BACKUP_TZ, stamp);
    const same = folder.getFilesByName(name);
    while (same.hasNext()) same.next().setTrashed(true);
    src.makeCopy(name, folder);
    const all = [];
    const it = folder.getFiles();
    while (it.hasNext()) {
      const f = it.next();
      if (f.getName().indexOf(prefix) === 0) all.push(f);
    }
    all.sort(function (a, b) { return a.getName() < b.getName() ? 1 : -1; }); // najnovšie prvé (názov končí dátumom)
    all.slice(Math.max(1, keep)).forEach(function (f) { f.setTrashed(true); });
  } finally { lock.releaseLock(); }
}

function runDailyBackup() { backupRun_(BACKUP_DAILY_PREFIX, 'yyyy-MM-dd', BACKUP_DAILY_KEEP); }

function backupTriggers_() {
  return ScriptApp.getProjectTriggers().filter(function (t) {
    const n = t.getHandlerFunction();
    return n === 'runMonthlyBackup' || n === 'runDailyBackup';
  });
}

// Spusti jednorazovo: nastaví dennú zálohu (starý mesačný spúšťač zruší) a hneď vytvorí prvú zálohu.
function setupBackup() {
  backupTriggers_().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('runDailyBackup').timeBased().everyDays(1).atHour(3).inTimezone(BACKUP_TZ).create();
  runDailyBackup();
  return 'Hotovo. Záloha sa bude vytvárať každú noc (ponechá sa ' + BACKUP_DAILY_KEEP + ' dní). Nájdeš ich v priečinku "' + BACKUP_FOLDER + '" na Google Disku.';
}

// Vypne automatické zálohovanie (existujúce zálohy zostanú na Disku).
function stopBackup() {
  backupTriggers_().forEach(function (t) { ScriptApp.deleteTrigger(t); });
}

/** Zoznam záloh pre Nastavenia v appke (najnovšie prvé). */
function backupInfo() {
  const folder = backupFolder_();
  const items = [];
  const it = folder.getFiles();
  while (it.hasNext()) {
    const f = it.next();
    const n = f.getName();
    if (n.indexOf(BACKUP_DAILY_PREFIX) !== 0) continue;
    items.push({ ts: f.getDateCreated().getTime(), url: f.getUrl() });
  }
  items.sort(function (a, b) { return b.ts - a.ts; });
  let daily = false;
  try {
    daily = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'runDailyBackup'; });
  } catch (e) { /* bez práva na spúšťače sa stav nezistí */ }
  return {
    daily: daily, folderUrl: folder.getUrl(), items: items.slice(0, 10),
    keepDaily: BACKUP_DAILY_KEEP
  };
}
