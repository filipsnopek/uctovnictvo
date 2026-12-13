/* Domáce účtovníctvo – aplikácia (beží na GitHub Pages, dáta cez Apps Script API). */

/* ====================== stav a pomocné funkcie ====================== */
var MONTHS=['Január','Február','Marec','Apríl','Máj','Jún','Júl','August','September','Október','November','December'];
var MONTHS_G=['januára','februára','marca','apríla','mája','júna','júla','augusta','septembra','októbra','novembra','decembra'];
var MS=['Jan','Feb','Mar','Apr','Máj','Jún','Júl','Aug','Sep','Okt','Nov','Dec'];
var WD=['Nedeľa','Pondelok','Utorok','Streda','Štvrtok','Piatok','Sobota'];
var S={recs:[],cats:[],rules:[],today:'',tab:'dash',mode:'month',y:0,m:0,hideBig:false,loaded:false,
  addType:'Výdavok',flt:{q:'',type:'',cats:[]},limit:100,bd:{by:'item',type:'Výdavok'},tbl:false,sel:{},selOn:false,idx:null,chartCat:'',fopen:false};
var $=function(s,r){return (r||document).querySelector(s)};
var $$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
var eurF=new Intl.NumberFormat('sk-SK',{style:'currency',currency:'EUR'});
var eur=function(v){return eurF.format(Math.abs(v||0))};
var eurF0=new Intl.NumberFormat('sk-SK',{style:'currency',currency:'EUR',maximumFractionDigits:0});
var eur0=function(v){return eurF0.format(Math.abs(v||0))};
var sgn=function(v){return (v<0?'−':'+')+eur(v)};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
/* ====================== API a prihlásenie (GitHub Pages + Apps Script) ====================== */
var CFG=window.APP_CONFIG||{};
var SESS_KEY='uc_sess',memSess=null;
function getSess(){
  var s=memSess;
  try{s=JSON.parse(localStorage.getItem(SESS_KEY)||'null')||s}catch(e){}
  return s&&s.token&&s.exp>Date.now()?s:null;
}
function setSess(s){memSess=s;try{localStorage.setItem(SESS_KEY,JSON.stringify(s))}catch(e){}}
function clearSess(){memSess=null;try{localStorage.removeItem(SESS_KEY)}catch(e){}}
function netErr(){return new Error('Nepodarilo sa spojiť s API. Skontroluj pripojenie, adresu apiUrl v config.js a či má nasadenie v Apps Scripte prístup „Anyone“.')}
function authErr(m){var e=new Error(m);e.auth=true;return e}
/** Zavolá funkciu na serveri s prihlasovacím kľúčom. */
function run(fn,arg){
  var s=getSess();
  if(!s){showLogin();return Promise.reject(authErr('Najprv sa prihlás.'))}
  if(fn==='getInitialData')return runRaw(fn,arg,s);
  /* zápis: pamätáme si, že prebieha, aby sa neprepísal staršími údajmi zo servera */
  S.pend=(S.pend||0)+1;S.mutAt=Date.now();
  function done(){S.pend=Math.max(0,(S.pend||1)-1);S.mutAt=Date.now()}
  return runRaw(fn,arg,s).then(function(r){done();return r},function(e){done();throw e});
}
function runRaw(fn,arg,s){
  return fetch(CFG.apiUrl,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({fn:fn,arg:arg,token:s.token}),redirect:'follow'})
    .catch(function(){throw netErr()})
    .then(function(r){return r.json().catch(function(){throw new Error('Server neodpovedal správne.')})})
    .then(function(j){
      if(!j.ok){
        if(j.code==='auth'){lock('Prihlás sa znova.');throw authErr(j.error||'Prihlás sa znova.')}
        throw new Error(j.error||'Chyba servera.');
      }
      return j.data;
    });
}
/** Zamkne appku: zmaže dáta z pamäte a ukáže prihlásenie. */
function lock(msg){
  ls('alcred','');alHide();clearSess();dropCache();syncBar(false);S.loaded=false;S.recs=[];S.rules=[];S.cats=[];S.quick={};S.idx=null;
  $('#app').innerHTML='';$('#qa').innerHTML='';$('#acct').innerHTML='';$('#snav').innerHTML='';$('#tnav').innerHTML='';$('#fab').hidden=true;
  $('#layer').innerHTML='';document.body.style.overflow='';
  showLogin(msg);
}
var gisP=null;
function loadGis(){
  return gisP||(gisP=new Promise(function(ok,fail){
    var el=document.createElement('script');el.src='https://accounts.google.com/gsi/client';el.async=true;
    el.onload=function(){ok()};el.onerror=function(){gisP=null;fail(new Error('Nepodarilo sa načítať prihlásenie Google. Skontroluj pripojenie.'))};
    document.head.appendChild(el);
  }));
}
function showLogin(msg){
  $('#login').hidden=false;$('#lerr').textContent=msg||'';
  if(/SEM_/.test(CFG.clientId||'')||/SEM_/.test(CFG.apiUrl||'')||!CFG.apiUrl){$('#lerr').textContent='V súbore config.js ešte chýba adresa API alebo Client ID.';return Promise.resolve()}
  if(!/^[\w.-]+\.apps\.googleusercontent\.com$/.test(CFG.clientId||'')){$('#lerr').textContent='Client ID v config.js vyzerá nesprávne (má končiť na .apps.googleusercontent.com).';return Promise.resolve()}
  return loadGis().then(function(){
    google.accounts.id.initialize({client_id:CFG.clientId,callback:onCred,auto_select:false,use_fedcm_for_prompt:true});
    $('#gbtn').innerHTML='';
    var th=document.documentElement.getAttribute('data-theme'),dk=th==='dark'||(!th&&window.matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches);
    google.accounts.id.renderButton($('#gbtn'),{theme:dk?'filled_black':'outline',size:'large',text:'signin_with',shape:'pill',locale:'sk',width:280});
  }).catch(function(e){$('#lerr').textContent=errMsg(e)});
}
function onCred(resp){
  $('#lerr').textContent='Overujem…';
  fetch(CFG.apiUrl,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({fn:'login',idToken:resp.credential})})
    .then(function(r){return r.json().catch(function(){throw new Error('Server neodpovedal správne.')})})
    .then(function(j){
      if(!j.ok)throw new Error(j.error||'Prihlásenie zlyhalo.');
      try{var pl=JSON.parse(decodeURIComponent(escape(atob(resp.credential.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))));if(pl.picture&&/^https:\/\//.test(pl.picture))j.data.pic=pl.picture}catch(_){}
      setSess(j.data);$('#login').hidden=true;$('#lerr').textContent='';load();
    })
    .catch(function(e){var m=errMsg(e);$('#lerr').textContent=m==='Failed to fetch'?netErr().message:m});
}
function avatar(s){
  var ini=(s.name||s.email||'?').trim().charAt(0).toLocaleUpperCase('sk');
  return '<i class="av" aria-hidden="true">'+esc(ini)+(s.pic?'<img src="'+esc(s.pic)+'" alt="" referrerpolicy="no-referrer" onerror="this.remove()">':'')+'</i>';
}
function renderAcct(){
  var s=getSess();if(!s){$('#acct').innerHTML='';return}
  $('#acct').innerHTML='<div class="acct-r">'+avatar(s)+'<div class="acct-t"><b title="'+esc(s.email)+'">'+esc(s.name||s.email)+'</b><span>'+esc(s.email)+'</span></div></div><button type="button" class="lnk act" data-a="logout">'+ic('logout')+'Odhlásiť sa</button>';
}
function buzz(n){try{if(navigator.vibrate)navigator.vibrate(n)}catch(e){}}
function uid(){return 'r'+(window.crypto&&crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random()).replace(/-/g,'').slice(0,11)}
function parseAmt(s){var n=parseFloat(String(s).replace(/\s/g,'').replace(',','.'));return isNaN(n)?0:Math.round(n*100)/100}
function sortRecs(a){return a.slice().sort(function(x,y){return x.date<y.date?1:x.date>y.date?-1:(y.n||0)-(x.n||0)})}
function errMsg(e){return (e&&e.message?e.message:String(e)).replace(/^Error:\s*/,'')}
function nextN(){return S.recs.reduce(function(m,r){return Math.max(m,r.n||0)},0)+1}
function addDays(s,n){var p=s.split('-'),d=new Date(Date.UTC(+p[0],+p[1]-1,+p[2]+n));return d.toISOString().slice(0,10)}
var mql=window.matchMedia('(min-width:1000px)');var isDesk=function(){return mql.matches};

var P={logout:'M10 4H5v16h5M15 8l4 4-4 4M19 12H9',checks:'M4 5h16v14H4zM8 12.5l3 3 5-6',trendup:'M3 17l6-6 4 4 8-8M15 7h6v6',lock:'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',cal:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',pause:'M9 5v14M15 5v14',copy:'M9 9h10v10H9zM5 15V5h10',home:'M3 11l9-8 9 8M5 9.5V20h14V9.5M10 20v-6h4v6',plus:'M12 5v14M5 12h14',chart:'M5 20v-8M12 20V5M19 20v-12',list:'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
 gear:'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
 chev:'M9 6l6 6-6 6',filter:'M3 5h18l-7 8v6l-4-2v-4L3 5z',grip:'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',bolt:'M13 2L4 14h7l-1 8 9-12h-7l1-8z',
 eyeoff:'M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A9.8 9.8 0 0 1 12 5c5 0 8.5 4 9.5 7a13 13 0 0 1-2.6 3.8M6.1 6.1A13 13 0 0 0 2.5 12c1 3 4.5 7 9.5 7a9.6 9.6 0 0 0 4.1-.9',
 check:'M5 12.5l4.5 4.5L19 7.5',refresh:'M20 11a8 8 0 0 0-14.3-4.5M4 4v3.5h3.5M4 13a8 8 0 0 0 14.3 4.5M20 20v-3.5h-3.5',
 repeat:'M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3',edit:'M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4',
 trash:'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.5-4.5',
 close:'M6 6l12 12M18 6L6 18',up:'M12 19V5M5 12l7-7 7 7',down:'M12 5v14M19 12l-7 7-7-7',inbox:'M3 13l3-8h12l3 8M3 13v6h18v-6M3 13h5l1 3h6l1-3h5',tag:'M3 12V4h8l10 10-8 8L3 12zM7.5 8h.01',wifi:'M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0M12 19h.01'};
function ic(n){return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="'+P[n]+'"/></svg>'}
var CI={
 cart:{e:['🛒'],g:'food',d:'<path d="M3 4h2.2l2.3 11h10.3l1.9-7.5H6"/><circle cx="9.5" cy="19.2" r="1.3"/><circle cx="16.8" cy="19.2" r="1.3"/>'},
 dining:{e:['🍽️','🍽'],g:'food',d:'<path d="M6 3v6a2 2 0 0 0 4 0V3M8 11v10M17 21V3c-2.4 1.4-3.5 4-3.5 7.2V14H17"/>'},
 coffee:{e:['☕'],g:'food',d:'<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9zM16 10h1.6a2.4 2.4 0 0 1 0 4.8H16M7.5 3v2.5M11 3v2.5"/>'},
 car:{e:['🚗'],g:'move',d:'<path d="M5 17H3.5v-5L5.6 7h12.8l2.1 5v5H19M5 12h14M9.2 17h5.6"/><circle cx="7.2" cy="17" r="2"/><circle cx="16.8" cy="17" r="2"/>'},
 fuel:{e:['⛽'],g:'move',d:'<path d="M4 21V5.5A2.5 2.5 0 0 1 6.5 3h5A2.5 2.5 0 0 1 14 5.5V21M3 21h12M14 9.5h2.3a1.7 1.7 0 0 1 1.7 1.7v4.1a1.5 1.5 0 0 0 3 0V8.5L18.5 6M6.5 8h5"/>'},
 bus:{e:['🚌'],g:'move',d:'<path d="M5.5 3h13A1.5 1.5 0 0 1 20 4.5V17a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17V4.5A1.5 1.5 0 0 1 5.5 3zM4 11h16M7 18.5V21M17 18.5V21M7.5 14.8h.01M16.5 14.8h.01"/>'},
 plane:{e:['✈️','✈'],g:'move',d:'<path d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>'},
 home:{e:['🏠'],g:'home',d:'<path d="M3 11.5L12 4l9 7.5M5.5 10v10.5h13V10M10 20.5v-6h4v6"/>'},
 tool:{e:['🔧'],g:'home',d:'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9l-3.8 3.8z"/>'},
 bulb:{e:['💡'],g:'home',d:'<path d="M9.5 17.5h5M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>'},
 wifi:{e:['📶'],g:'home',d:'<path d="M2.5 9a15 15 0 0 1 19 0M5.5 12.5a10.5 10.5 0 0 1 13 0M8.6 16a6 6 0 0 1 6.8 0M12 19.5h.01"/>'},
 box:{e:['📦'],g:'other',d:'<path d="M21 8l-9-5-9 5v8l9 5 9-5V8zM3.3 7.7L12 12.6l8.7-4.9M12 12.6V21.5"/>'},
 shirt:{e:['👕'],g:'other',d:'<path d="M8.5 3L3 5.6l1.6 4.2 3-.9V20h8.8V8.9l3 .9L21 5.6 15.5 3a3.6 3.6 0 0 1-7 0z"/>'},
 pill:{e:['💊'],g:'health',d:'<path d="M10.5 20.5l10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7zM8.5 8.5l7 7"/>'},
 heart:{e:['❤️','💗'],g:'health',d:'<path d="M12 20.5s-8-4.8-8-11A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5c0 6.2-8 11-8 11z"/>'},
 hair:{e:['💇'],g:'health',d:'<circle cx="6" cy="6.5" r="2.6"/><circle cx="6" cy="17.5" r="2.6"/><path d="M20 4.5L8.2 15.6M20 19.5L8.2 8.4M12.5 12L9 12"/>'},
 phone:{e:['📱'],g:'home',d:'<path d="M7.5 2.5h9a1 1 0 0 1 1 1v17a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-17a1 1 0 0 1 1-1zM11 18h2"/>'},
 ticket:{e:['🎟️','🎟','🎫'],g:'fun',d:'<path d="M3 9.2a2.8 2.8 0 0 0 0 5.6V18a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-3.2a2.8 2.8 0 0 1 0-5.6V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v3.2zM14.5 5v2M14.5 11v2M14.5 17v2"/>'},
 music:{e:['🎵'],g:'fun',d:'<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'},
 ball:{e:['⚽'],g:'fun',d:'<circle cx="12" cy="12" r="9"/><path d="M12 7.8l3.7 2.7-1.4 4.3H9.7l-1.4-4.3zM12 3v4.8M15.7 10.5L20.4 9M14.3 14.8l2.8 3.9M9.7 14.8l-2.8 3.9M8.3 10.5L3.6 9"/>'},
 book:{e:['📚','📖'],g:'fun',d:'<path d="M4 19.5V5a2 2 0 0 1 2-2h13.5v14H6a2 2 0 0 0-2 2zM4 19.5A2 2 0 0 0 6 21.5h13.5V17M8.5 7.5h6"/>'},
 gift:{e:['🎁'],g:'fun',d:'<path d="M20 11.5V21H4v-9.5M2.5 7.5h19v4h-19zM12 21V7.5M12 7.5H8a2.3 2.3 0 0 1 0-4.6C10.8 2.9 12 7.5 12 7.5zM12 7.5h4a2.3 2.3 0 0 0 0-4.6C13.2 2.9 12 7.5 12 7.5z"/>'},
 baby:{e:['👶'],g:'health',d:'<circle cx="12" cy="12" r="9"/><path d="M9 14.5c.8 1 1.8 1.5 3 1.5s2.2-.5 3-1.5M9.2 10.5h.01M14.8 10.5h.01M12 3c-.2 1.6.8 2.6 2.2 2.8"/>'},
 paw:{e:['🐾'],g:'health',d:'<circle cx="5.5" cy="11" r="1.8"/><circle cx="9.5" cy="6" r="1.8"/><circle cx="14.5" cy="6" r="1.8"/><circle cx="18.5" cy="11" r="1.8"/><path d="M12 12c-3 0-6 3.2-6 5.6 0 1.8 1.6 2.4 3 2.4 1.2 0 2-.5 3-.5s1.8.5 3 .5c1.4 0 3-.6 3-2.4 0-2.4-3-5.6-6-5.6z"/>'},
 shield:{e:['🛡️','🛡'],g:'other',d:'<path d="M12 21.5s8-3.8 8-9.7V5.2L12 2.5 4 5.2v6.6c0 5.9 8 9.7 8 9.7zM8.7 12l2.3 2.3 4.3-4.6"/>'},
 trend:{e:['📈'],g:'money',d:'<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>'},
 work:{e:['💼'],g:'money',d:'<path d="M3.5 8h17v12h-17zM8.5 8V5.5a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1V8M3.5 13.5h17M11 13.5h2"/>'},
 coins:{e:['💰','💵'],g:'money',d:'<circle cx="12" cy="12" r="9"/><path d="M14.7 9.2c-.4-1-1.4-1.6-2.7-1.6-1.5 0-2.6.8-2.6 2 0 2.9 5.2 1.4 5.2 4.1 0 1.2-1.1 2.1-2.6 2.1-1.2 0-2.3-.6-2.7-1.7M12 6v1.6M12 16.4V18"/>'},
 back:{e:['↩️','↩'],g:'money',d:'<path d="M9 14L4 9l5-5M4 9h9.5a6 6 0 0 1 0 12H10"/>'},
 tag:{e:['🏷️','🏷'],g:'other',d:'<path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4zM7.5 7.5h.01"/>'},
 grad:{e:['🎓'],g:'fun',d:'<path d="M2 9l10-5 10 5-10 5zM6 11.2V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.8M22 9v6"/>'},
 users:{e:['👨\u200d👩\u200d👧','👪'],g:'health',d:'<circle cx="9" cy="8" r="3.2"/><path d="M2.8 20v-1.2a5 5 0 0 1 5-5h2.4a5 5 0 0 1 5 5V20M16 4.9a3.2 3.2 0 0 1 0 6.2M18.5 14.2a5 5 0 0 1 2.7 4.6V20"/>'},
 repeat:{e:['🔁','🔄'],g:'money',d:'<path d="M17 3l3.5 3.5L17 10M3.5 11V9.5A3 3 0 0 1 6.5 6.5h14M7 21l-3.5-3.5L7 14M20.5 13v1.5a3 3 0 0 1-3 3h-14"/>'},
 trenddown:{e:['📉'],g:'money',d:'<path d="M3 7l6 6 4-4 8 8M15 17h6v-6"/>'},
 pin:{e:['📌'],g:'other',d:'<path d="M12 16.5V22M8.5 3h7l-1 6.2 3 3.3v1.5h-11v-1.5l3-3.3z"/>'}
};

var E2K={};Object.keys(CI).forEach(function(k){CI[k].e.forEach(function(e){E2K[e]=k})});
function iconKey(v){return CI[v]?v:(E2K[v]||E2K[String(v||'').replace(/\uFE0F/g,'')]||null)}
function catIc(v){var k=iconKey(v);return k?'<svg class="ci" viewBox="0 0 24 24" aria-hidden="true">'+CI[k].d+'</svg>':'<svg class="ci" viewBox="0 0 24 24" aria-hidden="true">'+CI.pin.d+'</svg>'}
function tileH(v){var k=iconKey(v);return '<span class="tile hue-'+(k?CI[k].g:'other')+'">'+catIc(v)+'</span>'}
function iconTxt(v){var k=iconKey(v);return k?CI[k].e[0]:(v||'📌')}

/* ====================== kategórie a história ====================== */
function cselHtml(attrs,type,value,all){
  return '<div class="csel" data-ctype="'+esc(type||'')+'" data-call="'+esc(all||'')+'"><input type="hidden" '+attrs+' value="'+esc(value||'')+'"><button type="button" class="inp selbtn" data-cs="1" aria-haspopup="dialog">'+cselLabel(type,value,all)+ic('down')+'</button></div>';
}
function cselCats(type){return type?catsOf(type):catsOf('Výdavok').concat(catsOf('Príjem'))}
function cselLabel(type,value,all){
  var c=cselCats(type).filter(function(x){return x.name===value})[0];
  return '<span class="csl">'+(c?catIc(c.icon)+'<span>'+esc(c.name)+'</span>':'<span>'+esc(all||'Vyber kategóriu')+'</span>')+'</span>';
}
function cselSet(inp,type,value){var w=inp.closest('.csel');w.setAttribute('data-ctype',type||'');inp.value=value||'';w.querySelector('.selbtn').innerHTML=cselLabel(type,value,w.getAttribute('data-call'))+ic('down')}
function cselOpen(btn){
  var w=btn.closest('.csel'),inp=w.querySelector('input'),type=w.getAttribute('data-ctype'),all=w.getAttribute('data-call'),list=cselCats(type);
  openModal('Kategória',function(root,close){
    var rows=(all?[{name:'',all:true}]:[]).concat(list);
    root.innerHTML='<div class="cs-list">'+rows.map(function(c){var on=c.name===inp.value;
      return '<button type="button" class="cs-row'+(on?' on':'')+'" data-n="'+esc(c.name)+'">'+(c.all?'<span class="tile hue-other">'+ic('list')+'</span>':tileH(c.icon))+'<span class="cs-n">'+esc(c.all?all:c.name)+'</span>'+(on?ic('check'):'')+'</button>'}).join('')+'</div>';
    root.addEventListener('click',function(e){
      var r=e.target.closest('.cs-row');if(!r)return;
      inp.value=r.getAttribute('data-n');btn.innerHTML=cselLabel(type,inp.value,all)+ic('down');
      close();inp.dispatchEvent(new Event('change',{bubbles:true}));
    });
  });
}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.selbtn[data-cs]');if(b){e.preventDefault();cselOpen(b)}});
function cmsLabel(type,sel){
  var l=cselCats(type).filter(function(c){return sel.indexOf(c.name)>=0});
  if(!l.length)return '<span class="csl"><span>Všetky kategórie</span></span>';
  return '<span class="csl">'+(l.length===1?catIc(l[0].icon)+'<span>'+esc(l[0].name)+'</span>':'<span>'+esc(l[0].name)+'</span><b class="cms-n">+'+(l.length-1)+'</b>')+'</span>';
}
function cmsHtml(type,sel){return '<div class="csel" data-multi="1"><button type="button" class="inp selbtn" data-cm="1" aria-haspopup="dialog">'+cmsLabel(type,sel)+ic('down')+'</button></div>'}
function cmsOpen(btn){
  var type=S.flt.type,list=cselCats(type);
  openModal('Kategórie',function(root,close){
    function cnt(){return S.flt.cats.length}
    root.innerHTML='<div class="cs-list">'+list.map(function(c){var on=S.flt.cats.indexOf(c.name)>=0;
      return '<button type="button" class="cs-row'+(on?' on':'')+'" role="checkbox" aria-checked="'+on+'" data-n="'+esc(c.name)+'">'+tileH(c.icon)+'<span class="cs-n">'+esc(c.name)+'</span><span class="cm-box">'+ic('check')+'</span></button>'}).join('')+'</div>'+
      '<div class="acts cm-acts"><button type="button" class="btn ghost" data-k="clr">Zrušiť výber</button><button type="button" class="btn primary" data-k="ok"></button></div>';
    var ok=$('[data-k="ok"]',root),cl=$('[data-k="clr"]',root);
    function sync(){ok.textContent=cnt()?'Použiť ('+cnt()+')':'Hotovo';cl.disabled=!cnt();btn.innerHTML=cmsLabel(type,S.flt.cats)+ic('down');S.limit=100;drawList();var n=(S.flt.type?1:0)+(S.flt.cats.length?1:0)+(S.mode!=='month'?1:0),fb=$('.fbtn');if(fb){fb.classList.toggle('on',S.fopen||!!n);var ci=$('.fcnt',fb);if(n){if(!ci){ci=document.createElement('i');ci.className='fcnt';fb.appendChild(ci)}ci.textContent=n}else if(ci)ci.remove()}}
    sync();
    root.addEventListener('click',function(e){
      var k=e.target.closest('[data-k]');
      if(k){if(k.getAttribute('data-k')==='clr'){S.flt.cats=[];$$('.cs-row',root).forEach(function(r){r.classList.remove('on');r.setAttribute('aria-checked','false')});sync()}else close();return}
      var r=e.target.closest('.cs-row');if(!r)return;
      var n=r.getAttribute('data-n'),i=S.flt.cats.indexOf(n);
      if(i>=0)S.flt.cats.splice(i,1);else S.flt.cats.push(n);
      var on=i<0;r.classList.toggle('on',on);r.setAttribute('aria-checked',on?'true':'false');sync();
    });
  });
}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.selbtn[data-cm]');if(b){e.preventDefault();cmsOpen(b)}});
function catMeta(type,name){
  for(var i=0;i<S.cats.length;i++){var c=S.cats[i];if(c.type===type&&c.name===name)return c}
  return {type:type,name:name,icon:'pin',big:false};
}
function fallbackCat(t){return t==='Príjem'?'Ostatné príjmy':'Ostatné'}
function catsOf(type){
  var cnt={};S.recs.forEach(function(r){if(r.type===type)cnt[r.cat]=(cnt[r.cat]||0)+1});
  return S.cats.filter(function(c){return c.type===type}).sort(function(a,b){return (cnt[b.name]||0)-(cnt[a.name]||0)});
}
function cap(s){s=String(s||'').trim();return s?s.charAt(0).toLocaleUpperCase('sk')+s.slice(1):s}
function base(d){return d.replace(/\s*\(.*$/,'').trim()}
function buildIdx(){
  var idx={V:{},P:{}},full={V:{},P:{}};
  sortRecs(S.recs).forEach(function(r){
    var t=r.type==='Príjem'?'P':'V',b=base(r.desc);if(!b)return;
    var k=b.toLowerCase(),o=idx[t][k]||(idx[t][k]={name:b,n:0,cats:{},amts:[]});
    o.n++;o.cats[r.cat]=(o.cats[r.cat]||0)+1;if(o.amts.length<3)o.amts.push(r.amt);
    var f=r.desc.trim();if(f)full[t][f]=(full[t][f]||0)+1;
  });
  S.idx=idx;
  ['V','P'].forEach(function(t){
    var arr=Object.keys(full[t]).sort(function(a,b){return full[t][b]-full[t][a]}).slice(0,400);
    $('#dl'+t).innerHTML=arr.map(function(x){return '<option value="'+esc(x)+'">'}).join('');
  });
}
function suggest(type,text){
  var o=S.idx[type==='Príjem'?'P':'V'][base(text).toLowerCase()];if(!o)return null;
  var best=null,bn=0;for(var c in o.cats)if(o.cats[c]>bn){best=c;bn=o.cats[c]}
  var fixed=o.amts.length>=3&&o.amts[0]===o.amts[1]&&o.amts[1]===o.amts[2]?o.amts[0]:null;
  return {cat:best,amt:fixed};
}
function autoQuick(type){
  var o=S.idx[type==='Príjem'?'P':'V'];
  return Object.keys(o).map(function(k){return o[k]}).sort(function(a,b){return b.n-a.n}).slice(0,10).map(function(x){
    var s=suggest(type,x.name);return {name:x.name,cat:s&&s.cat||'',amt:s&&s.amt!=null?s.amt:null}});
}
function topQuick(type){
  var mine=(S.quick||{})[type];
  return mine&&mine.length?mine:autoQuick(type);
}
function hasMyQuick(type){var m=(S.quick||{})[type];return !!(m&&m.length)}

/* ====================== obdobie ====================== */
function inPeriod(r){
  if(S.mode==='all')return true;
  var p=S.mode==='month'?S.y+'-'+('0'+S.m).slice(-2):String(S.y);
  return r.date.indexOf(p)===0;
}
function visible(r){return !(S.hideBig&&catMeta(r.type,r.cat).big)}
function periodLabel(){return S.mode==='month'?MONTHS[S.m-1]+' '+S.y:S.mode==='year'?'Rok '+S.y:'Všetky záznamy'}
function periodZa(){return S.mode==='month'?'za '+MONTHS[S.m-1].toLowerCase()+' '+S.y:S.mode==='year'?'za rok '+S.y:'za celé obdobie'}
function shift(d){
  if(S.mode==='month'){S.m+=d;if(S.m<1){S.m=12;S.y--}if(S.m>12){S.m=1;S.y++}}
  else if(S.mode==='year')S.y+=d;
}
function sums(fn){var i=0,e=0;S.recs.forEach(function(r){if(!visible(r)||!fn(r))return;if(r.type==='Príjem')i+=r.amt;else e+=r.amt});return {inc:i,exp:e}}
function prevSums(){
  if(S.mode==='month'){var y=S.y,m=S.m-1;if(m<1){m=12;y--}var p=y+'-'+('0'+m).slice(-2);return {s:sums(function(r){return r.date.indexOf(p)===0}),label:MS[m-1]}}
  if(S.mode==='year'){var q=String(S.y-1);return {s:sums(function(r){return r.date.indexOf(q)===0}),label:q}}
  return null;
}
function pnav(){
  return '<div class="pnav"><button class="ibtn bd" data-a="pshift" data-v="-1" aria-label="Predchádzajúce obdobie"'+(S.mode==='all'?' disabled':'')+'>'+ic('left')+'</button><span class="plab">'+periodLabel()+'</span><button class="ibtn bd" data-a="pshift" data-v="1" aria-label="Nasledujúce obdobie"'+(S.mode==='all'?' disabled':'')+'>'+ic('right')+'</button></div>';
}
function periodBar(){
  return '<div class="pbar"><div class="seg" role="group" aria-label="Obdobie">'+[['month','Mesiac'],['year','Rok'],['all','Všetko']].map(function(x){return '<button data-a="pmode" data-v="'+x[0]+'" class="'+(S.mode===x[0]?'on':'')+'">'+x[1]+'</button>'}).join('')+'</div>'+pnav()+'</div>';
}

/* ---- obvyklé výdavky a odhad konca mesiaca ---- */
function mkey(y,m){return y+'-'+(m<10?'0':'')+m}
/* priemer výdavkov z (najviac) troch mesiacov pred daným mesiacom, mesiace bez záznamov sa preskočia */
function baseline(y,m){
  var tot={};
  S.recs.forEach(function(r){
    if(r.type!=='Výdavok'||!visible(r))return;
    var k=r.date.slice(0,7),o=tot[k]||(tot[k]={all:0,cats:{}});o.all+=r.amt;o.cats[r.cat]=(o.cats[r.cat]||0)+r.amt});
  var cur=mkey(y,m),keys=Object.keys(tot).filter(function(k){return k<cur}).sort().slice(-3);
  if(keys.length<2)return null;
  var a={all:0,cats:{},n:keys.length};
  keys.forEach(function(k){a.all+=tot[k].all;for(var c in tot[k].cats)a.cats[c]=(a.cats[c]||0)+tot[k].cats[c]});
  a.all/=keys.length;for(var c in a.cats)a.cats[c]/=keys.length;
  return a;
}
function rnd5(v){return v>=1000?Math.round(v/50)*50:Math.round(v/10)*10}
/* odhad výdavkov do konca aktuálneho mesiaca: na začiatku mesiaca sa opiera o priemer, ku koncu o skutočné tempo */
function forecast(bl){
  var t=S.today.split('-'),y=+t[0],m=+t[1],d=+t[2];
  if(!(S.mode==='month'&&S.y===y&&S.m===m))return '';
  var dim=new Date(y,m,0).getDate(),E=0,k=mkey(y,m);
  S.recs.forEach(function(r){if(r.type==='Výdavok'&&visible(r)&&r.date.slice(0,7)===k)E+=r.amt});
  if(E<=0)return '';
  var up=0;
  S.rules.forEach(function(r){
    if(!r.active||r.type!=='Výdavok'||(S.hideBig&&catMeta(r.type,r.cat).big))return;
    var nd=new Date(nextDue(r).t);if(nd.getFullYear()===y&&nd.getMonth()+1===m&&nd.getDate()>d)up+=r.amt});
  var pace=E/d*dim,w=d/dim,proj;
  if(bl)proj=w*pace+(1-w)*Math.max(bl.all,E);
  else if(d>=7)proj=pace;
  else return '';
  proj=Math.max(proj,E+up);
  var out='<span class="fc">'+ic('trendup')+'<span>Pri tomto tempe minieš do konca mesiaca asi <b class="n">'+eur0(rnd5(proj))+'</b>';
  if(bl&&bl.all>0){
    var ch=Math.round((proj-bl.all)/bl.all*100);
    if(Math.abs(ch)>=5)out+=', <span class="'+(ch>0?'more':'less')+'">o '+Math.abs(ch)+' % '+(ch>0?'viac':'menej')+'</span> ako obvykle';
    else out+=', približne ako obvykle ('+eur0(rnd5(bl.all))+')';
  }
  return out+'.</span></span>';
}
function topCats(bl){
  var g=groups('Výdavok','cat');
  var head='<div class="sec-h"><h2>Kam išli peniaze</h2></div>';
  if(!g.arr.length)return head+emptyState({sm:1,title:'Zatiaľ bez výdavkov',text:'Keď pridáš výdavok, uvidíš tu, na čo sa míňa najviac.'});
  return head+topCatsB(g,bl);
}
/* vodorovne posúvaný rad kariet */
function usualLine(v,avg,inCur){
  if(!(avg>0))return '<span class="hc-u">nová kategória</span>';
  var over=inCur?v>avg:v>avg*1.1,under=!inCur&&v<avg*.9;
  return '<span class="hc-u'+(over?' over':under?' under':'')+'">'+(over?'↑ ':under?'↓ ':'')+'obvykle '+eur0(rnd5(avg))+'</span>';
}
function topCatsB(g,bl){
  var max=g.arr[0].v,inCur=S.mode==='month'&&S.today.slice(0,7)===mkey(S.y,S.m);
  var cards=g.arr.slice(0,15).map(function(o){
    var m=catMeta('Výdavok',o.name);
    return '<button class="hcard" data-a="fcat" data-v="'+esc(o.name)+'" data-t="Výdavok">'+tileH(m.icon)+'<span class="hc-n">'+esc(o.name)+'</span><span class="hc-v n">'+eur(o.v)+'</span>'+(bl?usualLine(o.v,bl.cats[o.name],inCur):'')+'<span class="track"><i style="width:'+Math.max(4,Math.round(o.v/max*100))+'%;background:var(--exp)"></i></span></button>'}).join('');
  return '<div class="hscroll">'+cards+(g.arr.length>3?'<button class="hcard hmore" data-a="tab" data-v="stats">'+ic('chev')+'<span class="hc-n">Všetky</span></button>':'')+'</div>';
}
function renderStats(){
  var big=sortRecs(S.recs).filter(function(r){return r.type==='Výdavok'&&inPeriod(r)&&visible(r)}).sort(function(a,b){return b.amt-a.amt}).slice(0,3);
  if(S.chartCat&&!S.cats.some(function(c){return c.type==='Výdavok'&&c.name===S.chartCat}))S.chartCat='';
  var one=!!S.chartCat;
  $('#app').innerHTML=
   '<div class="head"><h1>Grafy</h1>'+(S.mode==='all'?'':pnav())+'</div>'+
   '<div class="gbar"><div class="seg" role="group" aria-label="Obdobie">'+[['month','Mesiac'],['year','Rok'],['all','Všetko']].map(function(x){return '<button data-a="pmode" data-v="'+x[0]+'" class="'+(S.mode===x[0]?'on':'')+'">'+x[1]+'</button>'}).join('')+'</div>'+
   (S.hideBig?'<button class="lnk act" data-a="tab" data-v="set" title="Zmeniť v Nastaveniach">'+ic('eyeoff')+'Bez investícií a veľkých nákupov</button>':'')+'</div>'+
   '<section class="sec">'+breakdown()+'</section>'+
   '<section class="sec"><div class="sec-h"><h2>'+(S.mode==='month'?'Vývoj v mesiaci '+MONTHS[S.m-1]:'Vývoj v roku '+S.y)+'</h2><button class="ibtn" data-a="tbl" aria-pressed="'+(S.tbl?'true':'false')+'" aria-label="'+(S.tbl?'Skryť tabuľku':'Zobraziť ako tabuľku')+'" title="'+(S.tbl?'Skryť tabuľku':'Zobraziť ako tabuľku')+'">'+ic(S.tbl?'chart':'list')+'</button></div>'+
   (one?'<button class="lnk act cfil" data-a="cclear">'+esc(S.chartCat)+ic('close')+'</button>':'<div class="legend"><span><i class="sw inc"></i>Príjmy</span><span><i class="sw exp"></i>Výdavky</span></div>')+
   '<div id="yr"></div><div id="ysum" class="ysum"></div><div id="ytbl"></div></section>'+
   (big.length?'<section class="sec"><div class="sec-h"><h2>Najväčšie výdavky</h2></div><div class="tbl">'+big.map(txRow).join('')+'</div></section>':'');
  S.chartGrow=S.chartGrow||!!S.anim;drawYear();
}

/* ====================== dialógy a toast ====================== */
function openModal(title,build,o){
  o=o||{};var el=document.createElement('div');el.className='ov'+(o.small?' center':'');
  el.innerHTML='<div class="modal" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><div class="mh"><h3>'+esc(title)+'</h3><button class="ibtn" data-x="1" aria-label="Zavrieť">'+ic('close')+'</button></div><div class="mb"></div></div>';
  $('#layer').appendChild(el);document.body.style.overflow='hidden';
  var prev=document.activeElement;
  function close(){if(!el.parentNode)return;el.remove();if(o.onClose)o.onClose();if(!$('#layer .ov'))document.body.style.overflow='';if(prev&&prev.focus&&document.contains(prev))try{prev.focus()}catch(e){}}
  var t0=Date.now();el.addEventListener('mousedown',function(e){if(o.guard&&Date.now()-t0<o.guard)return;if(e.target===el)close()});
  $('[data-x]',el).onclick=close;
  build($('.mb',el),close);
  var f=$('input:not([type=checkbox]),button.btn',$('.mb',el));if(f&&!o.small&&isDesk())f.focus();
  return close;
}
function confirmDlg(o){
  return new Promise(function(res){
    var done=false;
    openModal(o.title,function(root,close){
      root.innerHTML=(o.html||'<p>'+esc(o.text)+'</p>')+'<div class="acts"><button class="btn ghost" data-k="0">Zrušiť</button><button class="btn '+(o.danger?'dangerfill':'primary')+'" data-k="1">'+esc(o.ok)+'</button></div>';
      root.addEventListener('click',function(e){var b=e.target.closest('[data-k]');if(!b)return;done=true;close();res(b.getAttribute('data-k')==='1')});
      $('[data-k="1"]',root).focus();
    },{small:true,onClose:function(){if(!done)res(false)}});
  });
}
var tt;
function toast(msg,o){
  o=o||{};var el=document.createElement('div');el.className='toast'+(o.err?' err':'');
  el.innerHTML='<span>'+esc(msg)+'</span>'+(o.undo?'<button>Vrátiť späť</button>':'');
  var box=$('#toasts');box.innerHTML='';box.appendChild(el);clearTimeout(tt);
  var b=$('button',el);if(b)b.onclick=function(){el.remove();o.undo()};
  tt=setTimeout(function(){el.remove()},o.err?6000:5000);
}
document.addEventListener('keydown',function(e){
  var tag=(e.target.tagName||'').toLowerCase(),typing=tag==='input'||tag==='select'||tag==='textarea';
  if(e.key==='Escape'){var o=$$('#layer .ov').pop();if(o){o.querySelector('[data-x]').click();return}}
  if(e.key==='Escape'&&S.selOn&&!$('#layer .ov')){S.selOn=false;S.sel={};selUpdate();return}
  if(typing||e.metaKey||e.ctrlKey||e.altKey||$('#layer .ov'))return;
  if(e.key==='n'||e.key==='N'){e.preventDefault();ACT.add()}
  if(e.key==='/'){var s=$('[data-f="q"]');if(s){e.preventDefault();s.focus()}}
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('[role=button][data-a]')){e.preventDefault();e.target.click()}
});

/* ====================== formulár záznamu ====================== */
function mountForm(root,opt){
  var rec=opt.rec||null;
  var f={type:rec?rec.type:S.addType,cat:rec?rec.cat:'',manual:!!rec,open:false,newc:false,date:rec?rec.date:S.today};
  root.innerHTML='<form class="qf" novalidate>'+
   '<div class="seg" role="group" aria-label="Typ záznamu"><button type="button" data-v="Výdavok">Výdavok</button><button type="button" data-v="Príjem">Príjem</button></div>'+
   '<div class="amountbox" data-r="abox"><input data-r="amt" inputmode="decimal" placeholder="0,00" autocomplete="off" aria-label="Suma v eurách"><span class="cur">€</span></div><div class="err" data-r="e-amt" role="alert"></div>'+
   (rec?'':'<div class="fld"><div class="lbl qlbl">Rýchly výber<button type="button" class="lnk act" data-eq="1">'+ic('edit')+'Upraviť</button></div><div class="picks" data-r="quick"></div></div>')+
   '<div class="fld"><label>Položka</label><input class="inp" data-r="desc" autocomplete="off" placeholder="Napr. Kaufland, obed, benzín"></div>'+
   '<div class="fld"><label>Poznámka <span class="opt">(nepovinné)</span></label><input class="inp" data-r="note" maxlength="500" autocomplete="off" placeholder="Napr. darček pre Imi, splátka na 3 mesiace"></div>'+
   '<div class="fld"><div class="lbl qlbl">Kategória'+(rec?'':'<button type="button" class="lnk act" data-ec="1">'+ic('edit')+'Upraviť</button>')+'</div><div class="catrow" data-r="catrow"></div><div class="chips" data-r="cats" hidden style="margin-top:10px"></div><div class="newc" data-r="newc" hidden><input class="inp" data-r="nci" value="📌" maxlength="4" style="width:64px;text-align:center" aria-label="Ikona"><input class="inp" data-r="ncn" placeholder="Názov kategórie" aria-label="Názov kategórie"><button type="button" class="btn" data-nc="1">Pridať</button></div></div>'+
   '<div class="fld"><label>Dátum</label><div class="dates"><button type="button" class="chip" data-d="0">Dnes</button><button type="button" class="chip" data-d="-1">Včera</button><input class="inp" type="date" data-r="date" aria-label="Dátum"></div><div class="err" data-r="e-date" role="alert"></div></div>'+
   '<div class="qsub"><button class="btn primary lg" type="submit" data-r="submit"></button>'+
   (rec?'<button type="button" class="btn danger" data-r="del">'+ic('trash')+'Zmazať záznam</button>':'')+'</div></form>';
  var form=$('form',root),q=function(n){return $('[data-r="'+n+'"]',root)};
  var amt=q('amt'),desc=q('desc'),date=q('date');
  if(rec){amt.value=String(rec.amt).replace('.',',');desc.value=rec.desc;if(rec.note)q('note').value=rec.note}
  date.value=f.date;
  function drawType(){
    form.className='qf '+(f.type==='Príjem'?'t-inc':'t-exp');
    $$('.seg button',root).forEach(function(b){b.classList.toggle('on',b.getAttribute('data-v')===f.type)});
    desc.setAttribute('list',f.type==='Príjem'?'dlP':'dlV');
    q('submit').textContent=rec?'Uložiť zmeny':(f.type==='Príjem'?'Pridať príjem':'Pridať výdavok');
  }
  function drawDates(){$$('[data-d]',root).forEach(function(b){b.classList.toggle('on',date.value===addDays(S.today,+b.getAttribute('data-d')))})}
  function drawQuick(){
    if(rec)return;
    q('quick').innerHTML=topQuick(f.type).map(function(o,i){
      return '<button type="button" class="chip q" data-q="'+i+'">'+catIc(catMeta(f.type,o.cat).icon)+esc(o.name)+'</button>'}).join('')||'<span class="muted">Po prvých záznamoch sa tu objavia tvoje najčastejšie položky.</span>';
  }
  function drawCats(){
    var cur=f.cat||fallbackCat(f.type),m=catMeta(f.type,cur);
    q('catrow').innerHTML='<button type="button" class="cur-c" data-chg="1" aria-expanded="'+(f.open?'true':'false')+'" aria-label="Zmeniť kategóriu">'+catIc(m.icon)+esc(cur)+'<svg class="chv'+(f.open?' up':'')+'" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>'+(f.manual?'':'<span class="auto">vybrala sa sama</span>');
    q('cats').hidden=!f.open;q('newc').hidden=!f.newc;
    if(f.open)q('cats').innerHTML=catsOf(f.type).map(function(c){return '<button type="button" class="chip'+(c.name===cur?' on':'')+'" data-c="'+esc(c.name)+'">'+catIc(c.icon)+esc(c.name)+'</button>'}).join('')+'<button type="button" class="chip dash" data-new="1">+ Nová kategória</button>';
  }
  drawType();drawQuick();drawCats();drawDates();
  function setErr(n,msg){q('e-'+n).textContent=msg||'';if(n==='amt')q('abox').classList.toggle('bad',!!msg)}
  root.addEventListener('click',function(e){
    var b;
    if((b=e.target.closest('.seg [data-v]'))){f.type=b.getAttribute('data-v');f.cat='';f.manual=false;f.open=false;f.newc=false;drawType();drawQuick();drawCats();return}
    if((b=e.target.closest('[data-q]'))){
      var o=topQuick(f.type)[+b.getAttribute('data-q')];desc.value=o.name;
      if(o.cat&&!f.manual)f.cat=o.cat;
      if(o.amt!=null)amt.value=String(o.amt).replace('.',',');
      drawCats();setErr('amt','');amt.focus();if(o.amt!=null)amt.select();return}
    if(e.target.closest('[data-eq]')){gotoQuick(f.type);return}
    if(e.target.closest('[data-ec]')){gotoCats(f.type);return}
    if((b=e.target.closest('[data-c]'))){f.cat=b.getAttribute('data-c');f.manual=true;f.open=false;f.newc=false;drawCats();return}
    if(e.target.closest('[data-chg]')){f.open=!f.open;if(!f.open)f.newc=false;drawCats();return}
    if(e.target.closest('[data-new]')){f.newc=true;drawCats();q('ncn').focus();return}
    if(e.target.closest('[data-nc]')){newCat();return}
    if((b=e.target.closest('[data-d]'))){date.value=addDays(S.today,+b.getAttribute('data-d'));setErr('date','');drawDates();return}
    if(e.target.closest('[data-r="del"]')&&opt.onDelete)opt.onDelete();
  });
  form.addEventListener('submit',function(e){e.preventDefault();save()});
  date.addEventListener('change',function(){drawDates();setErr('date','')});
  amt.addEventListener('input',function(){if(parseAmt(amt.value)>0)setErr('amt','')});
  desc.addEventListener('input',function(){
    if(f.manual)return;var s=suggest(f.type,desc.value),nc=s&&s.cat?s.cat:'';if(nc!==f.cat){f.cat=nc;drawCats()}});
  desc.addEventListener('change',function(){
    var s=suggest(f.type,desc.value);if(!s)return;
    if(!f.manual&&s.cat){f.cat=s.cat;drawCats()}
    if(!amt.value&&s.amt!=null)amt.value=String(s.amt).replace('.',',');
  });
  q('ncn').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();newCat()}});
  function newCat(){
    var name=q('ncn').value.trim();if(!name){q('ncn').focus();return}
    var icon=q('nci').value.trim()||'pin';
    run('addCategory',{type:f.type,name:name,icon:icon}).then(function(c){
      S.cats.push(c);f.cat=c.name;f.manual=true;f.open=false;f.newc=false;q('ncn').value='';drawCats()}).catch(function(er){toast(errMsg(er),{err:1})});
  }
  function save(){
    var a=parseAmt(amt.value),bad=false;
    if(!(a>0)){setErr('amt','Zadaj sumu väčšiu ako 0.');amt.focus();bad=true}
    if(!date.value){setErr('date','Vyber dátum.');if(!bad)date.focus();bad=true}
    if(bad)return;
    var d={id:rec?rec.id:uid(),date:date.value,type:f.type,cat:f.cat||fallbackCat(f.type),desc:cap(desc.value),amt:a,note:cap(q('note').value)};
    var key=(d.desc||d.cat).toLowerCase(),cents=Math.round(a*100);
    /* pri úprave sa kontroluje len keď sa zmenil deň, typ, suma alebo položka */
    var changed=!rec||rec.date!==d.date||rec.type!==d.type||Math.round(rec.amt*100)!==cents||(rec.desc||rec.cat).toLowerCase()!==key;
    if(changed){
      var same=S.recs.filter(function(r){return (!rec||r.id!==rec.id)&&r.type===d.type&&r.date===d.date&&Math.round(r.amt*100)===cents&&(r.desc||r.cat).toLowerCase()===key});
      if(same.length){
        var s0=same[0],sign=d.type==='Príjem'?'+':'−';
        q('submit').disabled=true;
        confirmDlg({title:'Možný duplikát',html:'<p class="dup-t">'+(same.length>1?'V ten istý deň už máš '+same.length+' rovnaké záznamy:':'V ten istý deň už je zapísaný rovnaký záznam:')+'</p><p class="dup-r"><b>'+esc((s0.desc||s0.cat)+', '+sign+eur(s0.amt)+' ('+s0.cat+')')+'</b></p><p class="dup-q">'+(rec?'Uložiť aj tak?':'Pridať aj tak?')+'</p>',ok:rec?'Uložiť aj tak':'Pridať aj tak'}).then(function(ok){
          q('submit').disabled=false;
          if(ok)commit(d);else try{amt.focus()}catch(e){}
        });
        return;
      }
    }
    commit(d);
  }
  function commit(d){
    q('submit').disabled=true;
    if(rec){
      var old=Object.assign({},rec);Object.assign(rec,d);buildIdx();opt.onDone(rec,false);
      run('updateRecord',d).catch(function(er){Object.assign(rec,old);buildIdx();render();toast('Zmeny sa neuložili. '+errMsg(er),{err:1})});
      toast('Zmeny uložené');
    }else{
      d.n=nextN();S.recs.push(d);S.addType=f.type;S.flashId=d.id;buildIdx();buzz(14);
      var sb=q('submit');if(sb){sb.classList.add('done');sb.innerHTML='<svg class="ic ck" viewBox="0 0 24 24" aria-hidden="true"><path d="'+P.check+'" pathLength="1"/></svg>'}
      setTimeout(function(){opt.onDone(d,true)},sb?330:0);setTimeout(function(){S.flashId=null},1900);
      run('addRecord',d).catch(function(er){S.recs=S.recs.filter(function(r){return r.id!==d.id});buildIdx();render();toast('Záznam sa neuložil. '+errMsg(er),{err:1})});
      toast((d.type==='Príjem'?'Príjem pridaný: ':'Výdavok pridaný: ')+eur(d.amt)+(d.desc?' ('+d.desc+')':''),{undo:function(){removeLocal(d.id);run('deleteRecord',d.id).catch(function(er){toast(errMsg(er),{err:1})})}});
    }
  }
}
/* ---- hromadný výber záznamov ---- */
function selIds(){return Object.keys(S.sel).filter(function(i){return S.sel[i]})}
function togSel(id){if(S.sel[id])delete S.sel[id];else S.sel[id]=1;selUpdate()}
function selPlural(n){return n+' '+(n===1?'vybraný':n<=4?'vybrané':'vybraných')}
function selUpdate(){
  var on=S.selOn&&S.tab==='list'&&!!$('#lst');
  document.body.classList.toggle('selmode',on);
  var l=$('#lst');if(l)l.classList.toggle('selm',on);
  $$('#lst .tx').forEach(function(r){var s=on&&!!S.sel[r.getAttribute('data-v')];r.classList.toggle('sel',s);if(on)r.setAttribute('aria-pressed',s?'true':'false');else r.removeAttribute('aria-pressed')});
  var b=$('.selbtn2');if(b){b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false')}
  var bar=$('#selbar');
  if(!on){if(bar)bar.remove();return}
  var n=selIds().length,all=(S.lastIds||[]).length&&(S.lastIds||[]).every(function(i){return S.sel[i]});
  if(!bar){bar=document.createElement('div');bar.id='selbar';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Hromadné úpravy');document.body.appendChild(bar)}
  bar.innerHTML='<button type="button" class="ibtn" data-a="selx" aria-label="Zrušiť výber">'+ic('close')+'</button>'+
   '<div class="sb-i"><b class="sb-n" aria-live="polite">'+(n?selPlural(n):'Nič nevybraté')+'</b><button type="button" class="lnk act" data-a="selall">'+(all?'Zrušiť všetky':'Vybrať všetky ('+(S.lastIds||[]).length+')')+'</button></div>'+
   '<button type="button" class="btn ghost sm" data-a="selcat"'+(n?'':' disabled')+'>'+ic('tag')+'Kategória</button>'+
   '<button type="button" class="btn dangerfill sm" data-a="seldel"'+(n?'':' disabled')+' aria-label="Zmazať vybrané">'+ic('trash')+'</button>';
}
function recPick(r){return {id:r.id,date:r.date,type:r.type,cat:r.cat,desc:r.desc,amt:r.amt,note:r.note||''}}
function seqRun(items,fn){
  var bad=[];
  return items.reduce(function(p,it){return p.then(function(){return fn(it).catch(function(){bad.push(it)})})},Promise.resolve()).then(function(){return bad});
}
function bulkCat(){
  var ids=selIds(),recs=S.recs.filter(function(r){return S.sel[r.id]});if(!recs.length)return;
  var types={};recs.forEach(function(r){types[r.type]=1});
  if(Object.keys(types).length>1){toast('Na hromadnú zmenu kategórie vyber len výdavky alebo len príjmy.',{err:1});return}
  var type=recs[0].type,list=catsOf(type);
  openModal('Presunúť do kategórie ('+ids.length+')',function(root,close){
    root.innerHTML='<div class="cs-list">'+list.map(function(c){return '<button type="button" class="cs-row" data-n="'+esc(c.name)+'">'+tileH(c.icon)+'<span class="cs-n">'+esc(c.name)+'</span></button>'}).join('')+'</div>';
    root.addEventListener('click',function(e){
      var b=e.target.closest('.cs-row');if(!b)return;var to=b.getAttribute('data-n');close();
      var ch=recs.filter(function(r){return r.cat!==to});
      S.selOn=false;S.sel={};
      if(!ch.length){render();toast('Všetky vybrané záznamy už v tejto kategórii sú.');return}
      var old=ch.map(recPick);ch.forEach(function(r){r.cat=to});buildIdx();render();buzz(14);
      seqRun(ch.map(recPick),function(d){return run('updateRecord',d)}).then(function(bad){
        if(bad.length){var bi={};bad.forEach(function(d){bi[d.id]=1});old.forEach(function(o){if(bi[o.id]){var r=S.recs.filter(function(x){return x.id===o.id})[0];if(r)r.cat=o.cat}});buildIdx();render();toast('Nepodarilo sa presunúť '+bad.length+' z '+ch.length+' záznamov.',{err:1})}
      });
      toast('Presunuté do „'+to+'“: '+ch.length+(ch.length===1?' záznam':ch.length<=4?' záznamy':' záznamov'),{undo:function(){
        old.forEach(function(o){var r=S.recs.filter(function(x){return x.id===o.id})[0];if(r)r.cat=o.cat});buildIdx();render();
        seqRun(old,function(d){return run('updateRecord',d)}).then(function(bad){if(bad.length)toast('Vrátenie sa nepodarilo pri '+bad.length+' záznamoch.',{err:1})});
      }});
    });
  });
}
function bulkDel(){
  var recs=S.recs.filter(function(r){return S.sel[r.id]});if(!recs.length)return;
  var tot=0;recs.forEach(function(r){tot+=r.type==='Príjem'?r.amt:-r.amt});
  confirmDlg({title:'Zmazať '+recs.length+(recs.length===1?' záznam?':recs.length<=4?' záznamy?':' záznamov?'),text:'Spolu '+(tot<0?'−':'+')+eur(Math.abs(tot))+'. Zmazanie môžeš hneď vrátiť späť.',ok:'Zmazať',danger:true}).then(function(ok){
    if(!ok)return;
    var del=recs.map(recPick),gone={};del.forEach(function(d){gone[d.id]=1});
    S.selOn=false;S.sel={};S.recs=S.recs.filter(function(r){return !gone[r.id]});buildIdx();render();buzz(18);
    seqRun(del,function(d){return run('deleteRecord',d.id)}).then(function(bad){
      if(bad.length){bad.forEach(function(d){S.recs.push(d)});buildIdx();render();toast('Nepodarilo sa zmazať '+bad.length+' z '+del.length+' záznamov.',{err:1})}
    });
    toast('Zmazané záznamy: '+del.length,{undo:function(){
      del.forEach(function(d){if(!S.recs.some(function(r){return r.id===d.id}))S.recs.push(Object.assign({},d))});buildIdx();render();
      seqRun(del,function(d){return run('addRecord',d)}).then(function(bad){if(bad.length)toast('Obnovenie sa nepodarilo pri '+bad.length+' záznamoch.',{err:1})});
    }});
  });
}
function removeLocal(id){S.recs=S.recs.filter(function(r){return r.id!==id});buildIdx();render()}

function openAdd(){
  if(!S.loaded||!$('#login').hidden)return;
  if(isDesk()){var a=$('#qaf [data-r="amt"]');if(a){a.focus();a.scrollIntoView({block:'nearest'})}return}
  openModal('Nový záznam',function(root,close){mountForm(root,{onDone:function(){close();render()}})});
}
function mountPanel(){
  var qa=$('#qa');if(!isDesk()){qa.innerHTML='';return}
  qa.innerHTML='<div class="qa-in"><h2 class="qa-h">Nový záznam</h2><div id="qaf"></div></div>';
  mountForm($('#qaf'),{onDone:function(){render();mountPanel();var a=$('#qaf [data-r="amt"]');if(a)a.focus()}});
}
function openEdit(id){
  var rec=S.recs.filter(function(r){return r.id===id})[0];if(!rec)return;
  openModal('Upraviť záznam',function(root,close){
    mountForm(root,{rec:rec,onDone:function(){close();render()},onDelete:function(){askDelete(id,close)}});
    var dq=document.createElement('button');dq.type='button';dq.className='btn ghost';dq.innerHTML=ic('copy')+'Duplikovať s dnešným dátumom';dq.onclick=function(){dupNow(id,close)};var qs=$('.qsub',root);if(qs)qs.insertBefore(dq,qs.querySelector('[data-r="del"]'));
  });
}
function askDelete(id,after){
  var rec=S.recs.filter(function(r){return r.id===id})[0];if(!rec)return;
  confirmDlg({title:'Zmazať záznam?',text:(rec.desc||rec.cat)+', '+(rec.type==='Príjem'?'+':'−')+eur(rec.amt)+'. Zmazanie môžeš hneď vrátiť späť.',ok:'Zmazať',danger:true}).then(function(ok){
    if(!ok)return;deleteNow(id,after);
  });
}
function collapseRows(id,cb){
  var rows=$$('#app .tx').filter(function(r){return r.getAttribute('data-v')===id});
  if(!rows.length||reduced()||!rows[0].animate){cb();return}
  var n=rows.length;
  rows.forEach(function(r){
    var h=r.offsetHeight;r.style.overflow='hidden';
    r.animate([{height:h+'px',opacity:1},{height:'0px',opacity:0,paddingTop:'0px',paddingBottom:'0px'}],{duration:230,easing:'ease-in'}).onfinish=function(){if(--n===0)cb()}});
}
function dupNow(id,after){
  var rec=S.recs.filter(function(r){return r.id===id})[0];if(!rec)return;
  if(after)after();
  var d={id:uid(),date:S.today,type:rec.type,cat:rec.cat,desc:rec.desc,amt:rec.amt,note:rec.note||'',n:nextN()};
  S.recs.push(d);S.flashId=d.id;buildIdx();buzz(14);render();setTimeout(function(){S.flashId=null},1900);
  run('addRecord',d).catch(function(er){S.recs=S.recs.filter(function(r){return r.id!==d.id});buildIdx();render();toast('Duplikovanie sa nepodarilo. '+errMsg(er),{err:1})});
  toast('Duplikované s dnešným dátumom',{undo:function(){removeLocal(d.id);run('deleteRecord',d.id).catch(function(er){toast(errMsg(er),{err:1})})}});
}
function rowMenu(id){
  var rec=S.recs.filter(function(r){return r.id===id})[0];if(!rec)return;
  openModal(rec.desc||rec.cat,function(root,close){
    root.innerHTML='<div class="menu">'+
     '<button class="mi" data-k="e">'+ic('edit')+'Upraviť</button>'+
     '<button class="mi" data-k="d">'+ic('copy')+'Duplikovať s dnešným dátumom</button>'+
     (S.tab==='list'&&$('#lst')?'<button class="mi" data-k="s">'+ic('checks')+'Vybrať viac</button>':'')+
     '<button class="mi dng" data-k="x">'+ic('trash')+'Zmazať</button></div>';
    root.addEventListener('click',function(e){var b=e.target.closest('[data-k]');if(!b)return;var k=b.getAttribute('data-k');
      if(k==='e'){close();openEdit(id)}else if(k==='d'){dupNow(id,close)}else if(k==='s'){close();S.selOn=true;S.sel={};S.sel[id]=1;selUpdate()}else{close();askDelete(id)}});
  },{small:true,guard:800});
}
function deleteNow(id,after){
  var rec=S.recs.filter(function(r){return r.id===id})[0];if(!rec)return;
  if(after)after();buzz(18);
  var d=Object.assign({},rec);collapseRows(id,function(){removeLocal(id)});
  run('deleteRecord',id).catch(function(er){S.recs.push(d);buildIdx();render();toast('Zmazanie zlyhalo. '+errMsg(er),{err:1})});
  toast('Záznam zmazaný',{undo:function(){S.recs.push(d);S.flashId=d.id;setTimeout(function(){S.flashId=null},1900);buildIdx();render();run('addRecord',d).catch(function(er){toast(errMsg(er),{err:1})})}});
}

/* ====================== spoločné komponenty ====================== */
function emptyState(o){
  return '<div class="empty'+(o.sm?' sm':'')+'"><div class="em-i">'+ic(o.icon||'inbox')+'</div><h3>'+esc(o.title)+'</h3><p>'+esc(o.text)+'</p><div class="btns">'+(o.btns||'')+'</div></div>';
}
function dayLabel(d){
  if(d===S.today)return 'Dnes';if(d===addDays(S.today,-1))return 'Včera';
  var p=d.split('-'),w=new Date(Date.UTC(+p[0],+p[1]-1,+p[2])).getUTCDay();
  return WD[w]+' '+(+p[2])+'. '+MONTHS_G[+p[1]-1]+(p[0]!==S.today.slice(0,4)?' '+p[0]:'');
}
function txRow(r){
  var m=catMeta(r.type,r.cat),inc=r.type==='Príjem',name=r.desc||r.cat;
  return '<div class="tx'+(S.flashId===r.id?' flash':'')+(S.selOn&&S.sel[r.id]?' sel':'')+'" role="button" tabindex="0" data-a="edit" data-v="'+esc(r.id)+'" aria-label="Upraviť: '+esc(name)+'">'+
   ''+tileH(m.icon)+'<span class="tx-m">'+esc(name)+(r.note?'<span class="nt" title="'+esc(r.note)+'"> · '+esc(r.note)+'</span>':'')+'</span><span class="tx-s">'+(r.note?'<span class="sn" style="display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;white-space:normal">'+esc(r.note)+'</span>':'')+'<span class="sc" style="display:block">'+esc(r.cat)+'</span></span>'+
   '<span class="tx-c"><span class="pill">'+esc(r.cat)+'</span></span>'+
   '<span class="tx-a n'+(inc?' in':'')+'">'+(inc?'+':'−')+eur(r.amt)+'</span>'+
   '<span class="tx-act"><button class="ibtn sm" data-a="dup" data-v="'+esc(r.id)+'" aria-label="Duplikovať" title="Duplikovať">'+ic('copy')+'</button><button class="ibtn sm" data-a="edit" data-v="'+esc(r.id)+'" aria-label="Upraviť">'+ic('edit')+'</button><button class="ibtn sm" data-a="del" data-v="'+esc(r.id)+'" aria-label="Zmazať">'+ic('trash')+'</button></span>'+
   '<i class="swr" aria-hidden="true">'+ic('edit')+'</i><i class="swl" aria-hidden="true">'+ic('trash')+'</i></div>';
}

/* ====================== navigácia ====================== */
var NAV=[['dash','home','Prehľad'],['list','list','Záznamy'],['stats','chart','Grafy'],['set','gear','Nastavenia']];
function renderNav(){
  $('#snav').innerHTML=NAV.map(function(n){return '<button class="'+(S.tab===n[0]||(n[0]==='set'&&(S.tab==='rec'||S.tab==='cat'||S.tab==='quick'))?'on':'')+'" data-a="tab" data-v="'+n[0]+'">'+ic(n[1])+n[2]+'</button>'}).join('');
  $('#tnav').innerHTML=NAV.map(function(n){return '<button class="'+(S.tab===n[0]||(n[0]==='set'&&(S.tab==='rec'||S.tab==='cat'||S.tab==='quick'))?'on':'')+'" data-a="tab" data-v="'+n[0]+'">'+ic(n[1])+n[2]+'</button>'}).join('');
  var fab=$('#fab');fab.hidden=!S.loaded;fab.innerHTML=ic('plus')+'<span class="fl">Pridať záznam</span>';fab.setAttribute('aria-label','Pridať záznam');
}
function render(){
  if(!S.loaded)return;
  var ap=$('#app');if(S.anim){ap.classList.remove('slidel','slider','tabin');void ap.offsetWidth;ap.classList.add('fresh',S.slide>0?'slidel':S.slide<0?'slider':'tabin');S.cuGo=true;clearTimeout(S.animT);S.animT=setTimeout(function(){ap.classList.remove('fresh','slidel','slider','tabin')},1500)}
  S.slide=0;
  renderNav();
  (S.tab==='list'?renderList:S.tab==='rec'?renderRec:S.tab==='cat'?renderCats:S.tab==='quick'?renderQuick:S.tab==='set'?renderSettings:S.tab==='stats'?renderStats:renderDash)();
  if(S.tab==='rec'||S.tab==='cat'||S.tab==='quick')$('#app').insertAdjacentHTML('afterbegin','<button class="btn ghost sm back" data-a="tab" data-v="set">'+ic('left')+'Nastavenia</button>');
  if(S.tab!=='list'&&S.selOn){S.selOn=false;S.sel={}}
  selUpdate();
  S.anim=false;runCu();
  if(isDesk()&&!$('#qaf .qf'))mountPanel();
}
mql.addEventListener&&mql.addEventListener('change',function(){if(S.loaded){mountPanel();render()}});

/* ====================== prehľad ====================== */
function groups(type,by){
  var g={},tot=0;
  sortRecs(S.recs).forEach(function(r){
    if(r.type!==type||!inPeriod(r)||!visible(r))return;
    var name=by==='cat'?r.cat:(base(r.desc)||r.cat),k=name.toLowerCase();
    var o=g[k]||(g[k]={name:name,v:0,n:0,cat:r.cat});o.v+=r.amt;o.n++;tot+=r.amt});
  return {arr:Object.keys(g).map(function(k){return g[k]}).sort(function(a,b){return b.v-a.v}),tot:tot};
}
function monthsSpan(){var s={};S.recs.forEach(function(r){s[r.date.slice(0,7)]=1});return Math.max(1,Object.keys(s).length)}
function breakdown(){
  var type=S.bd.type,by='cat',g=groups(type,by),exp=type==='Výdavok';
  var head='<div class="sec-h"><h2>'+(exp?'Výdavky':'Príjmy')+' podľa kategórií</h2><div class="seg sm" role="group" aria-label="Typ">'+[['Výdavok','Výdavky'],['Príjem','Príjmy']].map(function(x){return '<button data-a="bd" data-k="type" data-v="'+x[0]+'" class="'+(type===x[0]?'on':'')+'">'+x[1]+'</button>'}).join('')+'</div></div>';
  if(!g.arr.length)return head+emptyState({sm:1,title:'Bez záznamov',text:'V tomto období nie sú žiadne '+(exp?'výdavky':'príjmy')+'.'});
  var all=!!S.bdAll,arr=all?g.arr:g.arr.slice(0,6),max=arr[0].v,col=exp?'var(--exp)':'var(--inc)';
  return head+'<div class="btot"><b class="n"'+cu('bt'+type,g.tot)+'>'+eur(g.tot)+'</b><span>spolu v období</span></div>'+arr.map(function(o,ix){
    var m=catMeta(type,o.name),key=type+'|cat|'+o.name.toLowerCase(),open=S.bdOpen===key;
    return '<div class="bwrap'+(open?' open':'')+'"><button class="brow" style="--i:'+ix+'" data-a="bopen" data-v="'+esc(o.name)+'" data-k="'+esc(key)+'" aria-expanded="'+(open?'true':'false')+'">'+tileH(m.icon)+'<span class="bm"><span class="bt"><span class="nm">'+esc(o.name)+'</span><span class="n">'+eur(o.v)+'</span></span>'+
     '<span class="track"><i style="width:'+Math.max(1,Math.round(o.v/max*100))+'%;background:'+col+'"></i></span></span><span class="bpct n">'+Math.round(o.v/g.tot*100)+' %</span><span class="bchev" aria-hidden="true">'+ic('chev')+'</span></button>'+(open?bpanel(type,by,o):'')+'</div>';
  }).join('')+(g.arr.length>6?'<button class="btn ghost more" data-a="ball"><span>'+(all?'Zobraziť menej':'Zobraziť všetky ('+g.arr.length+')')+'</span>'+ic(all?'up':'down')+'</button>':'');
}
/* rozbalené záznamy pod riadkom rozpisu (zostane sa v Grafoch) */
function bpanel(type,by,o){
  var nm=o.name.toLowerCase();
  var a=sortRecs(S.recs).filter(function(r){
    if(r.type!==type||!inPeriod(r)||!visible(r))return false;
    return by==='cat'?r.cat.toLowerCase()===nm:(base(r.desc)||r.cat).toLowerCase()===nm});
  return '<div class="bpanel"><div class="tbl">'+a.slice(0,5).map(txRow).join('')+'</div><div class="bacts">'+
   (by==='cat'&&type==='Výdavok'?'<button class="btn ghost sm" data-a="bchart" data-v="'+esc(o.name)+'">Zobraziť v grafe po mesiacoch</button>':'')+
   '<button class="btn ghost sm" data-a="'+(by==='cat'?'fcat':'fitem')+'" data-v="'+esc(o.name)+'" data-t="'+type+'" data-b="stats">'+(a.length>5?'Všetky záznamy ('+a.length+')':'Otvoriť v Záznamoch')+ic('chev')+'</button></div></div>';
}

/* ---- Hero karta ---- */
function heroTop(c){
  return '<div class="hero-top">'+(c.any?'<span class="badge '+(c.bal>=0?'pos':'neg')+'">'+(c.bal>=0?'Prebytok':'Schodok')+'</span>':'')+
   (S.hideBig?'<button class="lnk act hero-sw" data-a="tab" data-v="set" title="Zmeniť v Nastaveniach">'+ic('eyeoff')+'Bez investícií a veľkých nákupov</button>':'')+'</div>';
}
function heroSec(c){
  var cur=c.cur,bal=c.bal,any=c.any,rate=c.rate,dEx=c.dEx;
  var bls=(any?(bal<0?'−':'+'):'')+eur(bal),num='<div class="hero-num n'+(bls.length>=13?' xl':bls.length>=12?' lg':'')+'" id="hnum"'+cu('hb',Math.abs(bal),any?(bal<0?'−':'+'):'')+'>'+(any?(bal<0?'−':'+'):'')+eur(bal)+'</div>';
  var empty=any?'':'<div class="flow-leg"><span>Zatiaľ bez záznamov v tomto období</span></div>';
  /* prstenec: koľko z príjmov je odložené (zelená) a minuté (oranžová) */
  var R=46,C=2*Math.PI*R,sp=cur.inc>0?Math.min(1,cur.exp/cur.inc):(cur.exp>0?1:0),dash=(C*sp).toFixed(1);
  return '<section class="hero hv1"><div class="hz-t">'+heroTop(c)+'<div class="h1row"><div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="rt" cx="60" cy="60" r="'+R+'" transform="rotate(-90 60 60)" style="--c:'+C.toFixed(1)+(cur.inc>0?'':';stroke:var(--paper-2)')+'"/><circle class="rx" cx="60" cy="60" r="'+R+'" stroke-dasharray="'+dash+' '+C.toFixed(1)+'" style="--dash:'+dash+';--c:'+C.toFixed(1)+'" transform="rotate(-90 60 60)"/></svg><div class="rc"><b class="n">'+(rate==null?'–':Math.max(0,rate)+' %')+'</b><span>odložené</span></div></div>'+
   '<div class="h1side"><div class="h1l">Bilancia</div>'+num+'</div></div></div>'+
   '<div class="hz-b"><div class="h1rows"><div><i class="sw inc"></i><span>Príjmy</span><b class="n"'+cu('hi',cur.inc)+'>'+eur(cur.inc)+'</b></div><div><i class="sw exp"></i><span>Výdavky</span><b class="n"'+cu('he',cur.exp)+'>'+eur(cur.exp)+'</b></div></div>'+(dEx?'<div class="h1d">Výdavky: '+dEx+'</div>':'')+(c.fc?'<div class="h1d fcl">'+c.fc+'</div>':'')+empty+'</div></section>';
}
function renderDash(){
  var bl=S.mode==='month'?baseline(S.y,S.m):null;
  var cur=sums(inPeriod),bal=cur.inc-cur.exp,any=S.recs.some(inPeriod);
  var rate=cur.inc>0?Math.round(bal/cur.inc*100):null,pv=prevSums(),dEx='';
  if(pv&&pv.s.exp>0){
    var inCur=S.mode==='month'&&S.y===+S.today.slice(0,4)&&S.m===+S.today.slice(5,7);
    if(inCur){}
    else{var ch=Math.round((cur.exp-pv.s.exp)/pv.s.exp*100);if(ch!==0)dEx='<span class="'+(ch>0?'more':'less')+'">'+Math.abs(ch)+' % '+(ch>0?'viac':'menej')+'</span> ako '+(S.mode==='year'?'v ':'v ')+pv.label}
  }
  var pct=cur.inc>0?Math.min(100,cur.exp/cur.inc*100):(cur.exp>0?100:0);
  var leg=cur.exp>cur.inc?'<span><i class="sw exp"></i>Výdavky prevyšujú príjmy o <b class="n">'+eur(cur.exp-cur.inc)+'</b></span>':'<span><i class="sw exp"></i>Minuté <b class="n">'+eur(cur.exp)+'</b></span><span><i class="sw inc"></i>Ostalo <b class="n">'+eur(Math.max(0,bal))+'</b></span>';
  $('#app').innerHTML=
   '<div class="head"><div><h1>Prehľad</h1></div>'+pnav()+'</div>'+
   heroSec({cur:cur,bal:bal,any:any,rate:rate,dEx:dEx,fc:forecast(bl)})+

   recentSec()+
   '<section class="sec topc">'+topCats(bl)+'</section>';
}
function reduced(){return !!(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)}
function animNum(el,fmt,val,from){
  if(!el||!window.requestAnimationFrame||reduced())return;
  from=from||0;var t0=performance.now(),D=650;
  (function f(t){var k=Math.min(1,(t-t0)/D),e=1-Math.pow(1-k,3);el.textContent=fmt(from+(val-from)*e);if(k<1)requestAnimationFrame(f)})(t0);
}
/* čísla s data-cu sa pri zmene obdobia plynulo prepočítajú z predošlej hodnoty */
function cu(key,val,sg){return ' data-cu="'+key+'" data-cv="'+val+'" data-cs="'+(sg||'')+'"'}
function runCu(){
  S.cu=S.cu||{};
  $$('[data-cu]').forEach(function(el){
    var k=el.getAttribute('data-cu'),v=+el.getAttribute('data-cv'),sg=el.getAttribute('data-cs'),p=S.cu[k];
    S.cu[k]=v;
    if(!S.cuGo||p===v)return;
    animNum(el,function(x){return sg+eur(Math.abs(x))},v,p==null?0:p);
  });
  S.cuGo=false;
}
function recentSec(){
  var a=sortRecs(S.recs).filter(function(r){return inPeriod(r)&&visible(r)}).slice(0,5);
  if(!a.length)return '';
  var out='',last='',tot={};
  a.forEach(function(r){tot[r.date]=(tot[r.date]||0)+(r.type==='Príjem'?r.amt:-r.amt)});
  a.forEach(function(r){
    if(r.date!==last){last=r.date;out+='<div class="dh'+(r.date===S.today?' today':'')+'"><span>'+dayLabel(r.date)+'</span><span class="n">'+(tot[r.date]<0?'−':'+')+eur(tot[r.date])+'</span></div>'}
    out+=txRow(r)});
  return '<section class="sec"><div class="sec-h"><h2>Posledné záznamy</h2></div><div class="tbl">'+out+'</div><button class="btn ghost more" data-a="tab" data-v="list"><span>Všetky záznamy</span>'+ic('chev')+'</button></section>';
}
function yearData(){
  var d=[];for(var i=0;i<12;i++)d.push({inc:0,exp:0});
  S.recs.forEach(function(r){
    if(r.date.slice(0,4)!==String(S.y)||!visible(r))return;
    if(S.chartCat&&(r.type!=='Výdavok'||r.cat!==S.chartCat))return;
    var m=+r.date.slice(5,7)-1;if(r.type==='Príjem')d[m].inc+=r.amt;else d[m].exp+=r.amt});
  return d;
}
function niceStep(x){var p=Math.pow(10,Math.floor(Math.log10(x||1))),n=x/p;return (n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10)*p}
function barPath(x,y,w,h,r){if(h<=0)return '';r=Math.min(r,h,w/2);return 'M'+x+','+(y+h)+'V'+(y+r)+'Q'+x+','+y+' '+(x+r)+','+y+'H'+(x+w-r)+'Q'+(x+w)+','+y+' '+(x+w)+','+(y+r)+'V'+(y+h)+'Z'}
function short(v){return v>=1000?(Math.round(v/100)/10).toString().replace('.',',')+' tis.':String(Math.round(v))}
function drawMonth(el){
  var y=S.y,mi=S.m-1,nd=new Date(y,mi+1,0).getDate(),one=!!S.chartCat,pre=y+'-'+(mi<9?'0':'')+(mi+1)+'-';
  var d=[];for(var i=0;i<nd;i++)d.push({inc:0,exp:0});
  S.recs.forEach(function(r){
    if(r.date.slice(0,7)!==pre.slice(0,7)||!visible(r))return;
    if(S.chartCat&&(r.type!=='Výdavok'||r.cat!==S.chartCat))return;
    var k=+r.date.slice(8,10)-1;if(r.type==='Príjem')d[k].inc+=r.amt;else d[k].exp+=r.amt});
  var W=el.clientWidth||320,H=170,pl=42,pr=2,pt=8,pb=26,iw=W-pl-pr,ih=H-pt-pb;
  var mx=Math.max.apply(null,d.map(function(x){return Math.max(x.inc,x.exp)}).concat([1]));
  var step=niceStep(mx/3),top=Math.ceil(mx/step)*step,gw=iw/nd,bw=Math.max(2,gw*(one?.62:.38));
  var s='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+(one?'Výdavky v kategórii '+esc(S.chartCat)+' po dňoch':'Príjmy a výdavky po dňoch')+'">';
  for(var v=0;v<=top+1e-9;v+=step){var yy=pt+ih-v/top*ih;
    s+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+yy+'" y2="'+yy+'" stroke="var(--line)"/><text x="'+(pl-8)+'" y="'+(yy+4)+'" text-anchor="end" font-size="12" fill="var(--ink-3)">'+short(v)+'</text>'}
  for(var i=0;i<nd;i++){
    var cx=pl+gw*i+gw/2,hi=d[i].inc/top*ih,he=d[i].exp/top*ih;
    if(one)s+='<path style="--k:'+i+'" d="'+barPath(cx-bw/2,pt+ih-he,bw,he,2)+'" fill="var(--exp)"/>';
    else s+='<path style="--k:'+i+'" d="'+barPath(cx-bw-.5,pt+ih-hi,bw,hi,2)+'" fill="var(--inc)"/><path style="--k:'+i+'" d="'+barPath(cx+.5,pt+ih-he,bw,he,2)+'" fill="var(--exp)"/>';
    if((i+1)%5===0||i===0)s+='<text x="'+cx+'" y="'+(H-8)+'" text-anchor="middle" font-size="12" fill="var(--ink-2)">'+(i+1)+'.</text>';
    s+='<rect data-i="'+i+'" x="'+(pl+gw*i)+'" y="0" width="'+gw+'" height="'+H+'" fill="transparent"/>';
  }
  el.innerHTML=s+'</svg>';
  var tip=document.createElement('div');tip.className='tip';tip.style.display='none';el.appendChild(tip);
  function show(i,ev){
    var x0=d[i],b=x0.inc-x0.exp;
    tip.innerHTML='<b>'+(i+1)+'. '+MONTHS[mi]+'</b>'+(one?'':'<div><span>Príjmy</span><span class="n">'+eur(x0.inc)+'</span></div>')+'<div><span>Výdavky</span><span class="n">'+eur(x0.exp)+'</span></div>'+(one?'':'<div><span>Bilancia</span><span class="n">'+(b<0?'−':'+')+eur(b)+'</span></div>');
    tip.style.display='block';var r=el.getBoundingClientRect(),x=ev.clientX-r.left+14;
    if(x+tip.offsetWidth>W)x=ev.clientX-r.left-tip.offsetWidth-14;
    tip.style.left=Math.max(0,x)+'px';tip.style.top='6px';
  }
  $$('rect[data-i]',el).forEach(function(r){
    var i=+r.getAttribute('data-i');
    r.addEventListener('pointermove',function(e){show(i,e)});
    r.addEventListener('pointerdown',function(e){show(i,e)});
    r.addEventListener('pointerleave',function(e){tip.style.display='none'});
  });
  var tot={inc:0,exp:0};d.forEach(function(x){tot.inc+=x.inc;tot.exp+=x.exp});
  var ys=$('#ysum');if(ys)ys.innerHTML=(one?'':'<span>Príjmy <i class="n">'+eur(tot.inc)+'</i></span>')+'<span>Výdavky <i class="n">'+eur(tot.exp)+'</i></span>'+(one?'':'<span>Bilancia <i class="n">'+(tot.inc-tot.exp<0?'−':'+')+eur(tot.inc-tot.exp)+'</i></span>');
  $('#ytbl').innerHTML=S.tbl?'<table class="t"><tr><th>Deň</th>'+(one?'':'<th>Príjmy</th>')+'<th>Výdavky</th></tr>'+d.map(function(x,i){return x.inc+x.exp>0?'<tr><td>'+(i+1)+'. '+MONTHS[mi]+'</td>'+(one?'':'<td class="n">'+eur(x.inc)+'</td>')+'<td class="n">'+eur(x.exp)+'</td></tr>':''}).join('')+'</table>':'';
}
function drawYear(){
  var el=$('#yr');if(!el)return;
  el.classList.toggle('grow',!!S.chartGrow);S.chartGrow=false;
  if(S.mode==='month')return drawMonth(el);var data=yearData(),one=!!S.chartCat;
  var first=-1,last=-1;data.forEach(function(d,i){if(d.inc+d.exp>0){if(first<0)first=i;last=i}});
  if(first<0){first=0;last=11}
  if(S.y===+S.today.slice(0,4))last=Math.max(last,+S.today.slice(5,7)-1);
  if(last-first<3){first=Math.max(0,last-3);last=Math.min(11,first+3)}
  var n=last-first+1;
  var W=el.clientWidth||320,H=170,pl=42,pr=2,pt=8,pb=26,iw=W-pl-pr,ih=H-pt-pb;
  var mx=Math.max.apply(null,data.map(function(x){return Math.max(x.inc,x.exp)}).concat([1]));
  var step=niceStep(mx/3),top=Math.ceil(mx/step)*step,gw=iw/n,bw=Math.max(6,Math.min(one?26:16,gw*(one?.5:.34)));
  var s='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+(one?'Výdavky v kategórii '+esc(S.chartCat)+' po mesiacoch':'Príjmy a výdavky po mesiacoch')+'">';
  for(var v=0;v<=top+1e-9;v+=step){var y=pt+ih-v/top*ih;
    s+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+y+'" y2="'+y+'" stroke="var(--line)"/><text x="'+(pl-8)+'" y="'+(y+4)+'" text-anchor="end" font-size="12" fill="var(--ink-3)">'+short(v)+'</text>'}
  for(var i=first;i<=last;i++){
    var d=data[i],k=i-first,cx=pl+gw*k+gw/2,sel=S.mode==='month'&&S.m===i+1;
    if(sel)s+='<rect x="'+(pl+gw*k+1)+'" y="'+pt+'" width="'+(gw-2)+'" height="'+ih+'" rx="8" fill="var(--paper-2)"/>';
    var hi=d.inc/top*ih,he=d.exp/top*ih;
    if(one)s+='<path style="--k:'+k+'" d="'+barPath(cx-bw/2,pt+ih-he,bw,he,4)+'" fill="var(--exp)"/>';
    else s+='<path style="--k:'+k+'" d="'+barPath(cx-bw-1,pt+ih-hi,bw,hi,4)+'" fill="var(--inc)"/><path style="--k:'+k+'" d="'+barPath(cx+1,pt+ih-he,bw,he,4)+'" fill="var(--exp)"/>';
    s+='<text x="'+cx+'" y="'+(H-8)+'" text-anchor="middle" font-size="12" fill="'+(sel?'var(--ink)':'var(--ink-2)')+'" font-weight="'+(sel?600:400)+'">'+MS[i]+'</text>';
    s+='<rect data-i="'+i+'" x="'+(pl+gw*k)+'" y="0" width="'+gw+'" height="'+H+'" fill="transparent" style="cursor:pointer"/>';
  }
  el.innerHTML=s+'</svg>';
  var tip=document.createElement('div');tip.className='tip';tip.style.display='none';el.appendChild(tip);
  var picked=-1;
  function show(i,ev){
    var d=data[i],b=d.inc-d.exp;
    tip.innerHTML='<b>'+MONTHS[i]+' '+S.y+'</b>'+(one?'':'<div><span>Príjmy</span><span class="n">'+eur(d.inc)+'</span></div>')+'<div><span>Výdavky</span><span class="n">'+eur(d.exp)+'</span></div>'+(one?'':'<div><span>Bilancia</span><span class="n">'+(b<0?'−':'+')+eur(b)+'</span></div>');
    tip.style.display='block';var r=el.getBoundingClientRect(),x=ev.clientX-r.left+14;
    if(x+tip.offsetWidth>W)x=ev.clientX-r.left-tip.offsetWidth-14;
    tip.style.left=Math.max(0,x)+'px';tip.style.top='6px';
  }
  function go(i){S.mode='month';S.m=i+1;var y=window.scrollY;render();window.scrollTo(0,y)}
  $$('rect[data-i]',el).forEach(function(r){
    var i=+r.getAttribute('data-i');
    r.addEventListener('pointermove',function(e){if(e.pointerType!=='touch')show(i,e)});
    r.addEventListener('pointerleave',function(e){if(e.pointerType!=='touch')tip.style.display='none'});
    r.addEventListener('click',function(e){
      go(i)});
    r.addEventListener('pointerdown',function(e){S.lastPtr=e.pointerType});
  });
  var ys=$('#ysum');if(ys){var d0=S.mode==='month'?data[S.m-1]:null;ys.innerHTML=d0?'<b>'+MONTHS[S.m-1]+'</b>'+(one?'':'<span>Príjmy <i class="n">'+eur(d0.inc)+'</i></span>')+'<span>Výdavky <i class="n">'+eur(d0.exp)+'</i></span>'+(one?'':'<span>Bilancia <i class="n">'+(d0.inc-d0.exp<0?'−':'+')+eur(d0.inc-d0.exp)+'</i></span>'):''}
  $('#ytbl').innerHTML=S.tbl?'<table class="t"><tr><th>Mesiac</th>'+(one?'':'<th>Príjmy</th>')+'<th>Výdavky</th>'+(one?'':'<th>Bilancia</th>')+'</tr>'+data.slice(first,last+1).map(function(d,k){var i=first+k;return '<tr><td>'+MONTHS[i]+'</td>'+(one?'':'<td class="n">'+eur(d.inc)+'</td>')+'<td class="n">'+eur(d.exp)+'</td>'+(one?'':'<td class="n">'+(d.inc-d.exp<0?'−':'')+eur(d.inc-d.exp)+'</td>')+'</tr>'}).join('')+'</table>':'';
}
var rt;window.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){if(S.loaded&&S.tab==='stats')drawYear()},120)});

