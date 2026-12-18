/**
 * Domáce účtovníctvo – príjmy a výdavky
 * Backend (Google Apps Script) viazaný na Google Sheet (hárky "Záznamy", "Kategórie", "Pravidelné").
 * Volá ho len Api.gs po overení prihlásenia. Tento projekt NESMIE obsahovať doGet s HtmlService
 * (inak by sa funkcie dali volať cez google.script.run bez prihlásenia).
 */

const SPREADSHEET_ID = ''; // nechaj prázdne, ak je skript vytvorený cez Extensions > Apps Script priamo v tabuľke
const SHEET_DATA = 'Záznamy';
const SHEET_CATS = 'Kategórie';
const DATA_HEAD = ['ID', 'Dátum', 'Typ', 'Kategória', 'Popis', 'Suma', 'Poznámka'];
const CAT_HEAD = ['Typ', 'Kategória', 'Ikona', 'Rozpočet', 'Mimo bežných', 'Nadradená']; // stĺpec Rozpočet sa už nepoužíva (ostáva prázdny, aby sa nepposunuli ostatné stĺpce)
const APP_TITLE = 'Domáce účtovníctvo';
const SHEET_REC = 'Pravidelné';
const SHEET_QUICK = 'Rýchly výber';
const QUICK_HEAD = ['Typ', 'Názov', 'Kategória', 'Suma'];
const REC_HEAD = ['ID', 'Popis', 'Typ', 'Kategória', 'Suma', 'Deň', 'Aktívne', 'Posledné vytvorenie'];

// Predvolené kategórie (použijú sa, len ak hárok "Kategórie" ešte neexistuje)
const DEFAULT_CATS = [["Výdavok", "Potraviny", "🛒", "", ""], ["Výdavok", "Stravovanie", "🍽️", "", ""], ["Výdavok", "Doprava a auto", "🚗", "", ""], ["Výdavok", "Bývanie a účty", "🏠", "", ""], ["Výdavok", "Domácnosť a dom", "🔧", "", ""], ["Výdavok", "Nákupy online", "📦", "", ""], ["Výdavok", "Oblečenie", "👕", "", ""], ["Výdavok", "Zdravie", "💊", "", ""], ["Výdavok", "Starostlivosť", "💇", "", ""], ["Výdavok", "Predplatné a služby", "📱", "", ""], ["Výdavok", "Zábava a voľný čas", "🎟️", "", ""], ["Výdavok", "Cestovanie", "✈️", "", ""], ["Výdavok", "Dieťa", "👶", "", ""], ["Výdavok", "Rodina (Imi, Bebe)", "👨‍👩‍👧", "", ""], ["Výdavok", "Dary a darčeky", "🎁", "", ""], ["Výdavok", "Poistenie", "🛡️", "", ""], ["Výdavok", "Investície", "📈", "", "ÁNO"], ["Výdavok", "Veľké nákupy", "🏷️", "", "ÁNO"], ["Výdavok", "Ostatné", "📌", "", ""], ["Príjem", "Mzda", "💼", "", ""], ["Príjem", "Od rodiny", "👪", "", ""], ["Príjem", "Imi a Bebe", "🔁", "", ""], ["Príjem", "Dividendy", "💰", "", ""], ["Príjem", "Vrátenia", "↩️", "", ""], ["Príjem", "Predaj investícií", "📉", "", "ÁNO"], ["Príjem", "Ostatné príjmy", "📌", "", ""]];

// Predvolené pravidelné položky: [popis, typ, kategória, suma, deň v mesiaci] – dni si uprav v appke
const DEFAULT_REC = [["Hypotéka", "Výdavok", "Bývanie a účty", 559.45, 15], ["ZSE", "Výdavok", "Bývanie a účty", 45.0, 15], ["Internet", "Výdavok", "Bývanie a účty", 17.22, 15], ["Životné poistenie", "Výdavok", "Poistenie", 60.26, 15], ["Odbory UNIJA", "Výdavok", "Predplatné a služby", 12.87, 15], ["ETF MSCI World", "Výdavok", "Investície", 300.0, 15], ["Erste Security invest UCITS", "Výdavok", "Investície", 250.0, 15], ["ETF Emerging M", "Výdavok", "Investície", 200.0, 15], ["ETP Bitcoin", "Výdavok", "Investície", 30.0, 15], ["ETF SP 500 HEDGED", "Výdavok", "Investície", 300.0, 15], ["ETF Eurostoxx50", "Výdavok", "Investície", 100.0, 15]];

