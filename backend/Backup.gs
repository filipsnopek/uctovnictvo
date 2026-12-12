/**
 * Automatická mesačná záloha.
 * Raz mesiac (1. dňa, okolo 3:00) vytvorí kópiu celej tabuľky na tvojom Google Disku v priečinku
 * "Domáce účtovníctvo – zálohy". Ponechá posledné BACKUP_KEEP zálohy, staršie dá do koša
 * (z koša sa dajú ešte 30 dní vrátiť).
 *
 * Zapnutie: v editore Apps Script vyber funkciu setupBackup a klikni na Spustiť (jednorazovo).
 * Pri prvom spustení Google vypýta povolenie na prístup k Disku.
 * Funkcie nie sú v Api.gs, takže sa nedajú zavolať z appky ani zvonka.
 */

const BACKUP_FOLDER = 'Domáce účtovníctvo – zálohy';
const BACKUP_PREFIX = 'Záloha – Domáce účtovníctvo – ';
const BACKUP_KEEP = 3; // koľko záloh sa ponechá (1 = vždy len posledná)
const BACKUP_TZ = 'Europe/Bratislava';

function backupFolder_() {
  const it = DriveApp.getFoldersByName(BACKUP_FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(BACKUP_FOLDER);
}

function runMonthlyBackup() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const src = DriveApp.getFileById(ss_().getId());
    const folder = backupFolder_();
    const name = BACKUP_PREFIX + Utilities.formatDate(new Date(), BACKUP_TZ, 'yyyy-MM');
    // ak záloha pre tento mesiac už existuje (napr. pri opakovanom spustení), nahradí sa
    const same = folder.getFilesByName(name);
    while (same.hasNext()) same.next().setTrashed(true);
    src.makeCopy(name, folder);
    // staršie zálohy nad limit
    const all = [];
    const it = folder.getFiles();
    while (it.hasNext()) {
      const f = it.next();
      if (f.getName().indexOf(BACKUP_PREFIX) === 0) all.push(f);
    }
    all.sort(function (a, b) { return a.getName() < b.getName() ? 1 : -1; }); // najnovšie prvé (názov končí rokom a mesiacom)
    all.slice(Math.max(1, BACKUP_KEEP)).forEach(function (f) { f.setTrashed(true); });
  } finally { lock.releaseLock(); }
}

// Spusti jednorazovo: nastaví mesačné spúšťanie a hneď vytvorí prvú zálohu.
function setupBackup() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'runMonthlyBackup') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('runMonthlyBackup').timeBased().onMonthDay(1).atHour(3).inTimezone(BACKUP_TZ).create();
  runMonthlyBackup();
  return 'Hotovo. Záloha sa bude vytvárať 1. dňa v mesiaci. Prvú nájdeš v priečinku "' + BACKUP_FOLDER + '" na Google Disku.';
}

// Vypne automatické zálohovanie (existujúce zálohy zostanú na Disku).
function stopBackup() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'runMonthlyBackup') ScriptApp.deleteTrigger(t);
  });
}