/* ====================== záznamy ====================== */
function renderList(){
  var f=S.flt,cats=S.cats.filter(function(c){return !f.type||c.type===f.type});
  var nact=(f.type?1:0)+(f.cats.length?1:0)+(S.mode!=='month'?1:0);
  $('#app').innerHTML=(S.from==='stats'?'<button class="btn ghost sm back" data-a="tab" data-v="stats">'+ic('chev')+'Späť na Grafy</button>':'')+'<div class="head"><h1>Záznamy</h1>'+(S.mode==='all'?'':pnav())+'</div>'+
   '<div class="fbar"><div class="sbox">'+ic('search')+'<input class="inp" data-f="q" placeholder="Hľadať položku" aria-label="Hľadať položku" value="'+esc(f.q)+'"></div>'+
   '<button type="button" class="ibtn bd selbtn2'+(S.selOn?' on':'')+'" data-a="selmode" aria-pressed="'+(S.selOn?'true':'false')+'" aria-label="Vybrať viac záznamov" title="Vybrať viac záznamov">'+ic('checks')+'</button>'+
   '<button type="button" class="ibtn bd fbtn'+(S.fopen||nact?' on':'')+'" data-a="ftoggle" aria-expanded="'+(S.fopen?'true':'false')+'" aria-label="Filtre'+(nact?' (aktívne: '+nact+')':'')+'">'+ic('filter')+(nact?'<i class="fcnt">'+nact+'</i>':'')+'</button></div>'+
   '<div class="fpanel'+(S.fopen?' open':'')+'">'+
   '<div class="seg" role="group" aria-label="Obdobie">'+[['month','Mesiac'],['year','Rok'],['all','Všetko']].map(function(x){return '<button data-a="pmode" data-v="'+x[0]+'" class="'+(S.mode===x[0]?'on':'')+'">'+x[1]+'</button>'}).join('')+'</div>'+
   '<div class="seg" role="group" aria-label="Typ">'+[['','Všetko'],['Výdavok','Výdavky'],['Príjem','Príjmy']].map(function(x){return '<button data-a="ftype" data-v="'+x[0]+'" class="'+(f.type===x[0]?'on':'')+'">'+x[1]+'</button>'}).join('')+'</div>'+
   cmsHtml(f.type,f.cats)+'</div>'+
   '<div id="lst"></div>';
  drawList();
}
function drawList(){
  var f=S.flt,q=f.q.trim().toLowerCase(),filtered=!!(f.q.trim()||f.type||f.cats.length);
  var inP=S.recs.filter(inPeriod);
  var a=sortRecs(inP).filter(function(r){return (!f.type||r.type===f.type)&&(!f.cats.length||f.cats.indexOf(r.cat)>=0)&&(!q||(r.desc+' '+r.cat+' '+(r.note||'')).toLowerCase().indexOf(q)>=0)});
  var out='';S.lastIds=a.map(function(r){return r.id});
  var vis={};S.lastIds.forEach(function(i){vis[i]=1});Object.keys(S.sel).forEach(function(i){if(!vis[i])delete S.sel[i]});
  if(!S.recs.length)out=emptyState({title:'Zatiaľ tu nič nie je',text:'Zapíš prvý príjem alebo výdavok, prehľad sa vyplní sám.',btns:'<button class="btn primary" data-a="add">'+ic('plus')+'Pridať záznam</button>'});
  else if(!inP.length)out=emptyState({title:'Žiadne záznamy '+periodZa(),text:'Skús iné obdobie alebo pridaj nový záznam.',btns:'<button class="btn primary" data-a="add">'+ic('plus')+'Pridať záznam</button><button class="btn ghost" data-a="pmode" data-v="all">Zobraziť všetko</button>'});
  else if(!a.length)out=emptyState({icon:'search',title:'Nič sa nenašlo',text:'Skús iné slovo alebo zruš filtre.',btns:'<button class="btn ghost" data-a="clr">Zrušiť filtre</button>'});
  else{
    var inc=0,ex=0;a.forEach(function(r){if(r.type==='Príjem')inc+=r.amt;else ex+=r.amt});
    out='<div class="summ"><div class="sc"><span class="t"><i class="sw inc"></i>Príjmy</span><b class="n">'+eur(inc)+'</b></div><div class="sc"><span class="t"><i class="sw exp"></i>Výdavky</span><b class="n">'+eur(ex)+'</b></div></div>'+
     (filtered?'<div class="scn"><span>'+a.length+' '+(a.length===1?'záznam':a.length<=4?'záznamy':'záznamov')+'</span><button class="lnk act" data-a="clr">'+ic('close')+'Zrušiť filtre</button></div>':'')+
     '<div class="tbl"><div class="th"><span></span><span>Položka</span><span>Kategória</span><span class="r">Suma</span><span></span></div>';
    var last='',shown=a.slice(0,S.limit),dayTot={};
    a.forEach(function(r){dayTot[r.date]=(dayTot[r.date]||0)+(r.type==='Príjem'?r.amt:-r.amt)});
    shown.forEach(function(r){
      if(r.date!==last){last=r.date;out+='<div class="dh'+(r.date===S.today?' today':'')+'"><span>'+dayLabel(r.date)+'</span><span class="n">'+(dayTot[r.date]<0?'−':'+')+eur(dayTot[r.date])+'</span></div>'}
      out+=txRow(r);
    });
    out+='</div>';
    if(a.length>shown.length)out+='<div style="text-align:center;margin-top:14px"><button class="btn ghost" data-a="more">Zobraziť ďalšie ('+(a.length-shown.length)+')</button></div>';
  }
  $('#lst').innerHTML=out;selUpdate();
}