// doGet / doPost (prihlásenie a volania aplikácie) sú v súbore Api.gs

/* ---------- pomocné ---------- */

// Prvé písmeno veľké (zvyšok ostáva tak, ako ho používateľ napísal: ETF, ZSE, UNIJA…)
function cap_(s) {
  s = String(s || '').trim();
  return s ? s.charAt(0).toLocaleUpperCase('sk') + s.slice(1) : s;
}

function ss_() {
  return SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
}

function ensureSheets_() {
  const ss = ss_();
  let d = ss.getSheetByName(SHEET_DATA);
  if (!d) {
    d = ss.insertSheet(SHEET_DATA);
    d.getRange(1, 1, 1, DATA_HEAD.length).setValues([DATA_HEAD]).setFontWeight('bold');
    d.setFrozenRows(1);
  }
  let c = ss.getSheetByName(SHEET_CATS);
  if (!c) {
    c = ss.insertSheet(SHEET_CATS);
    c.getRange(1, 1, 1, CAT_HEAD.length).setValues([CAT_HEAD]).setFontWeight('bold');
    c.getRange(2, 1, DEFAULT_CATS.length, CAT_HEAD.length).setValues(DEFAULT_CATS.map(function (r) { return r.concat(['']); }));
  }
  let r = ss.getSheetByName(SHEET_REC);
  if (!r) {
    r = ss.insertSheet(SHEET_REC);
    r.getRange(1, 1, 1, REC_HEAD.length).setValues([REC_HEAD]).setFontWeight('bold');
    r.getRange('H:H').setNumberFormat('@');
    r.setFrozenRows(1);
    seedRules_(r, d, ss.getSpreadsheetTimeZone());
  }
  return { ss: ss, data: d, cats: c, rec: r };
}

// Prvé vytvorenie hárka: predvolené pravidelné položky; ak už je záznam v tomto mesiaci, začnú až budúci mesiac
function seedRules_(r, d, tz) {
  const now = Utilities.formatDate(new Date(), tz, 'yyyy-MM');
  const prev = addMonth_(now, -1);
  const have = {};
  const last = d.getLastRow();
  if (last > 1) d.getRange(2, 1, last - 1, 6).getValues().forEach(function (x) {
    const dt = parseDate_(x[1], tz);
    if (dt) have[dt.slice(0, 7) + '|' + String(x[2]) + '|' + String(x[4]).trim().toLowerCase()] = 1;
  });
  const rows = DEFAULT_REC.map(function (x) {
    const exists = have[now + '|' + x[1] + '|' + x[0].toLowerCase()];
    return ['r' + Utilities.getUuid().slice(0, 11), x[0], x[1], x[2], x[3], x[4], 'ÁNO', exists ? now : prev];
  });
  r.getRange(2, 1, rows.length, REC_HEAD.length).setValues(rows);
}

function addMonth_(ym, n) {
  const p = ym.split('-'), d = new Date(+p[0], +p[1] - 1 + n, 1);
  return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2);
}

function readRules_(sh, tz) {
  const last = sh.rec.getLastRow();
  if (last < 2) return [];
  return sh.rec.getRange(2, 1, last - 1, 8).getValues().map(function (x, i) {
    let lc = x[7];
    if (lc instanceof Date) lc = Utilities.formatDate(lc, tz, 'yyyy-MM');
    return {
      id: String(x[0]), desc: cap_(x[1]), type: String(x[2]) === 'Príjem' ? 'Príjem' : 'Výdavok',
      cat: String(x[3] || ''), amt: toNum_(x[4]), day: Math.min(31, Math.max(1, parseInt(x[5], 10) || 1)),
      active: String(x[6]).toUpperCase().replace('Á', 'A') !== 'NIE', last: String(lc || '').slice(0, 7), row: i + 2
    };
  }).filter(function (x) { return x.id && x.desc; });
}

