import { getSess } from './api.js';
import { selUpdate } from './bulk.js';
import { renderCats } from './cats.js';
import { $, S, esc, isDesk, mql } from './core.js';
import { normCats } from './data.js';
import { mountPanel } from './form.js';
import { h, raw } from './html.js';
import { ic } from './icons.js';
import { renderList } from './list.js';
import { renderDash, runCu } from './overview.js';
import { renderQuick } from './quick.js';
import { renderRec } from './recurring.js';
import { renderSettings } from './settings.js';
import { renderStats } from './stats.js';

export function avatar(s){
  var ini=(s.name||s.email||'?').trim().charAt(0).toLocaleUpperCase('sk');
  return h`<i class="av" aria-hidden="true">${ini}${s.pic?h`<img src="${s.pic}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">`:''}</i>`.toString();
}
export function renderAcct(){
  var s=getSess();if(!s){$('#acct').innerHTML='';return}
  $('#acct').innerHTML=h`<div class="acct-r">${raw(avatar(s))}<div class="acct-t"><b title="${s.email}">${s.name||s.email}</b><span>${s.email}</span></div></div><button type="button" class="lnk act" data-a="logout">${raw(ic('logout'))}Odhlásiť sa</button>`.toString();
}
export var NAV=[['dash','home','Prehľad'],['list','list','Záznamy'],['stats','chart','Grafy'],['set','gear','Nastavenia']];
export function renderNav(){
  $('#snav').innerHTML=NAV.map(function(n){return '<button class="'+(S.tab===n[0]||(n[0]==='set'&&(S.tab==='rec'||S.tab==='cat'||S.tab==='quick'))?'on':'')+'" data-a="tab" data-v="'+n[0]+'">'+ic(n[1])+n[2]+'</button>'}).join('');
  $('#tnav').innerHTML=NAV.map(function(n){return '<button class="'+(S.tab===n[0]||(n[0]==='set'&&(S.tab==='rec'||S.tab==='cat'||S.tab==='quick'))?'on':'')+'" data-a="tab" data-v="'+n[0]+'">'+ic(n[1])+n[2]+'</button>'}).join('');
  var fab=$('#fab');fab.hidden=!S.loaded;fab.innerHTML=ic('plus')+'<span class="fl">Pridať záznam</span>';fab.setAttribute('aria-label','Pridať záznam');
}
export function render(){
  if(!S.loaded)return;
  var ap=$('#app');if(S.anim){ap.classList.remove('slidel','slider','tabin');void ap.offsetWidth;ap.classList.add('fresh',S.slide>0?'slidel':S.slide<0?'slider':'tabin');S.cuGo=true;clearTimeout(S.animT);S.animT=setTimeout(function(){ap.classList.remove('fresh','slidel','slider','tabin')},1500)}
  S.slide=0;normCats();
  renderNav();
  (S.tab==='list'?renderList:S.tab==='rec'?renderRec:S.tab==='cat'?renderCats:S.tab==='quick'?renderQuick:S.tab==='set'?renderSettings:S.tab==='stats'?renderStats:renderDash)();
  if(S.tab==='rec'||S.tab==='cat'||S.tab==='quick')$('#app').insertAdjacentHTML('afterbegin','<button class="btn ghost sm back" data-a="tab" data-v="set">'+ic('left')+'Nastavenia</button>');
  if(S.tab!=='list'&&S.selOn){S.selOn=false;S.sel={}}
  selUpdate();
  S.anim=false;runCu();
  if(isDesk()&&!$('#qaf .qf'))mountPanel();
}

export function initNav() {
  mql.addEventListener&&mql.addEventListener('change',function(){if(S.loaded){mountPanel();render()}});
}
