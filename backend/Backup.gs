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
  const items = [], safety = [];
  const it = folder.getFiles();
  while (it.hasNext()) {
    const f = it.next();
    const n = f.getName();
    const o = { ts: f.getDateCreated().getTime(), url: f.getUrl(), id: f.getId() };
    if (n.indexOf(BACKUP_DAILY_PREFIX) === 0) items.push(o);
    else if (n.indexOf(BACKUP_SAFETY_PREFIX) === 0) safety.push(o);
  }
  items.sort(function (a, b) { return b.ts - a.ts; });
  safety.sort(function (a, b) { return b.ts - a.ts; });
  let daily = false;
  try {
    daily = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'runDailyBackup'; });
  } catch (e) { /* bez práva na spúšťače sa stav nezistí */ }
  return {
    daily: daily, folderUrl: folder.getUrl(), items: items.slice(0, 10), safety: safety.slice(0, BACKUP_SAFETY_KEEP),
    keepDaily: BACKUP_DAILY_KEEP
  };
}

/* ---------- obnova zo zálohy (volá sa z appky: Nastavenia > Zálohy > Obnoviť) ---------- */

const BACKUP_SAFETY_PREFIX = 'Pred obnovou – Domáce účtovníctvo – ';
const BACKUP_SAFETY_KEEP = 5; // koľko poistných kópií pred obnovou sa ponechá
// (názvy hárkov sa skladajú vo funkcii, nie v globálnej konštante: poradie načítania súborov v Apps Scripte nie je zaručené)
function restoreSheets_(scope) {
  return scope === 'all' ? [SHEET_DATA, SHEET_CATS, SHEET_REC, SHEET_QUICK, SHEET_ICONS] : [SHEET_DATA];
}

// Prepíše obsah hárka `dst` obsahom hárka `src` (hodnoty aj formáty čísel). Vráti počet dátových riadkov.
function copySheetValues_(src, dst) {
  const lr = src.getLastRow(), lc = src.getLastColumn();
  dst.clearContents();
  if (lr < 1 || lc < 1) return 0;
  if (dst.getMaxRows() < lr) dst.insertRowsAfter(dst.getMaxRows(), lr - dst.getMaxRows());
  if (dst.getMaxColumns() < lc) dst.insertColumnsAfter(dst.getMaxColumns(), lc - dst.getMaxColumns());
  const from = src.getRange(1, 1, lr, lc), to = dst.getRange(1, 1, lr, lc);
  to.setNumberFormats(from.getNumberFormats()); // najprv formáty (napr. text v stĺpci Posledné vytvorenie), potom hodnoty
  to.setValues(from.getValues());
  dst.getRange(1, 1, 1, lc).setFontWeight('bold');
  dst.setFrozenRows(1);
  return lr - 1;
}

/**
 * Obnoví údaje zo zálohy. a = { id: ID súboru zálohy, scope: 'data' (len Záznamy) | 'all' (všetky hárky) }.
 * Pred prepísaním sa aktuálny stav uloží ako kópia "Pred obnovou – …" v priečinku záloh.
 */
function restoreBackup(a) {
  const scope = a && a.scope === 'all' ? 'all' : 'data';
  const id = String((a && a.id) || '');
  if (!id) throw new Error('Chýba záloha.');
  const folder = backupFolder_();
  let file;
  try { file = DriveApp.getFileById(id); } catch (e) { throw new Error('Záloha sa nenašla.'); }
  let inFolder = false;
  const ps = file.getParents();
  while (ps.hasNext()) if (ps.next().getId() === folder.getId()) inFolder = true;
  // obnoviť sa dá len denná záloha alebo poistná kópia z priečinka záloh
  const fn = file.getName();
  if (!inFolder || file.isTrashed() || (fn.indexOf(BACKUP_DAILY_PREFIX) !== 0 && fn.indexOf(BACKUP_SAFETY_PREFIX) !== 0)) throw new Error('Toto nie je záloha.');
  const lock = LockService.getScriptLock();
  lock.waitLock(60000);
  try {
    const src = SpreadsheetApp.openById(id);
    if (!src.getSheetByName(SHEET_DATA)) throw new Error('V zálohe chýba hárok "' + SHEET_DATA + '".');
    const main = ss_();
    const safetyName = BACKUP_SAFETY_PREFIX + Utilities.formatDate(new Date(), BACKUP_TZ, 'yyyy-MM-dd HH-mm');
    DriveApp.getFileById(main.getId()).makeCopy(safetyName, folder);
    const safe = [];
    const it = folder.getFiles();
    while (it.hasNext()) { const f = it.next(); if (f.getName().indexOf(BACKUP_SAFETY_PREFIX) === 0) safe.push(f); }
    safe.sort(function (x, y) { return x.getName() < y.getName() ? 1 : -1; });
    safe.slice(BACKUP_SAFETY_KEEP).forEach(function (f) { f.setTrashed(true); });
    const restored = [];
    restoreSheets_(scope).forEach(function (name) {
      const s = src.getSheetByName(name);
      if (!s) return;
      const d = main.getSheetByName(name) || main.insertSheet(name);
      restored.push({ name: name, rows: copySheetValues_(s, d) });
    });
    SpreadsheetApp.flush();
    return { scope: scope, restored: restored, safety: safetyName };
  } finally { lock.releaseLock(); }
}