// Vytvorí chýbajúce pravidelné záznamy (od posledného vytvorenia po dnešok). Volá sa pri otvorení appky.
function processRecurring_(sh, tz) {
  const rules = readRules_(sh, tz);
  if (!rules.length) return [];
  const today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  const nowM = today.slice(0, 7);
  const have = {};
  const dl = sh.data.getLastRow();
  if (dl > 1) sh.data.getRange(2, 1, dl - 1, 6).getValues().forEach(function (x) {
    const dt = parseDate_(x[1], tz);
    if (dt) have[dt.slice(0, 7) + '|' + String(x[2]) + '|' + String(x[4]).trim().toLowerCase()] = 1;
  });
  const created = [];
  rules.forEach(function (rule) {
    if (!rule.active) return;
    let last = rule.last || addMonth_(nowM, -1), changed = false;
    for (let i = 0; i < 36; i++) {
      const next = addMonth_(last, 1);
      const dim = new Date(+next.slice(0, 4), +next.slice(5, 7), 0).getDate();
      const due = next + '-' + ('0' + Math.min(rule.day, dim)).slice(-2);
      if (due > today) break;
      const key = next + '|' + rule.type + '|' + rule.desc.toLowerCase();
      if (!have[key]) {
        have[key] = 1;
        created.push({ id: 'r' + Utilities.getUuid().slice(0, 11), date: due, type: rule.type, cat: rule.cat, desc: rule.desc, amt: rule.amt });
      }
      last = next; changed = true;
    }
    if (changed) sh.rec.getRange(rule.row, 8).setNumberFormat('@').setValue(last);
  });
  appendRows_(sh, tz, created);
  return created;
}

function appendRows_(sh, tz, recs) {
  if (!recs.length) return;
  const row = sh.data.getLastRow() + 1;
  sh.data.getRange(row, 1, recs.length, 7).setValues(recs.map(function (r) {
    return [r.id, Utilities.parseDate(r.date, tz, 'yyyy-MM-dd'), r.type, r.cat, r.desc, r.amt, r.note || ''];
  }));
  sh.data.getRange(row, 2, recs.length, 1).setNumberFormat('yyyy-mm-dd');
  sh.data.getRange(row, 6, recs.length, 1).setNumberFormat('#,##0.00');
}

function parseDate_(v, tz) {
  if (v instanceof Date) return Utilities.formatDate(v, tz, 'yyyy-MM-dd');
  const s = String(v || '').trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
  m = s.match(/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/);
  if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  return '';
}

function toNum_(v) {
  if (typeof v === 'number') return isNaN(v) ? 0 : v;
  let s = String(v).replace(/[\s\u00a0]/g, '');
  const c = s.lastIndexOf(','), d = s.lastIndexOf('.');
  if (c >= 0 && d >= 0) s = c > d ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, ''); // posledný znak je desatinný, druhý oddeľuje tisíce
  else if (c >= 0) s = (s.match(/,/g) || []).length > 1 ? s.replace(/,/g, '') : s.replace(',', '.');
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
}

/* ---------- API pre klienta ---------- */

function getInitialData() {
  const sh = ensureSheets_();
  if (sh.data.getRange(1, 7).getValue() === '') sh.data.getRange(1, 7).setValue('Poznámka').setFontWeight('bold'); // starší zošit bez stĺpca Poznámka
  const tz = sh.ss.getSpreadsheetTimeZone();
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  let created = [];
  const records = [];
  try {
  created = processRecurring_(sh, tz);
  const last = sh.data.getLastRow();
  if (last > 1) {
    const range = sh.data.getRange(2, 1, last - 1, 7);
    const vals = range.getValues();
    let fixed = false;
    vals.forEach(function (r, i) {
      if (r[1] === '' && r[5] === '' && r[4] === '') return; // prázdny riadok
      if (!r[0]) { r[0] = 'r' + Utilities.getUuid().slice(0, 11); fixed = true; } // riadky pridané ručne dostanú ID
      const date = parseDate_(r[1], tz);
      if (!date) return;
      records.push({
        id: String(r[0]), date: date,
        type: String(r[2]) === 'Príjem' ? 'Príjem' : 'Výdavok',
        cat: String(r[3] || ''), desc: String(r[4] || '').trim(), amt: toNum_(r[5]), note: String(r[6] || '').trim(), n: i
      });
    });
    if (fixed) sh.data.getRange(2, 1, vals.length, 1).setValues(vals.map(function (r) { return [r[0]]; }));
  }
  } finally { lock.releaseLock(); }
  if (sh.cats.getRange(1, 6).getValue() === '') sh.cats.getRange(1, 6).setValue('Nadradená').setFontWeight('bold'); // starší zošit bez stĺpca Nadradená
  const cl = sh.cats.getLastRow();
  const categories = cl > 1 ? sh.cats.getRange(2, 1, cl - 1, 6).getValues()
    .filter(function (r) { return r[1] !== ''; })
    .map(function (r) {
      return {
        type: String(r[0]) === 'Príjem' ? 'Príjem' : 'Výdavok', name: String(r[1]), icon: String(r[2] || '📌'),
        big: String(r[4]).toUpperCase().replace('Á', 'A') === 'ANO', parent: String(r[5] || '').trim()
      };
    }) : [];
  return { records: records, categories: categories, today: Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'), title: APP_TITLE,
    rules: readRules_(sh, tz), quick: readQuick_(sh), settings: readSettings_(), caps: ['merge', 'sub'], createdCount: created.length };
}

