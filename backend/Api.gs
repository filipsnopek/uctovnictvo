/**
 * Domáce účtovníctvo – API a prihlásenie.
 *
 * Aplikácia (frontend) beží na GitHub Pages a s týmto skriptom sa rozpráva cez POST (JSON).
 * Skript beží pod VAŠÍM účtom (Execute as: Me), preto si prístup stráži sám:
 *   1. používateľ sa v aplikácii prihlási cez Google (tlačidlo „Prihlásiť sa“),
 *   2. skript overí Google token a skontroluje, či je e-mail na zozname ALLOWED_EMAILS,
 *   3. vydá podpísaný prístupový kľúč (platí SESSION_DAYS dní), ktorý aplikácia posiela s každým volaním.
 * Bez platného kľúča skript nevráti žiadne dáta. Zrušenie prístupu = odstrániť e-mail zo zoznamu.
 *
 * DÔLEŽITÉ: tento skript nesmie nikdy vracať stránku cez HtmlService (doGet nižšie vracia len krátky JSON).
 * Inak by sa dali funkcie volať cez google.script.run bez prihlásenia.
 */

// ====== NASTAVENIE (vyplň a ulož) ======
// E-maily, ktoré smú aplikáciu používať (malými písmenami). Zvyčajne dva: ty a manželka.
const ALLOWED_EMAILS = ['SEM_TVOJ_EMAIL@gmail.com', 'SEM_EMAIL_MANZELKY@gmail.com'];
// Client ID z Google Cloud Console (OAuth client typu Web application), končí na .apps.googleusercontent.com
const GOOGLE_CLIENT_ID = 'SEM_VLOZ_CLIENT_ID.apps.googleusercontent.com';
// Ako dlho zostane zariadenie prihlásené
const SESSION_DAYS = 30;
// =======================================

function doGet() {
  return json_({ ok: true, app: 'domace-uctovnictvo' });
}

function doPost(e) {
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (req.fn === 'login') return json_({ ok: true, data: login_(req.idToken) });

    verifySession_(req.token);
    const fns = apiFuncs_();
    // len vlastné kľúče: inak by sa dalo volať aj 'constructor', 'toString' a podobne
    if (!Object.prototype.hasOwnProperty.call(fns, req.fn)) throw new Error('Neznáma funkcia.');
    const f = fns[req.fn];
    return json_({ ok: true, data: req.arg === undefined || req.arg === null ? f() : f(req.arg) });
  } catch (err) {
    return json_({ ok: false, code: err.code || 'error', error: String(err && err.message ? err.message : err) });
  }
}

function apiFuncs_() {
  return {
    getInitialData: getInitialData,
    addRecord: addRecord, updateRecord: updateRecord, deleteRecord: deleteRecord, bulkRecords: bulkRecords,
    addCategory: addCategory, updateCategory: updateCategory, saveQuick: saveQuick, deleteCategory: deleteCategory, saveSetting: saveSetting,
    saveRecurring: saveRecurring, deleteRecurring: deleteRecurring,
    backupInfo: backupInfo, restoreBackup: restoreBackup, setItemIcon: setItemIcon
  };
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function authError_(msg) {
  const err = new Error(msg);
  err.code = 'auth';
  return err;
}

function allowed_(email) {
  const mail = String(email || '').trim().toLowerCase();
  return !!mail && ALLOWED_EMAILS.some(function (a) { return String(a).trim().toLowerCase() === mail; });
}

/** Overí Google ID token a vydá podpísaný prístupový kľúč. */
function login_(idToken) {
  if (!idToken || typeof idToken !== 'string' || idToken.length > 4000) throw authError_('Prihlásenie zlyhalo.');
  const res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken),
    { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw authError_('Google neoverilo prihlásenie. Skús to znova.');
  const t = JSON.parse(res.getContentText());
  const issOk = t.iss === 'accounts.google.com' || t.iss === 'https://accounts.google.com';
  const expOk = Number(t.exp) * 1000 > Date.now();
  if (t.aud !== GOOGLE_CLIENT_ID || !issOk || !expOk || String(t.email_verified) !== 'true') {
    throw authError_('Prihlásenie sa nepodarilo overiť.');
  }
  if (!allowed_(t.email)) throw authError_('Tento účet (' + t.email + ') nemá prístup.');
  const exp = Date.now() + SESSION_DAYS * 86400000;
  const payload = Utilities.base64EncodeWebSafe(
    JSON.stringify({ e: String(t.email).toLowerCase(), n: String(t.given_name || t.name || '').slice(0, 40), x: exp }),
    Utilities.Charset.UTF_8);
  return { token: payload + '.' + sign_(payload), email: String(t.email).toLowerCase(), name: String(t.given_name || t.name || ''), exp: exp };
}

/** Overí prístupový kľúč (podpis, platnosť, zoznam povolených e-mailov). */
function verifySession_(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 2) throw authError_('Prihlás sa.');
  if (!safeEq_(parts[1], sign_(parts[0]))) throw authError_('Neplatné prihlásenie.');
  let p;
  try { p = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString()); }
  catch (err) { throw authError_('Neplatné prihlásenie.'); }
  if (!p || !p.x || Number(p.x) < Date.now()) throw authError_('Prihlásenie vypršalo, prihlás sa znova.');
  if (!allowed_(p.e)) throw authError_('Tento účet nemá prístup.');
  return { email: String(p.e), name: String(p.n || '') };
}

function sign_(payload) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(payload, secret_()));
}

function secret_() {
  const props = PropertiesService.getScriptProperties();
  let s = props.getProperty('SESSION_SECRET');
  if (!s) {
    s = Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid();
    props.setProperty('SESSION_SECRET', s);
  }
  return s;
}

function safeEq_(a, b) {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

/**
 * Spusti raz z editora po vyplnení nastavenia vyššie: Google si vypýta povolenia (okrem iného na volanie
 * externých služieb – overenie prihlásenia) a vytvorí tajný kľúč pre prístupové kľúče.
 */
function nastavPristup() {
  secret_();
  const emails = ALLOWED_EMAILS.filter(function (m) { return m.indexOf('SEM_') !== 0; });
  if (!emails.length) throw new Error('Doplň ALLOWED_EMAILS.');
  if (GOOGLE_CLIENT_ID.indexOf('SEM_') === 0) throw new Error('Doplň GOOGLE_CLIENT_ID.');
  UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=test', { muteHttpExceptions: true });
  return 'Hotovo – povolené e-maily: ' + emails.join(', ');
}