/* ====================== pravidelné platby ====================== */
function nextDue(r){
  var t=S.today.split('-'),y=+t[0],m=+t[1];
  if(r.last){y=+r.last.slice(0,4);m=+r.last.slice(5,7)+1;if(m>12){m=1;y++}}
  var dim=new Date(y,m,0).getDate(),d=Math.min(r.day,dim);
  return {t:new Date(y,m-1,d).getTime(),text:d+'. '+MONTHS_G[m-1]+(y!==+t[0]?' '+y:''),short:d+'. '+MS[m-1].toLowerCase()+(y!==+t[0]?' '+y:'')};
}
function renderSettings(){
  var se=getSess(),nr=S.rules.filter(function(r){return r.active}).length,nc=S.cats.length;
  function row(tab,icon,t,sub){return '<div class="rl" role="button" tabindex="0" data-a="tab" data-v="'+tab+'"><span class="tile">'+ic(icon)+'</span><span class="rm">'+t+'</span><span class="rs">'+sub+'</span><span class="ra go">'+ic('chev')+'</span></div>'}
  $('#app').innerHTML='<div class="head"><div><h1>Nastavenia</h1></div></div>'+
   '<div class="tbl" style="margin-top:16px">'+row('rec','repeat','Pravidelné platby',nr?nr+' aktívnych':'Žiadne')+row('cat','tag','Kategórie',nc+' kategórií')+row('quick','bolt','Rýchly výber','Tlačidlá pri pridávaní záznamu')+'</div>'+
   '<h2 class="sech">Zobrazenie čísel</h2><div class="tbl"><div class="acc qs"><div class="qst"><b>Bez investícií a veľkých nákupov</b><span>Skryje z Prehľadu a Grafov výdavky v kategóriách označených „Mimo bežných výdavkov“. Platí na všetkých tvojich zariadeniach.</span></div><label class="switch"><input type="checkbox" data-big="1" aria-label="Bez investícií a veľkých nákupov"'+(S.hideBig?' checked':'')+'></label></div></div>'+
   '<h2 class="sech">Rýchly štart</h2><div class="tbl"><div class="acc qs"><div class="qst"><b>Otvoriť okamžite</b><span>Zapamätá si posledné údaje v tomto zariadení a ukáže ich hneď, kým sa načíta aktuálny stav. Po odhlásení sa vymažú.</span></div><label class="switch"><input type="checkbox" data-qs="1" aria-label="Rýchly štart"'+(cacheOn()?' checked':'')+'></label></div></div>'+
   '<h2 class="sech">Zabezpečenie</h2><div class="tbl"><div class="acc qs"><div class="qst"><b>Zámok appky</b><span>'+(alSupported()?'Pri otvorení vypýta odtlačok alebo zámku telefónu. Chráni pred tým, aby ti niekto otvoril appku na odomknutom telefóne.':'Tento prehliadač zámok nepodporuje.')+'</span></div><label class="switch"><input type="checkbox" data-al="1" aria-label="Zámok appky"'+(alOn()?' checked':'')+(alSupported()?'':' disabled')+'></label></div>'+
   (alOn()?'<div class="acc qs"><div class="qst"><b>Zamknúť</b><span>Po akej dobe mimo appky sa má zamknúť.</span></div><select class="inp" data-aldelay="1" aria-label="Zamknúť po">'+[['0','Hneď'],['60','Po 1 minúte'],['300','Po 5 minútach']].map(function(x){return '<option value="'+x[0]+'"'+(String(alDelay())===x[0]?' selected':'')+'>'+x[1]+'</option>'}).join('')+'</select></div>':'')+'</div>'+
   '<h2 class="sech">Vzhľad</h2><div class="seg" role="group" aria-label="Vzhľad">'+[['','Podľa systému'],['light','Svetlý'],['dark','Tmavý']].map(function(x){return '<button data-a="theme" data-v="'+x[0]+'" class="'+((ls('theme')||'')===x[0]?'on':'')+'">'+x[1]+'</button>'}).join('')+'</div>'+
   (se?'<h2 class="sech">Účet</h2><div class="tbl"><div class="acc"><div class="acc-w">'+avatar(se)+'<div><b>'+esc(se.name||se.email)+'</b><span>'+esc(se.email)+'</span></div></div><button class="btn ghost" data-a="logout">Odhlásiť sa</button></div></div>':'');
}
function renderRec(){
  var ex=0,inc=0;S.rules.forEach(function(r){if(!r.active)return;if(r.type==='Príjem')inc+=r.amt;else ex+=r.amt});
  var rules=S.rules.slice().sort(function(a,b){return (b.active-a.active)||nextDue(a).t-nextDue(b).t||a.desc.localeCompare(b.desc)});
  $('#app').innerHTML='<div class="head"><div><h1>Pravidelné platby</h1><div class="sub">Zapisujú sa samy v zvolený deň mesiaca, keď appku otvoríš.</div></div><button class="btn primary" data-a="newrule">'+ic('plus')+'Pridať platbu</button></div>'+
   '<section class="hero" style="padding-bottom:12px"><div class="trio" style="margin-top:16px;grid-template-columns:1fr 1fr"><div><div class="t"><i class="sw exp"></i>Mesačné výdavky</div><div class="v n">'+eur(ex)+'</div></div><div><div class="t"><i class="sw inc"></i>Mesačné príjmy</div><div class="v n">'+eur(inc)+'</div></div></div></section>'+
   (rules.length?'<div class="tbl">'+rules.map(function(r){
     var m=catMeta(r.type,r.cat);
     return '<div class="rl'+(r.active?'':' off')+'" role="button" tabindex="0" data-a="rule" data-v="'+esc(r.id)+'">'+tileH(m.icon)+'<span class="rm">'+esc(r.desc)+'</span>'+
      '<span class="rs rmeta">'+(r.active?'<span class="rmi" title="Každý mesiac">'+ic('repeat')+r.day+'.</span><span class="rmi" title="Najbližšie '+nextDue(r).text+'">'+ic('cal')+nextDue(r).short+'</span>':'<span class="rmi">'+ic('pause')+'Pozastavená</span>')+'</span><span class="ra n">'+(r.type==='Príjem'?'+':'−')+eur(r.amt)+'</span>'+
      '<label class="switch rt" data-a="none"><input type="checkbox" data-a="rtoggle" data-v="'+esc(r.id)+'" aria-label="Aktívna: '+esc(r.desc)+'"'+(r.active?' checked':'')+'></label></div>'}).join('')+'</div>'
   :emptyState({icon:'repeat',title:'Žiadne pravidelné platby',text:'Hypotéka, internet či ETF sa budú zapisovať samy každý mesiac.',btns:'<button class="btn primary" data-a="newrule">'+ic('plus')+'Pridať platbu</button>'}));
}
function openRule(id){
  var rule=id?S.rules.filter(function(r){return r.id===id})[0]:null,f={type:rule?rule.type:'Výdavok'};
  openModal(rule?'Upraviť platbu':'Nová pravidelná platba',function(root,close){
    root.innerHTML='<form class="qf" novalidate><div class="seg" role="group" aria-label="Typ"><button type="button" data-v="Výdavok">Výdavok</button><button type="button" data-v="Príjem">Príjem</button></div>'+
     '<div class="fld"><label>Názov</label><input class="inp" data-r="desc" autocomplete="off" placeholder="Napr. hypotéka, internet, ETF"></div>'+
     '<div class="field-row"><div class="fld"><label>Suma v eurách</label><input class="inp" data-r="amt" inputmode="decimal" placeholder="0,00"></div><div class="fld"><label>Deň v mesiaci</label><input class="inp" data-r="day" type="number" min="1" max="31" value="15"></div></div><div class="err" data-r="err" role="alert"></div>'+
     '<div class="fld"><label>Kategória</label>'+cselHtml('data-r="cat"',rule?rule.type:'Výdavok',rule?rule.cat:'','Vyber kategóriu')+'</div>'+
     (rule?'<div class="fld"><label class="switch"><input type="checkbox" data-r="act"> Platba je aktívna</label></div>':'<div class="fld"><label>Začať</label><select class="inp" data-r="start" style="width:100%"><option value="next">Od budúceho mesiaca</option><option value="this">Už tento mesiac, ak deň už nastal</option></select></div>')+
     '<button class="btn primary lg" type="submit" data-r="save">'+(rule?'Uložiť zmeny':'Pridať platbu')+'</button>'+(rule?'<button type="button" class="btn danger" data-r="del">'+ic('trash')+'Zmazať platbu</button>':'')+'</form>';
    var form=$('form',root),q=function(n){return $('[data-r="'+n+'"]',root)};
    function drawType(sel){
      form.className='qf '+(f.type==='Príjem'?'t-inc':'t-exp');
      $$('.seg button',root).forEach(function(b){b.classList.toggle('on',b.getAttribute('data-v')===f.type)});
      q('desc').setAttribute('list',f.type==='Príjem'?'dlP':'dlV');
      var cur=sel||(rule&&rule.type===f.type?rule.cat:'')||q('cat').value;
      var cl=catsOf(f.type);cselSet(q('cat'),f.type,cl.some(function(c){return c.name===cur})?cur:(cl[0]?cl[0].name:''));
    }
    if(rule){q('desc').value=rule.desc;q('amt').value=String(rule.amt).replace('.',',');q('day').value=rule.day;q('act').checked=rule.active}
    drawType();
    q('desc').addEventListener('change',function(){var s=suggest(f.type,q('desc').value);if(s&&s.cat)drawType(s.cat)});
    root.addEventListener('click',function(e){
      var b=e.target.closest('.seg [data-v]');if(b){f.type=b.getAttribute('data-v');drawType();return}
      if(e.target.closest('[data-r="del"]')){
        confirmDlg({title:'Zmazať platbu?',text:'Už vytvorené záznamy ostanú, nové sa pridávať nebudú.',ok:'Zmazať',danger:true}).then(function(ok){
          if(!ok)return;run('deleteRecurring',rule.id).then(function(rs){S.rules=rs;close();render();toast('Platba zmazaná')}).catch(function(er){toast(errMsg(er),{err:1})})});
      }
    });
    form.addEventListener('submit',function(e){
      e.preventDefault();var a=parseAmt(q('amt').value),nm=cap(q('desc').value);
      if(!nm){q('err').textContent='Zadaj názov platby.';q('desc').focus();return}
      if(!(a>0)){q('err').textContent='Zadaj sumu väčšiu ako 0.';q('amt').focus();return}
      q('err').textContent='';
      var d={id:rule?rule.id:uid(),desc:nm,type:f.type,cat:q('cat').value||fallbackCat(f.type),amt:a,day:Math.min(31,Math.max(1,parseInt(q('day').value,10)||15)),active:rule?q('act').checked:true,start:rule?undefined:q('start').value};
      q('save').disabled=true;saveRule(d).then(close).catch(function(er){q('save').disabled=false;q('err').textContent=errMsg(er)});
    });
  });
}
function saveRule(d){
  return run('saveRecurring',d).then(function(res){
    S.rules=res.rules;(res.created||[]).forEach(function(r){r.n=nextN();S.recs.push(r)});
    buildIdx();render();
    toast(res.created&&res.created.length?'Platba uložená, pridané záznamy: '+res.created.length:'Platba uložená');
  });
}