function addRecord(r) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = ensureSheets_();
    const tz = sh.ss.getSpreadsheetTimeZone();
    const rec = clean_(r, tz);
    rec.id = r.id || 'r' + Utilities.getUuid().slice(0, 11);
    if (r.id && findRow_(sh.data, r.id)) return rec; // opakované odoslanie (zlé pripojenie): záznam už existuje
    const row = sh.data.getLastRow() + 1;
    sh.data.getRange(row, 1, 1, 7).setValues([[rec.id, Utilities.parseDate(rec.date, tz, 'yyyy-MM-dd'), rec.type, rec.cat, rec.desc, rec.amt, rec.note]]);
    sh.data.getRange(row, 2).setNumberFormat('yyyy-mm-dd');
    sh.data.getRange(row, 6).setNumberFormat('#,##0.00');
    return rec;
  } finally { lock.releaseLock(); }
}

function updateRecord(r) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = ensureSheets_();
    const tz = sh.ss.getSpreadsheetTimeZone();
    const rec = clean_(r, tz);
    const row = findRow_(sh.data, r.id);
    if (!row) throw new Error('Záznam sa nenašiel (možno bol zmazaný).');
    sh.data.getRange(row, 2, 1, 6).setValues([[Utilities.parseDate(rec.date, tz, 'yyyy-MM-dd'), rec.type, rec.cat, rec.desc, rec.amt, rec.note]]);
    sh.data.getRange(row, 2).setNumberFormat('yyyy-mm-dd');
    rec.id = r.id;
    return rec;
  } finally { lock.releaseLock(); }
}

function deleteRecord(id) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = ensureSheets_();
    const row = findRow_(sh.data, id);
    if (row) sh.data.deleteRow(row);
    return true;
  } finally { lock.releaseLock(); }
}

/** Hromadná operácia nad záznamami v jednom volaní: {op:'add'|'update'|'delete', items:[záznamy]}. Vráti {failed:[id]}. */
function bulkRecords(a) {
  const op = a && a.op, items = (a && a.items) || [];
  if (['add', 'update', 'delete'].indexOf(op) < 0) throw new Error('Neznáma operácia.');
  if (!items.length) return { failed: [] };
  if (items.length > 500) throw new Error('Príliš veľa záznamov naraz.');
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sh = ensureSheets_();
    const tz = sh.ss.getSpreadsheetTimeZone();
    const failed = [];
    const last = sh.data.getLastRow();
    const rowOf = {};
    if (last >= 2) {
      sh.data.getRange(2, 1, last - 1, 1).getValues().forEach(function (v, i) { rowOf[String(v[0])] = i + 2; });
    }
    if (op === 'delete') {
      const rows = [];
      items.forEach(function (r) { const row = rowOf[String(r.id)]; if (row) rows.push(row); });
      rows.sort(function (x, y) { return y - x; }).forEach(function (row) { sh.data.deleteRow(row); });
      return { failed: [] };
    }
    items.forEach(function (r) {
      try {
        const rec = clean_(r, tz);
        if (op === 'update') {
          const row = rowOf[String(r.id)];
          if (!row) throw new Error('Záznam sa nenašiel.');
          sh.data.getRange(row, 2, 1, 6).setValues([[Utilities.parseDate(rec.date, tz, 'yyyy-MM-dd'), rec.type, rec.cat, rec.desc, rec.amt, rec.note]]);
          sh.data.getRange(row, 2).setNumberFormat('yyyy-mm-dd');
        } else {
          rec.id = r.id || 'r' + Utilities.getUuid().slice(0, 11);
          if (r.id && rowOf[rec.id]) return; // už existuje (opakované odoslanie)
          const row = sh.data.getLastRow() + 1;
          rowOf[rec.id] = row;
          sh.data.getRange(row, 1, 1, 7).setValues([[rec.id, Utilities.parseDate(rec.date, tz, 'yyyy-MM-dd'), rec.type, rec.cat, rec.desc, rec.amt, rec.note]]);
          sh.data.getRange(row, 2).setNumberFormat('yyyy-mm-dd');
          sh.data.getRange(row, 6).setNumberFormat('#,##0.00');
        }
      } catch (err) { failed.push(String(r.id)); }
    });
    return { failed: failed };
  } finally { lock.releaseLock(); }
}

