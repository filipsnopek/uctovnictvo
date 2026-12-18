import { emptyState } from './components.js';
import { MS, S, base, esc, eur, eur0, r2, sortRecs } from './core.js';
import { catMeta, topOf } from './data.js';
import { ic, tileH } from './icons.js';
import { inPeriod, visible } from './period.js';
import { nextDue } from './recurring.js';

export function sums(fn){var i=0,e=0;S.recs.forEach(function(r){if(!visible(r)||!fn(r))return;if(r.type==='Príjem')i+=r.amt;else e+=r.amt});return {inc:r2(i),exp:r2(e)}}
export function prevSums(){
  if(S.mode==='month'){var y=S.y,m=S.m-1;if(m<1){m=12;y--}var p=y+'-'+('0'+m).slice(-2);return {s:sums(function(r){return r.date.indexOf(p)===0}),label:MS[m-1]}}
  if(S.mode==='year'){var q=String(S.y-1);return {s:sums(function(r){return r.date.indexOf(q)===0}),label:q}}
  return null;
}
/* ---- obvyklé výdavky a odhad konca mesiaca ---- */
export function mkey(y,m){return y+'-'+(m<10?'0':'')+m}
/* priemer výdavkov z (najviac) troch mesiacov pred daným mesiacom, mesiace bez záznamov sa preskočia */
export function baseline(y,m){
  var tot={};
  S.recs.forEach(function(r){
    if(r.type!=='Výdavok'||!visible(r))return;
    var k=r.date.slice(0,7),o=tot[k]||(tot[k]={all:0,cats:{}});o.all+=r.amt;var tc=topOf(r.type,r.cat);o.cats[tc]=(o.cats[tc]||0)+r.amt});
  var cur=mkey(y,m),keys=Object.keys(tot).filter(function(k){return k<cur}).sort().slice(-3);
  if(keys.length<2)return null;
  var a={all:0,cats:{},n:keys.length};
  keys.forEach(function(k){a.all+=tot[k].all;for(var c in tot[k].cats)a.cats[c]=(a.cats[c]||0)+tot[k].cats[c]});
  a.all/=keys.length;for(var c in a.cats)a.cats[c]/=keys.length;
  return a;
}
export function rnd5(v){return v>=1000?Math.round(v/50)*50:Math.round(v/10)*10}
/* odhad výdavkov do konca aktuálneho mesiaca: na začiatku mesiaca sa opiera o priemer, ku koncu o skutočné tempo */
export function forecast(bl){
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
export function topCats(bl){
  var g=groups('Výdavok','cat');
  var head='<div class="sec-h"><h2>Kam išli peniaze</h2></div>';
  if(!g.arr.length)return head+emptyState({sm:1,title:'Zatiaľ bez výdavkov',text:'Keď pridáš výdavok, uvidíš tu, na čo sa míňa najviac.'});
  return head+topCatsB(g,bl);
}
/* vodorovne posúvaný rad kariet */
export function usualLine(v,avg,inCur){
  if(!(avg>0))return '<span class="hc-u">nová kategória</span>';
  var over=inCur?v>avg:v>avg*1.1,under=!inCur&&v<avg*.9;
  return '<span class="hc-u'+(over?' over':under?' under':'')+'">'+(over?'↑ ':under?'↓ ':'')+'obvykle '+eur0(rnd5(avg))+'</span>';
}
export function topCatsB(g,bl){
  var max=g.arr[0].v,inCur=S.mode==='month'&&S.today.slice(0,7)===mkey(S.y,S.m);
  var cards=g.arr.slice(0,15).map(function(o){
    var m=catMeta('Výdavok',o.name);
    return '<button class="hcard" data-a="fcat" data-v="'+esc(o.name)+'" data-t="Výdavok">'+tileH(m.icon,m.hue)+'<span class="hc-n">'+esc(o.name)+'</span><span class="hc-v n">'+eur(o.v)+'</span>'+(bl?usualLine(o.v,bl.cats[o.name],inCur):'')+'<span class="track"><i style="width:'+Math.max(4,Math.round(o.v/max*100))+'%;background:var(--exp)"></i></span></button>'}).join('');
  return '<div class="hscroll">'+cards+(g.arr.length>3?'<button class="hcard hmore" data-a="tab" data-v="stats">'+ic('chev')+'<span class="hc-n">Všetky</span></button>':'')+'</div>';
}
export function groups(type,by){
  var g={},tot=0;
  sortRecs(S.recs).forEach(function(r){
    if(r.type!==type||!inPeriod(r)||!visible(r))return;
    var name=by==='cat'?topOf(r.type,r.cat):(base(r.desc)||r.cat),k=name.toLowerCase();
    var o=g[k]||(g[k]={name:name,v:0,n:0,cat:r.cat});o.v+=r.amt;o.n++;tot+=r.amt});
  return {arr:Object.keys(g).map(function(k){return g[k]}).sort(function(a,b){return b.v-a.v}),tot:tot};
}
export function monthsSpan(){var s={};S.recs.forEach(function(r){s[r.date.slice(0,7)]=1});return Math.max(1,Object.keys(s).length)}