/* ====================== úprava rýchleho výberu ====================== */
/* ====================== rýchly výber (stránka) ====================== */
function qList(t){var d=S.qd&&S.qd[t];return d||topQuick(t).map(function(x){return {name:x.name,cat:x.cat||'',amt:x.amt}})}
function qSave(t,list){
  S.qd=S.qd||{};S.qd[t]=list;
  var items=[];
  ['Výdavok','Príjem'].forEach(function(k){
    var src=S.qd[k]||(hasMyQuick(k)?qList(k):[]);
    src.forEach(function(x){var nm=cap(x.name);if(nm)items.push({type:k,name:nm,cat:x.cat||'',amt:x.amt})})});
  render();
  return run('saveQuick',{items:items}).then(function(res){S.quick=res||{};S.qd={};render();mountPanel()}).catch(function(er){S.qd={};render();toast('Uloženie sa nepodarilo. '+errMsg(er),{err:1})});
}
function gotoCats(type){
  var x=$('#layer .ov [data-x]');if(x)x.click();
  S.from='';S.tab='cat';S.catTab=type==='Príjem'?'Príjem':'Výdavok';render();window.scrollTo(0,0);
}
function gotoQuick(type){
  var x=$('#layer .ov [data-x]');if(x)x.click();
  S.from='';S.tab='quick';S.qt=type==='Príjem'?'Príjem':'Výdavok';render();window.scrollTo(0,0);
}
function renderQuick(){
  var t=S.qt==='Príjem'?'Príjem':'Výdavok',custom=!!(S.qd&&S.qd[t])||hasMyQuick(t),list=qList(t);
  var seg='<div class="seg catseg" role="group" aria-label="Typ">'+[['Výdavok','Výdavky'],['Príjem','Príjmy']].map(function(x){return '<button data-a="qtab" data-v="'+x[0]+'" class="'+(t===x[0]?'on':'')+'">'+x[1]+' <span class="cn">'+qList(x[0]).length+'</span></button>'}).join('')+'</div>';
  var rows=list.map(function(x,i){
    var cat=x.cat||fallbackCat(t),m=catMeta(t,cat);
    return '<div class="rl qr" role="button" tabindex="0" data-a="qedit" data-i="'+i+'" aria-label="Upraviť: '+esc(x.name)+'">'+tileH(m.icon)+'<span class="rm">'+esc(x.name)+'</span>'+
      '<span class="rs">'+esc(cat)+(x.amt!=null?' · '+eur(x.amt):'')+'</span>'+
      '<span class="ra go"><button type="button" class="qgrip" data-grip="1" aria-label="Presunúť: ťahaním alebo šípkami hore a dole">'+ic('grip')+'</button></span></div>'}).join('');
  $('#app').innerHTML='<div class="head"><div><h1>Rýchly výber</h1><div class="sub">'+(custom?'Tvoj vlastný výber. Poradie zmeníš ťahaním za ikonu vpravo.':'Zatiaľ sa skladá sám z najčastejších položiek. Keď niečo zmeníš, uloží sa ako tvoj vlastný.')+'</div></div><button class="btn primary" data-a="qnew">'+ic('plus')+'Pridať položku</button></div>'+seg+
   (list.length?'<div class="tbl qtbl">'+rows+'</div>':emptyState({sm:1,icon:'bolt',title:'Zoznam je prázdny',text:'Po prvých záznamoch sa výber zloží sám alebo si pridaj vlastnú položku.',btns:'<button class="btn primary" data-a="qnew">'+ic('plus')+'Pridať položku</button>'}))+
   (custom?'<button class="lnk act qauto" data-a="qauto">Obnoviť automatický výber</button>':'');
}
function openQuickItem(t,i){
  var L=qList(t).slice(),isNew=i<0,it=isNew?{name:'',cat:fallbackCat(t),amt:null}:Object.assign({},L[i]);
  openModal(isNew?'Nová položka':'Upraviť položku',function(root,close){
    root.innerHTML='<form class="qf '+(t==='Príjem'?'t-inc':'t-exp')+'" novalidate>'+
     '<div class="fld"><label>Názov</label><input class="inp" data-r="name" maxlength="40" autocomplete="off" placeholder="Napr. Kaufland, obed" value="'+esc(it.name)+'"></div>'+
     '<div class="fld"><div class="lbl">Kategória</div>'+cselHtml('data-r="cat"',t,it.cat||fallbackCat(t))+'</div>'+
     '<div class="fld"><label>Pevná suma (nepovinné)</label><input class="inp" data-r="amt" inputmode="decimal" autocomplete="off" placeholder="Napr. 2,50" value="'+(it.amt!=null?esc(String(it.amt).replace('.',',')):'')+'"></div>'+
     '<div class="err" data-r="err" role="alert"></div>'+
     '<div class="qsub"><button class="btn primary lg" type="submit">Uložiť</button>'+(isNew?'':'<button type="button" class="btn danger" data-r="del">'+ic('trash')+'Zmazať položku</button>')+'</div></form>';
    var q=function(n){return $('[data-r="'+n+'"]',root)};
    $('form',root).addEventListener('submit',function(e){
      e.preventDefault();var nm=cap(q('name').value);
      if(!nm){q('err').textContent='Zadaj názov položky.';q('name').focus();return}
      var a=q('amt').value.trim(),amt=a?parseAmt(a):null;
      if(a&&!(amt>0)){q('err').textContent='Suma musí byť väčšia ako 0.';q('amt').focus();return}
      var o={name:nm,cat:q('cat').value||fallbackCat(t),amt:amt||null};
      if(isNew){if(L.length>=30){q('err').textContent='Najviac 30 položiek.';return}L.push(o)}else L[i]=o;
      close();qSave(t,L)});
    var d=q('del');if(d)d.addEventListener('click',function(){close();L.splice(i,1);qSave(t,L)});
    if(isNew&&isDesk())q('name').focus();
  });
}
/* ťahanie poradia na stránke Rýchly výber */
document.addEventListener('pointerdown',function(e){
  var g=e.target.closest&&e.target.closest('[data-grip]');if(!g||S.tab!=='quick'||(e.button&&e.button!==0))return;
  var t=S.qt==='Príjem'?'Príjem':'Výdavok',row=g.closest('.qr'),list=row.parentNode,L=qList(t).slice();e.preventDefault();
  var grab=e.clientY-row.getBoundingClientRect().top,y=e.clientY,tm;
  function place(){
    row.style.transform='';
    var others=$$('.qr',list).filter(function(x){return x!==row}),tgt=null;
    for(var k=0;k<others.length;k++){var r=others[k].getBoundingClientRect();if(y<r.top+r.height/2){tgt=others[k];break}}
    if(tgt?row.nextElementSibling!==tgt:row.nextElementSibling)list.insertBefore(row,tgt);
    row.style.transform='translateY('+(y-grab-row.getBoundingClientRect().top)+'px)';
  }
  function tick(){var d=y<70?-10:y>window.innerHeight-70?10:0;if(d){window.scrollBy(0,d);place()}}
  row.classList.add('drag');tm=setInterval(tick,16);place();
  function mv(ev){y=ev.clientY;place()}
  function up(){
    clearInterval(tm);document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',up);document.removeEventListener('pointercancel',up);
    S.qdrag=Date.now();
    var order=$$('.qr',list).map(function(x){return +x.getAttribute('data-i')});
    if(order.some(function(v,k){return v!==k}))qSave(t,order.map(function(k){return L[k]}));else render();
  }
  document.addEventListener('pointermove',mv);document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
});
document.addEventListener('keydown',function(e){
  var g=e.target.closest&&e.target.closest('[data-grip]');if(!g||S.tab!=='quick'||(e.key!=='ArrowUp'&&e.key!=='ArrowDown'))return;
  e.preventDefault();var t=S.qt==='Príjem'?'Príjem':'Výdavok',row=g.closest('.qr'),i=+row.getAttribute('data-i'),j=i+(e.key==='ArrowUp'?-1:1),L=qList(t).slice();
  if(j<0||j>=L.length)return;var tmp=L[i];L[i]=L[j];L[j]=tmp;qSave(t,L);
  var ng=$$('.qr [data-grip]')[j];if(ng)ng.focus();
});