function addCategory(c) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = ensureSheets_();
    const cat = catClean_(c);
    if (catRow_(sh, cat.type, cat.name)) throw new Error('Kategória s týmto názvom už existuje.');
    checkParent_(sh, cat, '');
    sh.cats.appendRow([cat.type, cat.name, cat.icon, '', cat.big ? 'ÁNO' : '', cat.parent]);
    return cat;
  } finally { lock.releaseLock(); }
}

// Úprava kategórie: c = {type, oldName, name, icon, big}. Premenovanie sa prepíše aj v záznamoch a pravidelných platbách.
function updateCategory(c) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = ensureSheets_();
    const cat = catClean_(c);
    const oldName = String(c.oldName || '').trim();
    const row = catRow_(sh, cat.type, oldName);
    if (!row) throw new Error('Kategória sa nenašla (možno bola zmazaná).');
    if (cat.name.toLowerCase() !== oldName.toLowerCase() && catRow_(sh, cat.type, cat.name)) throw new Error('Kategória s týmto názvom už existuje.');
    if (isFallback_(cat.type, oldName) && cat.name !== oldName) throw new Error('Túto kategóriu nemožno premenovať, používa sa ako predvolená.');
    if (c.parent === undefined) cat.parent = String(sh.cats.getRange(row, 6).getValue() || '').trim(); // starý klient nepošle nadradenú: ostane, aká bola
    checkParent_(sh, cat, oldName);
    if (cat.parent) cat.big = false;
    sh.cats.getRange(row, 1, 1, 6).setValues([[cat.type, cat.name, cat.icon, '', cat.big ? 'ÁNO' : '', cat.parent]]);
    let moved = 0;
    if (cat.name !== oldName) { moved = recatAll_(sh, cat.type, oldName, cat.name); recatQuick_(sh, cat.type, oldName, cat.name); renameParent_(sh, cat.type, oldName, cat.name); }
    cat.moved = moved;
    return cat;
  } finally { lock.releaseLock(); }
}

// Zmazanie kategórie: záznamy a pravidelné platby sa presunú do predvolenej kategórie (Ostatné / Ostatné príjmy).
function deleteCategory(c) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = ensureSheets_();
    const type = c.type === 'Príjem' ? 'Príjem' : 'Výdavok';
    const name = String(c.name || '').trim();
    const row = catRow_(sh, type, name);
    if (!row) throw new Error('Kategória sa nenašla (možno už bola zmazaná).');
    if (isFallback_(type, name)) throw new Error('Túto kategóriu nemožno zmazať, používa sa ako predvolená.');
    // moveTo = zlúčenie do existujúcej kategórie rovnakého typu; inak sa presúva do predvolenej
    const target = String(c.moveTo || '').trim();
    if (target) {
      if (target === name) throw new Error('Kategóriu nemožno zlúčiť sama so sebou.');
      if (!catRow_(sh, type, target)) throw new Error('Cieľová kategória sa nenašla.');
      orphan_(sh, type, name);
      const movedM = recatAll_(sh, type, name, target);
      recatQuick_(sh, type, name, target);
      sh.cats.deleteRow(catRow_(sh, type, name));
      return { type: type, name: name, movedTo: target, moved: movedM, fallbackAdded: null };
    }
    const fb = type === 'Príjem' ? FALLBACK_INC : FALLBACK_EXP;
    let fbRow = catRow_(sh, type, fb);
    if (!fbRow) { sh.cats.appendRow([type, fb, '📌', '', '']); }
    orphan_(sh, type, name);
    const moved = recatAll_(sh, type, name, fb);
    recatQuick_(sh, type, name, fb);
    sh.cats.deleteRow(catRow_(sh, type, name));
    return { type: type, name: name, movedTo: fb, moved: moved, fallbackAdded: !fbRow ? { type: type, name: fb, icon: '📌', big: false } : null };
  } finally { lock.releaseLock(); }
}

