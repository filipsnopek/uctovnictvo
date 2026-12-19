import { baseline, forecast, prevSums, sums, topCats } from './calc.js';
import { dayLabel, txRow } from './components.js';
import { $, $$, S, eur, r2, reduced, sortRecs } from './core.js';
import { ic } from './icons.js';
import { inPeriod, pnav, visible } from './period.js';

/* ---- Hero karta ---- */
export function heroTop(c){
  return '<div class="hero-top">'+(c.any?'<span class="badge '+(c.bal>=0?'pos':'neg')+'">'+(c.bal>=0?'Prebytok':'Schodok')+'</span>':'')+
   (S.hideBig?'<button class="lnk act hero-sw" data-a="tab" data-v="set" title="Zmeniť v Nastaveniach">'+ic('eyeoff')+'Bez investícií a veľkých nákupov</button>':'')+'</div>';
}
export function heroSec(c){
  var cur=c.cur,bal=c.bal,any=c.any,rate=c.rate,dEx=c.dEx;
  var bls=(any?(bal<0?'−':'+'):'')+eur(bal),num='<div class="hero-num n'+(bls.length>=13?' xl':bls.length>=12?' lg':'')+'" id="hnum"'+cu('hb',Math.abs(bal),any?(bal<0?'−':'+'):'')+'>'+(any?(bal<0?'−':'+'):'')+eur(bal)+'</div>';
  var empty=any?'':'<div class="flow-leg"><span>Zatiaľ bez záznamov v tomto období</span></div>';
  /* prstenec: koľko z príjmov je odložené (zelená) a minuté (oranžová) */
  var R=46,C=2*Math.PI*R,sp=cur.inc>0?Math.min(1,cur.exp/cur.inc):(cur.exp>0?1:0),dash=(C*sp).toFixed(1);
  return '<section class="hero hv1"><div class="hz-t">'+heroTop(c)+'<div class="h1row"><div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="rt" cx="60" cy="60" r="'+R+'" transform="rotate(-90 60 60)" style="--c:'+C.toFixed(1)+(cur.inc>0?'':';stroke:var(--paper-2)')+'"/><circle class="rx" cx="60" cy="60" r="'+R+'" stroke-dasharray="'+dash+' '+C.toFixed(1)+'" style="--dash:'+dash+';--c:'+C.toFixed(1)+'" transform="rotate(-90 60 60)"/></svg><div class="rc"><b class="n">'+(rate==null?'–':Math.max(0,rate)+' %')+'</b><span>odložené</span></div></div>'+
   '<div class="h1side"><div class="h1l">Bilancia</div>'+num+'</div></div></div>'+
   '<div class="hz-b"><div class="h1rows"><div><i class="sw inc"></i><span>Príjmy</span><b class="n"'+cu('hi',cur.inc)+'>'+eur(cur.inc)+'</b></div><div><i class="sw exp"></i><span>Výdavky</span><b class="n"'+cu('he',cur.exp)+'>'+eur(cur.exp)+'</b></div></div>'+(dEx?'<div class="h1d">Výdavky: '+dEx+'</div>':'')+(c.fc?'<div class="h1d fcl">'+c.fc+'</div>':'')+empty+'</div></section>';
}
export function renderDash(){
  var bl=S.mode==='month'?baseline(S.y,S.m):null;
  var cur=sums(inPeriod),bal=r2(cur.inc-cur.exp),any=S.recs.some(inPeriod);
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

   '<section class="sec topc">'+topCats(bl)+'</section>'+
   recentSec();
}
export function animNum(el,fmt,val,from){
  if(!el||!window.requestAnimationFrame||reduced())return;
  from=from||0;var t0=performance.now(),D=650;
  (function f(t){var k=Math.min(1,(t-t0)/D),e=1-Math.pow(1-k,3);el.textContent=fmt(from+(val-from)*e);if(k<1)requestAnimationFrame(f)})(t0);
}
/* čísla s data-cu sa pri zmene obdobia plynulo prepočítajú z predošlej hodnoty */
export function cu(key,val,sg){return ' data-cu="'+key+'" data-cv="'+val+'" data-cs="'+(sg||'')+'"'}
export function runCu(){
  S.cu=S.cu||{};
  $$('[data-cu]').forEach(function(el){
    var k=el.getAttribute('data-cu'),v=+el.getAttribute('data-cv'),sg=el.getAttribute('data-cs'),p=S.cu[k];
    S.cu[k]=v;
    if(!S.cuGo||p===v)return;
    animNum(el,function(x){return sg+eur(Math.abs(x))},v,p==null?0:p);
  });
  S.cuGo=false;
}
export function recentSec(){
  var a=sortRecs(S.recs).filter(function(r){return inPeriod(r)&&visible(r)}).slice(0,5);
  if(!a.length)return '';
  var out='',last='',tot={};
  a.forEach(function(r){tot[r.date]=(tot[r.date]||0)+(r.type==='Príjem'?r.amt:-r.amt)});
  Object.keys(tot).forEach(function(k){tot[k]=r2(tot[k])});
  a.forEach(function(r){
    if(r.date!==last){last=r.date;out+='<div class="dh'+(r.date===S.today?' today':'')+'"><span>'+dayLabel(r.date)+'</span><span class="n'+(tot[r.date]<0?'':' pos')+'">'+(tot[r.date]<0?'−':'+')+eur(tot[r.date])+'</span></div>'}
    out+=txRow(r)});
  return '<section class="sec rec"><div class="sec-h"><h2>Posledné záznamy</h2></div><div class="tbl">'+out+'</div><button class="btn ghost more" data-a="tab" data-v="list"><span>Všetky záznamy</span>'+ic('chev')+'</button></section>';
}