/* ====================== kategórie ====================== */
var EMOJIS_OLD=['🛒','🍽️','🚗','🏠','🔧','📦','👕','💊','💇','📱','🎟️','✈️','👶','🎁','🛡️','📈','🏷️','🐾','📚','⚽','💼','💰','↩️','📌'];
function catUse(type,name){
  var n=0,m=0;
  S.recs.forEach(function(r){if(r.type===type&&r.cat===name)n++});
  S.rules.forEach(function(r){if(r.type===type&&r.cat===name)m++});
  return {recs:n,rules:m};
}
function isFallbackCat(type,name){return name===fallbackCat(type)}
function offBadge(){return '<i class="offb" role="img" title="Mimo bežných výdavkov" aria-label="Mimo bežných výdavkov">'+ic('eyeoff')+'</i>'}
function renderCats(){
  S.catTab=S.catTab==='Príjem'?'Príjem':'Výdavok';
  function group(type,title){
    var list=catsOf(type);
    var legend=list.some(function(c){return c.big})?'<div class="sub offleg">'+offBadge()+'Mimo bežných výdavkov. Pri zapnutom prepínači „Bez investícií a veľkých nákupov“ sa nezapočítavajú.</div>':'';
    return legend+(list.length?'<div class="tbl">'+list.map(function(c){
      var u=catUse(type,c.name),bits=[u.recs+' '+(u.recs===1?'záznam':u.recs>=2&&u.recs<=4?'záznamy':'záznamov')];
      return '<div class="rl" role="button" tabindex="0" data-a="cat" data-t="'+esc(type)+'" data-v="'+esc(c.name)+'" aria-label="Upraviť kategóriu: '+esc(c.name)+'">'+
       ''+tileH(c.icon)+'<span class="rm">'+esc(c.name)+(c.big?offBadge():'')+'</span><span class="rs">'+esc(bits.join(' · '))+'</span>'+
       '<span class="ra">'+ic('edit')+'</span></div>'}).join('')+'</div>'
     :'<div class="sub">Zatiaľ žiadne kategórie.</div>');
  }
  $('#app').innerHTML='<div class="head"><div><h1>Kategórie</h1><div class="sub">Pridaj, premenuj alebo zmaž kategórie. Premenovanie sa prepíše aj v histórii.</div></div><button class="btn primary" data-a="newcat">'+ic('plus')+'Pridať kategóriu</button></div>'+
   '<div class="seg catseg" role="group" aria-label="Typ">'+[['Výdavok','Výdavky'],['Príjem','Príjmy']].map(function(x){return '<button data-a="cattab" data-v="'+x[0]+'" class="'+(S.catTab===x[0]?'on':'')+'">'+x[1]+' <span class="cn">'+catsOf(x[0]).length+'</span></button>'}).join('')+'</div>'+
   group(S.catTab,'');
}
function openCat(type,name){
  var cat=name?catMeta(type,name):null,f={type:cat?cat.type:(type||'Výdavok'),icon:cat?(iconKey(cat.icon)||cat.icon):'pin'},fb=cat&&isFallbackCat(cat.type,cat.name);
  openModal(cat?'Upraviť kategóriu':'Nová kategória',function(root,close){
    root.innerHTML='<form class="qf" novalidate>'+
     (cat?'':'<div class="seg" role="group" aria-label="Typ"><button type="button" data-v="Výdavok">Výdavok</button><button type="button" data-v="Príjem">Príjem</button></div>')+
     '<div class="fld"><label>Názov</label><input class="inp" data-r="name" autocomplete="off" maxlength="40" placeholder="Napr. Zvieratá, Šport"'+(fb?' disabled':'')+'>'+(fb?'<div class="sub" style="margin-top:6px">Táto kategória sa používa ako predvolená, názov sa nedá zmeniť.</div>':'')+'</div>'+
     '<div class="fld"><label>Ikona</label><div class="chips" data-r="emo"></div></div>'+
     '<div data-r="exp"><div class="fld"><label class="switch swrow"><input type="checkbox" data-r="big"><span><b>Mimo bežných výdavkov</b><i>Investície a veľké nákupy. Dajú sa skryť z Prehľadu a Grafov.</i></span></label></div></div>'+
     '<div class="err" data-r="err" role="alert"></div>'+
     '<button class="btn primary lg" type="submit" data-r="save">'+(cat?'Uložiť zmeny':'Pridať kategóriu')+'</button>'+
     (cat&&!fb&&(S.caps||[]).indexOf('merge')>=0&&catsOf(cat.type).length>1?'<button type="button" class="btn quiet" data-r="mrg">Zlúčiť s inou kategóriou</button><div class="fld" data-r="mrgl" hidden><label>Presunúť všetko do</label><div class="chips" data-r="mrgc"></div></div>':'')+(cat&&!fb?'<button type="button" class="btn danger" data-r="del">'+ic('trash')+'Zmazať kategóriu</button>':'')+'</form>';
    var form=$('form',root),q=function(n){return $('[data-r="'+n+'"]',root)};
    function drawEmo(){q('emo').innerHTML=Object.keys(CI).map(function(k){return '<button type="button" class="ipk tile hue-'+CI[k].g+(k===f.icon?' on':'')+'" data-e="'+k+'" aria-label="Ikona: '+k+'" aria-pressed="'+(k===f.icon)+'">'+catIc(k)+'</button>'}).join('')}
    function draw(){
      form.className='qf '+(f.type==='Príjem'?'t-inc':'t-exp');
      $$('.seg button',root).forEach(function(b){b.classList.toggle('on',b.getAttribute('data-v')===f.type)});
      q('exp').hidden=f.type==='Príjem';drawEmo();
    }
    if(cat){q('name').value=cat.name;q('big').checked=!!cat.big}
    draw();
    root.addEventListener('click',function(e){
      var b=e.target.closest('.seg [data-v]');if(b){f.type=b.getAttribute('data-v');draw();return}
      var em=e.target.closest('[data-e]');if(em){f.icon=em.getAttribute('data-e');drawEmo();return}
      if(e.target.closest('[data-r="mrg"]')){
        q('mrgc').innerHTML=catsOf(cat.type).filter(function(c){return c.name!==cat.name}).map(function(c){return '<button type="button" class="chip" data-mg="'+esc(c.name)+'">'+catIc(c.icon)+esc(c.name)+'</button>'}).join('');
        q('mrgl').hidden=false;e.target.closest('[data-r="mrg"]').style.display='none';return}
      var mg=e.target.closest('[data-mg]');if(mg){
        var tg=mg.getAttribute('data-mg'),uu=catUse(cat.type,cat.name);
        confirmDlg({title:'Zlúčiť „'+cat.name+'“ do „'+tg+'“?',text:'Všetky záznamy, pravidelné platby a rýchle položky z kategórie „'+cat.name+'“ sa presunú do „'+tg+'“ a „'+cat.name+'“ sa zmaže. Nedá sa to vrátiť.',ok:'Zlúčiť',danger:true}).then(function(ok){
          if(!ok)return;
          run('deleteCategory',{type:cat.type,name:cat.name,moveTo:tg}).then(function(res){
            if(res.movedTo!==tg)throw new Error('Backend nepodporuje zlúčenie. Nasaď novú verziu v Apps Script.');
            S.cats=S.cats.filter(function(c){return !(c.type===cat.type&&c.name===cat.name)});
            recatLocal(cat.type,cat.name,tg);
            ['Výdavok','Príjem'].forEach(function(t){((S.quick||{})[t]||[]).forEach(function(x){if(t===cat.type&&x.cat===cat.name)x.cat=tg})});
            close();buildIdx();render();toast('Kategórie zlúčené')}).catch(function(er){toast(errMsg(er),{err:1})})});
        return}
      if(e.target.closest('[data-r="del"]')){
        var u=catUse(cat.type,cat.name),to=fallbackCat(cat.type),txt=(u.recs||u.rules)?
          (u.recs?u.recs+' '+(u.recs===1?'záznam':u.recs<=4?'záznamy':'záznamov'):'')+(u.recs&&u.rules?' a ':'')+(u.rules?u.rules+' '+(u.rules===1?'pravidelná platba':u.rules<=4?'pravidelné platby':'pravidelných platieb'):'')+' sa presunie do kategórie „'+to+'“. Záznamy sa nemažú.':'Kategória nemá žiadne záznamy.';
        confirmDlg({title:'Zmazať kategóriu „'+cat.name+'“?',text:txt,ok:'Zmazať',danger:true}).then(function(ok){
          if(!ok)return;
          run('deleteCategory',{type:cat.type,name:cat.name}).then(function(res){
            S.cats=S.cats.filter(function(c){return !(c.type===cat.type&&c.name===cat.name)});
            if(res.fallbackAdded)S.cats.push(res.fallbackAdded);
            recatLocal(cat.type,cat.name,res.movedTo);
            close();buildIdx();render();toast('Kategória zmazaná')}).catch(function(er){toast(errMsg(er),{err:1})})});
      }
    });
    form.addEventListener('submit',function(e){
      e.preventDefault();var nm=cap(q('name').value);
      if(!nm){q('err').textContent='Zadaj názov kategórie.';q('name').focus();return}
      q('err').textContent='';
      var d={type:f.type,name:nm,icon:f.icon||'pin',big:f.type==='Výdavok'&&q('big').checked};
      if(cat)d.oldName=cat.name;
      q('save').disabled=true;
      run(cat?'updateCategory':'addCategory',d).then(function(res){
        if(cat){
          S.cats=S.cats.map(function(c){return c.type===cat.type&&c.name===cat.name?{type:res.type,name:res.name,icon:res.icon,big:res.big}:c});
          if(res.name!==cat.name){recatLocal(cat.type,cat.name,res.name);buildIdx()}
        }else S.cats.push({type:res.type,name:res.name,icon:res.icon,big:res.big});
        close();render();toast(cat?'Kategória uložená':'Kategória pridaná');
      }).catch(function(er){q('save').disabled=false;q('err').textContent=errMsg(er)});
    });
  });
}
function recatLocal(type,from,to){
  S.recs.forEach(function(r){if(r.type===type&&r.cat===from)r.cat=to});
  S.rules.forEach(function(r){if(r.type===type&&r.cat===from)r.cat=to});
  if(!S.flt.type||S.flt.type===type){var fi=S.flt.cats.indexOf(from);if(fi>=0){S.flt.cats.splice(fi,1);if(S.flt.cats.indexOf(to)<0)S.flt.cats.push(to)}}
}