const FALLBACK_EXP = 'Ostatné';
const FALLBACK_INC = 'Ostatné príjmy';

function isFallback_(type, name) {
  return name === (type === 'Príjem' ? FALLBACK_INC : FALLBACK_EXP);
}

function catClean_(c) {
  const name = cap_(c.name);
  if (!name) throw new Error('Chýba názov kategórie.');
  if (name.length > 40) throw new Error('Názov kategórie je príliš dlhý.');
  const type = c.type === 'Príjem' ? 'Príjem' : 'Výdavok';
  const parent = cap_(c.parent);
  return { type: type, name: name, icon: String(c.icon || '').trim().slice(0, 8) || '📌', big: type === 'Výdavok' && !parent && !!c.big, parent: parent };
}

// Podkategória je kategória s vyplneným stĺpcom Nadradená. Len dve úrovne: nadradená musí existovať, byť hlavná a rovnakého typu.
function checkParent_(sh, cat, oldName) {
  if (!cat.parent) return;
  if (isFallback_(cat.type, cat.name) || isFallback_(cat.type, oldName)) throw new Error('Predvolená kategória nemôže byť podkategóriou.');
  if (cat.parent.toLowerCase() === cat.name.toLowerCase()) throw new Error('Kategória nemôže byť sama sebe nadradená.');
  const prow = catRow_(sh, cat.type, cat.parent);
  if (!prow) throw new Error('Nadradená kategória sa nenašla.');
  if (String(sh.cats.getRange(prow, 6).getValue() || '').trim()) throw new Error('Nadradená kategória už sama je podkategóriou.');
  cat.parent = String(sh.cats.getRange(prow, 2).getValue()).trim();
  if (oldName && childRows_(sh, cat.type, oldName).length) throw new Error('Kategória má podkategórie, preto sa nedá zaradiť pod inú.');
}

// Riadky podkategórií danej nadradenej kategórie
function childRows_(sh, type, parent) {
  const last = sh.cats.getLastRow(), out = [];
  if (last < 2) return out;
  const want = String(parent).trim().toLowerCase();
  sh.cats.getRange(2, 1, last - 1, 6).getValues().forEach(function (r, i) {
    const t = String(r[0]) === 'Príjem' ? 'Príjem' : 'Výdavok';
    if (t === type && String(r[5] || '').trim().toLowerCase() === want) out.push(i + 2);
  });
  return out;
}

// Po zmazaní nadradenej sa z podkategórií stanú hlavné kategórie
function orphan_(sh, type, parent) {
  childRows_(sh, type, parent).forEach(function (row) { sh.cats.getRange(row, 6).setValue(''); });
}

// Po premenovaní nadradenej sa prepíše odkaz v podkategóriách
function renameParent_(sh, type, from, to) {
  childRows_(sh, type, from).forEach(function (row) { sh.cats.getRange(row, 6).setValue(to); });
}

function catRow_(sh, type, name) {
  const last = sh.cats.getLastRow();
  if (last < 2) return 0;
  const vals = sh.cats.getRange(2, 1, last - 1, 2).getValues();
  const want = String(name).trim().toLowerCase();
  for (let i = 0; i < vals.length; i++) {
    const t = String(vals[i][0]) === 'Príjem' ? 'Príjem' : 'Výdavok';
    if (t === type && String(vals[i][1]).trim().toLowerCase() === want) return i + 2;
  }
  return 0;
}

