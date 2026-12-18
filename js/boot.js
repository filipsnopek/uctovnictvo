import { run } from './api.js';
import { emptyState } from './components.js';
import { $, S, errMsg, isDesk, ls } from './core.js';
import { buildIdx, mapItemIcons } from './data.js';
import { toast } from './dialogs.js';
import { mountPanel, openAdd } from './form.js';
import { ic } from './icons.js';
import { render, renderAcct, renderNav } from './nav.js';

export function skeleton(){
  renderNav();
  function r(h,w,m){return '<div class="sk" style="height:'+h+'px;'+(w?'width:'+w+';':'')+'margin-bottom:'+(m||0)+'px"></div>'}
  var row='<div class="skrow"><div class="sk" style="width:38px;height:38px;border-radius:10px"></div><div style="flex:1">'+r(14,'45%',8)+r(8,'',0)+'</div><div class="sk" style="width:60px;height:14px"></div></div>';
  $('#app').innerHTML='<div class="head" style="margin-bottom:18px">'+r(32,'150px')+r(40,'170px')+'</div>'+
   '<div style="display:flex;gap:10px;margin-bottom:12px">'+r(22,'86px')+'</div>'+r(48,'62%',20)+
   '<div class="skrow3"><div>'+r(12,'60%',8)+r(22,'80%')+'</div><div>'+r(12,'60%',8)+r(22,'80%')+'</div><div>'+r(12,'60%',8)+r(22,'80%')+'</div></div>'+
   '<div style="margin:30px 0 14px">'+r(22,'190px')+'</div>'+row+row+row+row;
}
export function cacheOn(){return ls('quickstart')!=='0'}
export function saveCache(d){if(!cacheOn())return;try{localStorage.setItem('uc_cache',JSON.stringify({records:d.records,categories:d.categories,quick:d.quick||{},itemIcons:d.itemIcons||[],rules:d.rules||[],settings:d.settings||{},caps:d.caps||[],today:d.today,title:d.title}))}catch(e){}}
export function dropCache(){try{localStorage.removeItem('uc_cache')}catch(e){}}
export function syncBar(on){var tg=$('#synctag');if(!tg){tg=document.createElement('div');tg.id='synctag';tg.className='synctag';tg.setAttribute('role','status');tg.innerHTML=ic('refresh')+'<span>Synchronizujem…</span>';document.body.appendChild(tg)}tg.hidden=!on;var b=$('#syncbar');if(!b){b=document.createElement('div');b.id='syncbar';b.className='syncbar';b.setAttribute('role','status');b.setAttribute('aria-label','Aktualizujem údaje');document.body.appendChild(b)}b.hidden=!on}
export function handleLaunch(){
  try{
    var u=new URL(location.href),n=u.searchParams.get('new');if(!n)return;
    u.searchParams.delete('new');history.replaceState(null,'',u.pathname+(u.search||'')+u.hash);
    S.addType=n==='income'?'Príjem':'Výdavok';
    if(isDesk())mountPanel();
    openAdd();
  }catch(e){}
}
/** Dnešný dátum podľa hodín zariadenia (yyyy-mm-dd). */
export function localToday(){
  var n=new Date(),p=function(x){return (x<10?'0':'')+x};
  return n.getFullYear()+'-'+p(n.getMonth()+1)+'-'+p(n.getDate());
}
/** Ak sa od načítania zmenil deň (appka ostala otvorená cez polnoc), obnoví dátum a dotiahne nové údaje. */
export function newDayCheck(){
  if(!S.loaded||S.pend>0)return;
  var t=localToday();
  if(t===S.dayChk)return;
  S.dayChk=t;S.today=t;render();
  getData().then(function(d){boot(d)}).catch(function(){});
}
var dayWatch=false;
export function boot(d,stale){
  var first=!S.loaded;
  if(first&&!stale)S.anim=true;
  S.recs=d.records;S.cats=d.categories;S.quick=d.quick||{};S.itemIcons=mapItemIcons(d.itemIcons);S.rules=d.rules||[];S.caps=d.caps||[];S.today=stale?localToday():d.today;S.dayChk=localToday();S.loaded=true;S.stale=!!stale;
  S.hideBig=(d.settings&&d.settings.hideBig!=null)?d.settings.hideBig==='1':ls('hideBig')==='1';
  if(d.settings&&d.settings.hideBig!=null)ls('hideBig',d.settings.hideBig);
  if(first){var t=S.today.split('-');S.y=+t[0];S.m=+t[1]}
  if(d.title)document.title=d.title;
  if(!stale)saveCache(d);
  buildIdx();renderAcct();render();
  if(first)handleLaunch();
  if(!stale&&d.createdCount)toast('Pridané pravidelné záznamy: '+d.createdCount);
}
/** Načíta údaje; ak sa počas načítavania niečo zapísalo, odpoveď môže byť staršia než zápis, preto sa načíta znova. */
export function getData(n){
  var t0=Date.now();n=n||0;
  return run('getInitialData').then(function(d){
    if((S.pend>0||(S.mutAt||0)>=t0)&&n<5)return new Promise(function(res){setTimeout(function(){res(getData(n+1))},600)});
    return d;
  });
}
export function load(){
  if(!dayWatch){dayWatch=true;document.addEventListener('visibilitychange',function(){if(!document.hidden)newDayCheck()});setInterval(newDayCheck,60000)}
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