/* ====================== akcie (delegované udalosti) ====================== */
function applyTheme(){var t=ls('theme');if(t==='dark'||t==='light')document.documentElement.setAttribute('data-theme',t);else document.documentElement.removeAttribute('data-theme')}
var ACT={
  add:function(){openAdd()},
  tab:function(el){S.from='';S.anim=true;S.tab=el.getAttribute('data-v');if(S.tab==='dash'&&S.mode!=='month')S.mode='month';S.limit=100;render();window.scrollTo(0,0)},
  pmode:function(el){S.anim=true;S.mode=el.getAttribute('data-v');S.limit=100;render()},
  pshift:function(el){S.anim=true;S.slide=+el.getAttribute('data-v');shift(+el.getAttribute('data-v'));S.limit=100;render()},
  bd:function(el){S.bd[el.getAttribute('data-k')]=el.getAttribute('data-v');S.bdOpen='';S.bdAll=false;var y=window.scrollY;if(S.tab==='stats')renderStats();else renderDash();window.scrollTo(0,y)},
  tbl:function(){S.tbl=!S.tbl;renderStats()},
  edit:function(el){if(S.selOn&&el.closest('#lst')){togSel(el.getAttribute('data-v'));return}openEdit(el.getAttribute('data-v'))},
  del:function(el){if(S.selOn&&el.closest('#lst'))return;askDelete(el.getAttribute('data-v'))},
  dup:function(el){if(S.selOn&&el.closest('#lst'))return;dupNow(el.getAttribute('data-v'))},
  selmode:function(){S.selOn=!S.selOn;if(!S.selOn)S.sel={};selUpdate()},
  selx:function(){S.selOn=false;S.sel={};selUpdate()},
  selall:function(){var ids=S.lastIds||[],all=ids.length&&ids.every(function(i){return S.sel[i]});S.sel={};if(!all)ids.forEach(function(i){S.sel[i]=1});selUpdate()},
  selcat:function(){bulkCat()},
  seldel:function(){bulkDel()},
  bopen:function(el){
    var k=el.getAttribute('data-k'),was=S.bdOpen===k,wrap=el.closest('.bwrap'),pn=wrap&&$('.bpanel',wrap);
    function apply(){S.bdOpen=was?'':k;var y=window.scrollY;renderStats();window.scrollTo(0,y);
      if(!was&&!reduced()){var np=$('.bwrap.open .bpanel');if(np&&np.animate){var h=np.offsetHeight;np.style.overflow='hidden';np.animate([{height:'0px',opacity:0},{height:h+'px',opacity:1}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'}).onfinish=function(){np.style.overflow=''}}}}
    if(was&&pn&&pn.animate&&!reduced()){pn.style.overflow='hidden';wrap.classList.remove('open');pn.animate([{height:pn.offsetHeight+'px',opacity:1},{height:'0px',opacity:0}],{duration:200,easing:'ease-in'}).onfinish=apply}
    else apply()},
  ball:function(){S.bdAll=!S.bdAll;var y=window.scrollY;renderStats();window.scrollTo(0,y)},
  cclear:function(){S.chartCat='';renderStats()},
  bchart:function(el){S.chartCat=el.getAttribute('data-v');S.chartGrow=true;renderStats();var c=$('#yr');if(c)c.scrollIntoView({behavior:'smooth',block:'center'})},
  fitem:function(el){S.from=el.getAttribute('data-b')||'';S.flt={q:el.getAttribute('data-v'),type:el.getAttribute('data-t'),cats:[]};S.tab='list';S.limit=100;render();window.scrollTo(0,0)},
  fcat:function(el){S.from=el.getAttribute('data-b')||'';S.flt={q:'',type:el.getAttribute('data-t'),cats:[el.getAttribute('data-v')]};S.tab='list';S.limit=100;render();window.scrollTo(0,0)},
  ftype:function(el){S.flt.type=el.getAttribute('data-v');var ok=cselCats(S.flt.type).map(function(c){return c.name});S.flt.cats=S.flt.cats.filter(function(n){return ok.indexOf(n)>=0});S.limit=100;renderList()},
  ftoggle:function(el){S.fopen=!S.fopen;var p=$('.fpanel');if(p)p.classList.toggle('open',S.fopen);el.classList.toggle('on',S.fopen);el.setAttribute('aria-expanded',S.fopen?'true':'false')},
  clr:function(){S.flt={q:'',type:'',cats:[]};renderList()},
  more:function(){S.limit+=150;drawList()},
  rule:function(el){openRule(el.getAttribute('data-v'))},
  newrule:function(){openRule(null)},
  cat:function(el){openCat(el.getAttribute('data-t'),el.getAttribute('data-v'))},
  theme:function(el){ls('theme',el.getAttribute('data-v'));applyTheme();renderSettings()},
  aldelay:function(el){ls('aldelay',el.getAttribute('data-v'));render()},
  qtab:function(el){S.qt=el.getAttribute('data-v');var y=window.scrollY;render();window.scrollTo(0,y)},
  qnew:function(){openQuickItem(S.qt==='Príjem'?'Príjem':'Výdavok',-1)},
  qedit:function(el){if(Date.now()-(S.qdrag||0)<400)return;openQuickItem(S.qt==='Príjem'?'Príjem':'Výdavok',+el.getAttribute('data-i'))},
  qauto:function(){var t=S.qt==='Príjem'?'Príjem':'Výdavok';confirmDlg({title:'Obnoviť automatický výber?',text:'Tvoj vlastný zoznam sa zmaže a výber sa znova zloží sám z najčastejších položiek.',ok:'Obnoviť',danger:true}).then(function(ok){if(ok)qSave(t,[])})},
  newcat:function(){openCat(S.catTab,null)},
  cattab:function(el){S.catTab=el.getAttribute('data-v');var y=window.scrollY;render();window.scrollTo(0,y)},
  none:function(){},
  retry:function(){load()},
  logout:function(){lock('')}
};
document.addEventListener('click',function(e){
  var el=e.target.closest('[data-a]');if(!el)return;var a=el.getAttribute('data-a');
  if(a==='rtoggle'||a==='none')return;
  if(ACT[a])ACT[a](el,e);
});
document.addEventListener('change',function(e){
  var t=e.target;
  if(t.matches('[data-aldelay]')){ls('aldelay',t.value);return}
  if(t.matches('[data-qs]')){ls('quickstart',t.checked?'1':'0');if(t.checked)saveCache({records:S.recs,categories:S.cats,quick:S.quick,rules:S.rules,caps:S.caps||[],settings:{hideBig:S.hideBig?'1':'0'},today:S.today,title:document.title});else dropCache();toast(t.checked?'Rýchly štart zapnutý':'Rýchly štart vypnutý');return}
  if(t.matches('[data-al]')){
    t.disabled=true;
    if(t.checked)alEnroll().then(function(){toast('Zámok appky zapnutý');render()}).catch(function(er){t.checked=false;t.disabled=false;toast('Zámok sa nepodarilo zapnúť. '+(er&&er.name==='NotAllowedError'?'Overenie bolo zrušené.':'Skontroluj, že máš v telefóne nastavený zámok obrazovky.'),{err:1})});
    else alVerify().then(function(){ls('alcred','');toast('Zámok appky vypnutý');render()}).catch(function(){t.checked=true;t.disabled=false;toast('Na vypnutie zámku treba overenie.',{err:1})});
    return;
  }
  if(t.matches('[data-big]')){
    S.hideBig=t.checked;ls('hideBig',S.hideBig?'1':'0');
    run('saveSetting',{key:'hideBig',value:S.hideBig?'1':'0'}).catch(function(){toast('Nastavenie sa nepodarilo uložiť do tabuľky, platí zatiaľ len v tomto zariadení.',{err:1})});
    return}
  if(t.matches('[data-a="rtoggle"]')){
    var r=S.rules.filter(function(x){return x.id===t.getAttribute('data-v')})[0];if(!r)return;
    var want=t.checked;saveRule(Object.assign({},r,{active:want,start:undefined})).catch(function(er){t.checked=!want;toast(errMsg(er),{err:1})});return}
  if(t.matches('[data-f="ccat"]')){S.chartCat=t.value;renderStats();return}
});
document.addEventListener('input',function(e){if(e.target.matches('[data-f="q"]')){S.flt.q=e.target.value;S.limit=100;drawList()}});

/* ====================== štart ====================== */
function skeleton(){
  renderNav();
  function r(h,w,m){return '<div class="sk" style="height:'+h+'px;'+(w?'width:'+w+';':'')+'margin-bottom:'+(m||0)+'px"></div>'}
  var row='<div class="skrow"><div class="sk" style="width:38px;height:38px;border-radius:10px"></div><div style="flex:1">'+r(14,'45%',8)+r(8,'',0)+'</div><div class="sk" style="width:60px;height:14px"></div></div>';
  $('#app').innerHTML='<div class="head" style="margin-bottom:18px">'+r(32,'150px')+r(40,'170px')+'</div>'+
   '<div style="display:flex;gap:10px;margin-bottom:12px">'+r(22,'86px')+'</div>'+r(48,'62%',20)+
   '<div class="skrow3"><div>'+r(12,'60%',8)+r(22,'80%')+'</div><div>'+r(12,'60%',8)+r(22,'80%')+'</div><div>'+r(12,'60%',8)+r(22,'80%')+'</div></div>'+
   '<div style="margin:30px 0 14px">'+r(22,'190px')+'</div>'+row+row+row+row;
}
function cacheOn(){return ls('quickstart')==='1'}
function saveCache(d){if(!cacheOn())return;try{localStorage.setItem('uc_cache',JSON.stringify({records:d.records,categories:d.categories,quick:d.quick||{},rules:d.rules||[],settings:d.settings||{},caps:d.caps||[],today:d.today,title:d.title}))}catch(e){}}
function dropCache(){try{localStorage.removeItem('uc_cache')}catch(e){}}
function syncBar(on){var tg=$('#synctag');if(!tg){tg=document.createElement('div');tg.id='synctag';tg.className='synctag';tg.setAttribute('role','status');tg.innerHTML=ic('refresh')+'<span>Synchronizujem…</span>';document.body.appendChild(tg)}tg.hidden=!on;var b=$('#syncbar');if(!b){b=document.createElement('div');b.id='syncbar';b.className='syncbar';b.setAttribute('role','status');b.setAttribute('aria-label','Aktualizujem údaje');document.body.appendChild(b)}b.hidden=!on}
function handleLaunch(){
  try{
    var u=new URL(location.href),n=u.searchParams.get('new');if(!n)return;
    u.searchParams.delete('new');history.replaceState(null,'',u.pathname+(u.search||'')+u.hash);
    S.addType=n==='income'?'Príjem':'Výdavok';
    if(isDesk())mountPanel();
    openAdd();
  }catch(e){}
}
function boot(d,stale){
  var first=!S.loaded;
  if(first&&!stale)S.anim=true;
  S.recs=d.records;S.cats=d.categories;S.quick=d.quick||{};S.rules=d.rules||[];S.caps=d.caps||[];S.today=d.today;S.loaded=true;S.stale=!!stale;
  S.hideBig=(d.settings&&d.settings.hideBig!=null)?d.settings.hideBig==='1':ls('hideBig')==='1';
  if(d.settings&&d.settings.hideBig!=null)ls('hideBig',d.settings.hideBig);
  if(first){var t=d.today.split('-');S.y=+t[0];S.m=+t[1]}
  if(d.title)document.title=d.title;
  if(!stale)saveCache(d);
  buildIdx();renderAcct();render();
  if(first)handleLaunch();
  if(!stale&&d.createdCount)toast('Pridané pravidelné záznamy: '+d.createdCount);
}
/** Načíta údaje; ak sa počas načítavania niečo zapísalo, odpoveď môže byť staršia než zápis, preto sa načíta znova. */
function getData(n){
  var t0=Date.now();n=n||0;
  return run('getInitialData').then(function(d){
    if((S.pend>0||(S.mutAt||0)>=t0)&&n<5)return new Promise(function(res){setTimeout(function(){res(getData(n+1))},600)});
    return d;
  });
}
function load(){
  var cached=null;
  if(cacheOn()&&!S.loaded){try{cached=JSON.parse(localStorage.getItem('uc_cache')||'null')}catch(e){}}
  if(cached&&cached.records&&cached.categories&&cached.today){boot(cached,true);syncBar(true)}
  else skeleton();
  getData().then(function(d){syncBar(false);boot(d)}).catch(function(e){
    syncBar(false);
    if(e&&e.auth)return;
    if(S.loaded){toast('Zobrazujem naposledy uložené údaje, aktualizácia sa nepodarila.',{err:1});return}
    $('#app').innerHTML=emptyState({icon:'wifi',title:'Údaje sa nepodarilo načítať',text:errMsg(e)+' Skontroluj pripojenie a skús to znova.',btns:'<button class="btn primary" data-a="retry">Skúsiť znova</button>'});
  });
}

/* ====================== gestá: swipe na riadku, obnovenie ťahom, graf ====================== */
(function(){
  var st=null,blockUntil=0,TH=84,lp=null,lpTouch=false;
  function reset(row,animate){
    if(!row)return;row.classList.remove('swp','sl','sr','hit');row.style.transform='';row.style.removeProperty('--sw');
  }
  document.addEventListener('pointerdown',function(e){
    if(e.pointerType!=='touch')return;
    var row=e.target.closest('.tx');if(!row||row.closest('#layer')||e.target.closest('button'))return;if(S.selOn&&row.closest('#lst'))return;
    st={row:row,x:e.clientX,y:e.clientY,id:e.pointerId,on:false,dx:0,hit:false};
    clearTimeout(lp);var rid=row.getAttribute('data-v');
    lp=setTimeout(function(){if(!st||st.on||st.row!==row)return;st=null;blockUntil=Date.now()+350;buzz(22);rowMenu(rid)},480);
  });
  document.addEventListener('contextmenu',function(e){if(e.target.closest&&e.target.closest('.tx')&&lpTouch)e.preventDefault()});
  document.addEventListener('pointerdown',function(e){lpTouch=e.pointerType==='touch'},true);
  document.addEventListener('pointermove',function(e){
    if(!st||e.pointerId!==st.id)return;
    var dx=e.clientX-st.x,dy=e.clientY-st.y;
    if(Math.abs(dx)>8||Math.abs(dy)>8)clearTimeout(lp);
    if(!st.on){
      if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){st=null;return}
      if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.4){st.on=true;st.row.classList.add('swp');try{st.row.setPointerCapture(e.pointerId)}catch(_){}}
      else return;
    }
    var d=Math.max(-190,Math.min(190,dx));st.dx=d;
    st.row.style.transform='translateX('+d+'px)';st.row.style.setProperty('--sw',Math.abs(d)+'px');
    st.row.classList.toggle('sl',d<0);st.row.classList.toggle('sr',d>0);
    var hit=Math.abs(d)>=TH;if(hit!==st.hit){st.hit=hit;st.row.classList.toggle('hit',hit);if(hit)buzz(12)}
  });
  function end(e,cancel){
    clearTimeout(lp);if(!st||e.pointerId!==st.id)return;var s0=st;st=null;
    if(!s0.on)return;
    blockUntil=Date.now()+400;
    var id=s0.row.getAttribute('data-v'),row=s0.row;
    if(!cancel&&s0.hit&&s0.dx<0){
      reset(row);askDelete(id);return;
    }
    reset(row);
    if(!cancel&&s0.hit&&s0.dx>0)openEdit(id);
  }
  document.addEventListener('pointerup',function(e){end(e,false)});
  document.addEventListener('pointercancel',function(e){end(e,true)});
  document.addEventListener('click',function(e){if(Date.now()<blockUntil){e.stopPropagation();e.preventDefault()}},true);

  /* obnovenie ťahom nadol */
  var y0=null,x0=0,pull=0,busy=false,ptr=null;
  function ptrEl(){if(!ptr){ptr=document.createElement('div');ptr.id='ptr';ptr.innerHTML=ic('refresh');document.body.appendChild(ptr)}return ptr}
  function canPull(t){return S.loaded&&$('#login').hidden&&!$('#layer .ov')&&window.scrollY<=0&&!t.closest('.csel,input,textarea,select,[data-grip]')}
  document.addEventListener('touchstart',function(e){
    if(busy||e.touches.length!==1||!canPull(e.target)){y0=null;return}
    y0=e.touches[0].clientY;x0=e.touches[0].clientX;pull=0;
  },{passive:true});
  document.addEventListener('touchmove',function(e){
    if(y0==null||busy)return;
    var dy=e.touches[0].clientY-y0,dx=e.touches[0].clientX-x0;
    if(dy<=0||Math.abs(dx)>dy||st&&st.on){pull=0;if(ptr)ptr.style.opacity=0;return}
    if(window.scrollY>0){y0=null;return}
    pull=Math.min(dy*.5,88);var p=ptrEl();
    p.style.opacity=Math.min(1,pull/50);p.style.transform='translate(-50%,'+(pull-44)+'px) rotate('+(pull*4)+'deg)';
    p.classList.toggle('rdy',pull>=64);
  },{passive:true});
  document.addEventListener('touchend',function(){
    if(y0==null)return;y0=null;var p=ptr;if(!p)return;
    if(pull>=64&&!busy){
      busy=true;buzz(10);p.classList.add('spin');p.style.opacity=1;p.style.transform='translate(-50%,28px)';
      syncBar(true);
      var done=function(){busy=false;syncBar(false);p.classList.remove('spin','rdy');p.style.opacity=0;p.style.transform='translate(-50%,-44px)'};
      getData().then(function(d){done();boot(d)}).catch(function(er){done();if(!(er&&er.auth))toast('Obnovenie sa nepodarilo. '+errMsg(er),{err:1})});
    }else{p.classList.remove('rdy');p.style.opacity=0;p.style.transform='translate(-50%,-44px)'}
    pull=0;
  },{passive:true});
  document.addEventListener('touchcancel',function(){y0=null;if(ptr&&!busy){ptr.style.opacity=0}},{passive:true});
})();

/* ====================== zámok appky (odtlačok alebo zámka telefónu) ====================== */
var AL={busy:false,at:0};
function alOn(){return !!ls('alcred')}
function alDelay(){var d=ls('aldelay');return d==null||d===''?60:+d}
function alSupported(){return !!(window.PublicKeyCredential&&navigator.credentials&&window.isSecureContext&&window.crypto)}
function alB64(buf){return btoa(String.fromCharCode.apply(null,new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function alUn(s){s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
function alRnd(n){var u=new Uint8Array(n);crypto.getRandomValues(u);return u}
function alWrap(p){AL.busy=true;return p.then(function(x){AL.busy=false;AL.at=0;return x},function(e){AL.busy=false;throw e})}
function alEnroll(){
  return alWrap(navigator.credentials.create({publicKey:{challenge:alRnd(32),rp:{name:'Domáce účtovníctvo'},user:{id:alRnd(16),name:'ucet',displayName:'Účtovníctvo'},
    pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],
    authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'discouraged'},timeout:60000}}).then(function(c){ls('alcred',alB64(c.rawId))}));
}
function alVerify(){
  return alWrap(navigator.credentials.get({publicKey:{challenge:alRnd(32),allowCredentials:[{type:'public-key',id:alUn(ls('alcred')),transports:['internal']}],userVerification:'required',timeout:60000}}));
}
function alHide(){var e=document.getElementById('alscr');if(e)e.remove()}
function alShow(){
  if(!alOn()||document.getElementById('alscr'))return;
  var el=document.createElement('div');el.id='alscr';el.className='alscr';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Appka je zamknutá');
  el.innerHTML='<div class="alin"><div class="alic">'+ic('lock')+'</div><h2>Appka je zamknutá</h2><p>Odomkni ju odtlačkom prsta alebo zámkou telefónu.</p><div class="err" id="alerr" role="alert"></div><button type="button" class="btn primary lg" id="algo">Odomknúť</button><button type="button" class="lnk act" id="alout">Odhlásiť sa</button></div>';
  document.body.appendChild(el);
  function go(){
    if(AL.busy)return;
    alVerify().then(function(){alHide()}).catch(function(er){var m=$('#alerr');if(m)m.textContent=er&&er.name==='NotAllowedError'?'Overenie sa nepodarilo alebo bolo zrušené.':'Odomknutie sa nepodarilo. Skús znova.'});
  }
  $('#algo').onclick=go;$('#alout').onclick=function(){lock('')};
  setTimeout(go,150);
}
document.addEventListener('visibilitychange',function(){
  if(document.hidden){if(!AL.busy)AL.at=Date.now();return}
  if(AL.busy||!AL.at||!alOn()||!getSess())return;
  if((Date.now()-AL.at)/1000>=alDelay())alShow();
});

if(alOn()&&getSess())alShow();
if(getSess())load();else showLogin();