// Prepíše názov kategórie v záznamoch a pravidelných platbách daného typu; vráti počet zmenených riadkov.
function recatAll_(sh, type, from, to) {
  let n = 0;
  const dl = sh.data.getLastRow();
  if (dl >= 2) {
    const rg = sh.data.getRange(2, 3, dl - 1, 2); // Typ, Kategória
    const vals = rg.getValues();
    vals.forEach(function (r) {
      const t = String(r[0]) === 'Príjem' ? 'Príjem' : 'Výdavok';
      if (t === type && String(r[1]) === from) { r[1] = to; n++; }
    });
    if (n) sh.data.getRange(2, 4, dl - 1, 1).setValues(vals.map(function (r) { return [r[1]]; }));
  }
  const rl = sh.rec.getLastRow();
  if (rl >= 2) {
    const rg = sh.rec.getRange(2, 3, rl - 1, 2); // Typ, Kategória
    const vals = rg.getValues();
    let m = 0;
    vals.forEach(function (r) {
      const t = String(r[0]) === 'Príjem' ? 'Príjem' : 'Výdavok';
      if (t === type && String(r[1]) === from) { r[1] = to; m++; }
    });
    if (m) sh.rec.getRange(2, 4, rl - 1, 1).setValues(vals.map(function (r) { return [r[1]]; }));
  }
  return n;
}

// Prepíše kategóriu aj v rýchlom výbere (hárok Rýchly výber: Typ, Názov, Kategória, Suma)
function recatQuick_(sh, type, from, to) {
  const q = sh.ss.getSheetByName(SHEET_QUICK);
  if (!q || q.getLastRow() < 2) return;
  const n = q.getLastRow() - 1;
  const vals = q.getRange(2, 1, n, 3).getValues();
  let ch = false;
  vals.forEach(function (r) {
    const t = String(r[0]) === 'Príjem' ? 'Príjem' : 'Výdavok';
    if (t === type && String(r[2]).trim() === from) { r[2] = to; ch = true; }
  });
  if (ch) q.getRange(2, 3, n, 1).setValues(vals.map(function (r) { return [r[2]]; }));
}

function saveRecurring(r) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = ensureSheets_();
    const tz = sh.ss.getSpreadsheetTimeZone();
    const desc = cap_(r.desc);
    if (!desc) throw new Error('Zadaj názov.');
    const amt = Math.round(toNum_(r.amt) * 100) / 100;
    if (!(amt > 0)) throw new Error('Suma musí byť väčšia ako 0.');
    const day = Math.min(31, Math.max(1, parseInt(r.day, 10) || 1));
    const type = r.type === 'Príjem' ? 'Príjem' : 'Výdavok';
    const nowM = Utilities.formatDate(new Date(), tz, 'yyyy-MM');
    let row = r.id ? findRow_(sh.rec, r.id) : 0;
    const active = r.active === false ? 'NIE' : 'ÁNO';
    if (row) {
      const lc = String(sh.rec.getRange(row, 8).getValue() instanceof Date ? Utilities.formatDate(sh.rec.getRange(row, 8).getValue(), tz, 'yyyy-MM') : sh.rec.getRange(row, 8).getValue());
      const wasOff = String(sh.rec.getRange(row, 7).getValue()).toUpperCase().replace('Á', 'A') === 'NIE';
      let lc2 = lc;
      if (wasOff && active === 'ÁNO') { // po opätovnom zapnutí sa nedopĺňajú vynechané mesiace
        const today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
        const dim = new Date(+nowM.slice(0, 4), +nowM.slice(5, 7), 0).getDate();
        const due = nowM + '-' + ('0' + Math.min(day, dim)).slice(-2);
        const floor = due > today ? addMonth_(nowM, -1) : nowM;
        if (lc2 < floor) lc2 = floor;
      }
      sh.rec.getRange(row, 2, 1, 6).setValues([[desc, type, r.cat || '', amt, day, active]]);
      sh.rec.getRange(row, 8).setNumberFormat('@').setValue(lc2);
    } else {
      row = sh.rec.getLastRow() + 1;
      const first = r.start === 'this' ? addMonth_(nowM, -1) : nowM; // 'this' = vytvor aj tento mesiac, ak už je deň
      sh.rec.getRange(row, 8).setNumberFormat('@');
      sh.rec.getRange(row, 1, 1, 8).setValues([[r.id || 'r' + Utilities.getUuid().slice(0, 11), desc, type, r.cat || '', amt, day, active, first]]);
    }
    const created = processRecurring_(sh, tz);
    return { rules: readRules_(sh, tz), created: created };
  } finally { lock.releaseLock(); }
}

function deleteRecurring(id) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = ensureSheets_();
    const row = findRow_(sh.rec, id);
    if (row) sh.rec.deleteRow(row);
    return readRules_(sh, sh.ss.getSpreadsheetTimeZone());
  } finally { lock.releaseLock(); }
}

