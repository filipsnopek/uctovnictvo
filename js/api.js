import { alHide } from './applock.js';
import { dropCache, load, syncBar } from './boot.js';
import { $, S, errMsg, ls } from './core.js';

export var CFG=window.APP_CONFIG||{};
export var SESS_KEY='uc_sess',memSess=null;
export function getSess(){
  var s=memSess;
  try{s=JSON.parse(localStorage.getItem(SESS_KEY)||'null')||s}catch(e){}
  return s&&s.token&&s.exp>Date.now()?s:null;
}
export function setSess(s){memSess=s;try{localStorage.setItem(SESS_KEY,JSON.stringify(s))}catch(e){}}
export function clearSess(){memSess=null;try{localStorage.removeItem(SESS_KEY)}catch(e){}}
export function netErr(){return new Error('Nepodarilo sa spojiť s API. Skontroluj pripojenie, adresu apiUrl v config.js a či má nasadenie v Apps Scripte prístup „Anyone“.')}
export function authErr(m){var e=new Error(m);e.auth=true;return e}
/** Zavolá funkciu na serveri s prihlasovacím kľúčom. */
export function run(fn,arg){
  var s=getSess();
  if(!s){showLogin();return Promise.reject(authErr('Najprv sa prihlás.'))}
  if(fn==='getInitialData')return runRaw(fn,arg,s);
  /* zápis: pamätáme si, že prebieha, aby sa neprepísal staršími údajmi zo servera */
  S.pend=(S.pend||0)+1;S.mutAt=Date.now();
  function done(){S.pend=Math.max(0,(S.pend||1)-1);S.mutAt=Date.now()}
  return runRaw(fn,arg,s).then(function(r){done();return r},function(e){done();throw e});
}
export function runRaw(fn,arg,s){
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
export function lock(msg){
  ls('alcred','');alHide();clearSess();dropCache();syncBar(false);S.loaded=false;S.recs=[];S.rules=[];S.cats=[];S.quick={};S.itemIcons={};S.idx=null;
  $('#app').innerHTML='';$('#qa').innerHTML='';$('#acct').innerHTML='';$('#snav').innerHTML='';$('#tnav').innerHTML='';$('#fab').hidden=true;
  $('#layer').innerHTML='';document.body.style.overflow='';
  showLogin(msg);
}
export var gisP=null;
export function loadGis(){
  return gisP||(gisP=new Promise(function(ok,fail){
    var el=document.createElement('script');el.src='https://accounts.google.com/gsi/client';el.async=true;
    el.onload=function(){ok()};el.onerror=function(){gisP=null;fail(new Error('Nepodarilo sa načítať prihlásenie Google. Skontroluj pripojenie.'))};
    document.head.appendChild(el);
  }));
}
export function showLogin(msg){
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
export function onCred(resp){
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