function findRow_(sheet, id) {
  const last = sheet.getLastRow();
  if (last < 2) return 0;
  const ids = sheet.getRange(2, 1, last - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return i + 2;
  return 0;
}

function clean_(r, tz) {
  const amt = Math.round(toNum_(r.amt) * 100) / 100;
  if (!(amt > 0)) throw new Error('Suma musí byť väčšia ako 0.');
  if (amt > 1e9) throw new Error('Suma je príliš vysoká.');
  const date = parseDate_(r.date, tz);
  if (!date) throw new Error('Neplatný dátum.');
  const dp = date.split('-'), dim = new Date(+dp[0], +dp[1], 0).getDate();
  if (+dp[0] < 2000 || +dp[0] > 2100 || +dp[1] < 1 || +dp[1] > 12 || +dp[2] < 1 || +dp[2] > dim) throw new Error('Neplatný dátum.');
  return {
    date: date, type: r.type === 'Príjem' ? 'Príjem' : 'Výdavok',
    cat: String(r.cat || '').trim(), desc: cap_(r.desc), amt: amt, note: cap_(String(r.note || '').slice(0, 500))
  };
}


/* ---------- vlastný rýchly výber ---------- */

// Zoznam rýchlych položiek: { 'Výdavok': [{name, cat, amt}], 'Príjem': [...] }. Prázdny typ = automatický výber z histórie.
function readQuick_(sh) {
  const out = { 'Výdavok': [], 'Príjem': [] };
  const q = sh.ss.getSheetByName(SHEET_QUICK);
  if (!q || q.getLastRow() < 2) return out;
  q.getRange(2, 1, q.getLastRow() - 1, 4).getValues().forEach(function (r) {
    const name = String(r[1] || '').trim();
    if (!name) return;
    const t = String(r[0]) === 'Príjem' ? 'Príjem' : 'Výdavok';
    out[t].push({ name: name, cat: String(r[2] || '').trim(), amt: r[3] === '' ? null : toNum_(r[3]) });
  });
  return out;
}

// Uloží celý zoznam rýchlych položiek naraz. c = { items: [{type, name, cat, amt}] }
function saveQuick(c) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = ensureSheets_();
    const items = (c && c.items) || [];
    const out = [], count = { 'Výdavok': 0, 'Príjem': 0 };
    items.forEach(function (it) {
      const name = cap_(it.name).slice(0, 40);
      if (!name) return;
      const type = it.type === 'Príjem' ? 'Príjem' : 'Výdavok';
      if (count[type] >= 30) return;
      count[type]++;
      let amt = '';
      if (it.amt !== null && it.amt !== undefined && String(it.amt).trim() !== '') {
        const n = Math.round(toNum_(it.amt) * 100) / 100;
        if (n > 0) amt = n;
      }
      out.push([type, name, String(it.cat || '').trim(), amt]);
    });
    let q = sh.ss.getSheetByName(SHEET_QUICK);
    if (!q) {
      q = sh.ss.insertSheet(SHEET_QUICK);
      q.getRange(1, 1, 1, QUICK_HEAD.length).setValues([QUICK_HEAD]).setFontWeight('bold');
      q.setFrozenRows(1);
    }
    const last = q.getLastRow();
    if (last > 1) q.getRange(2, 1, last - 1, QUICK_HEAD.length).clearContent();
    if (out.length) q.getRange(2, 1, out.length, QUICK_HEAD.length).setValues(out);
    return readQuick_(sh);
  } finally { lock.releaseLock(); }
}


// ---- Nastavenia zdieľané medzi zariadeniami (uložené v Script properties, nie v Tabuľke) ----
const SETTINGS_KEY = 'uc_settings';
const SETTING_KEYS = ['hideBig'];

function readSettings_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(SETTINGS_KEY) || '{}') || {}; } catch (e) { return {}; }
}

// c = {key, value}; povolené kľúče sú len v SETTING_KEYS, hodnota je '1' alebo '0'
function saveSetting(c) {
  const key = String((c && c.key) || '');
  if (SETTING_KEYS.indexOf(key) < 0) throw new Error('Neznáme nastavenie.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const s = readSettings_();
    s[key] = (c.value === '1' || c.value === 1 || c.value === true) ? '1' : '0';
    PropertiesService.getScriptProperties().setProperty(SETTINGS_KEY, JSON.stringify(s));
    return s;
  } finally { lock.releaseLock(); }
}
