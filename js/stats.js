import { groups } from './calc.js';
import { emptyState, txRow } from './components.js';
import { $, $$, MONTHS, MS, S, base, esc, eur, r2, sortRecs } from './core.js';
import { catMeta, topOf } from './data.js';
import { ic, tileH } from './icons.js';
import { render } from './nav.js';
import { cu } from './overview.js';
import { inPeriod, pnav, visible } from './period.js';

export function renderStats(){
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
export function breakdown(){
  var type=S.bd.type,by='cat',g=groups(type,by),exp=type==='Výdavok';
  var head='<div class="sec-h"><h2>'+(exp?'Výdavky':'Príjmy')+' podľa kategórií</h2><div class="seg sm" role="group" aria-label="Typ">'+[['Výdavok','Výdavky'],['Príjem','Príjmy']].map(function(x){return '<button data-a="bd" data-k="type" data-v="'+x[0]+'" class="'+(type===x[0]?'on':'')+'">'+x[1]+'</button>'}).join('')+'</div></div>';
  if(!g.arr.length)return head+emptyState({sm:1,title:'Bez záznamov',text:'V tomto období nie sú žiadne '+(exp?'výdavky':'príjmy')+'.'});
  var all=!!S.bdAll,arr=all?g.arr:g.arr.slice(0,6),max=arr[0].v,col=exp?'var(--exp)':'var(--inc)';
  return head+'<div class="btot"><b class="n"'+cu('bt'+type,g.tot)+'>'+eur(g.tot)+'</b><span>spolu v období</span></div>'+arr.map(function(o,ix){
    var m=catMeta(type,o.name),key=type+'|cat|'+o.name.toLowerCase(),open=S.bdOpen===key;
    return '<div class="bwrap'+(open?' open':'')+'"><button class="brow" style="--i:'+ix+'" data-a="bopen" data-v="'+esc(o.name)+'" data-k="'+esc(key)+'" aria-expanded="'+(open?'true':'false')+'">'+tileH(m.icon,m.hue)+'<span class="bm"><span class="bt"><span class="nm">'+esc(o.name)+'</span><span class="n">'+eur(o.v)+'</span></span>'+
     '<span class="track"><i style="width:'+Math.max(1,Math.round(o.v/max*100))+'%;background:'+col+'"></i></span></span><span class="bpct n">'+Math.round(o.v/g.tot*100)+' %</span><span class="bchev" aria-hidden="true">'+ic('chev')+'</span></button>'+(open?bpanel(type,by,o):'')+'</div>';
  }).join('')+(g.arr.length>6?'<button class="btn ghost more" data-a="ball"><span>'+(all?'Zobraziť menej':'Zobraziť všetky ('+g.arr.length+')')+'</span>'+ic(all?'up':'down')+'</button>':'');
}
/* rozbalené záznamy pod riadkom rozpisu (zostane sa v Grafoch) */
export function bpanel(type,by,o){
  var nm=o.name.toLowerCase();
  var a=sortRecs(S.recs).filter(function(r){
    if(r.type!==type||!inPeriod(r)||!visible(r))return false;
    return by==='cat'?topOf(r.type,r.cat).toLowerCase()===nm:(base(r.desc)||r.cat).toLowerCase()===nm});
  var sb='';
  if(by==='cat'){
    var sv={},sn=0;a.forEach(function(r){if(r.cat!==o.name){sv[r.cat]=(sv[r.cat]||0)+r.amt;sn++}});
    var own=o.v-Object.keys(sv).reduce(function(t,k){return t+sv[k]},0),ks=Object.keys(sv).sort(function(x,y){return sv[y]-sv[x]});
    if(ks.length)sb='<div class="bsub">'+ks.map(function(k){var m=catMeta(type,k);return '<div class="bs">'+tileH(m.icon,m.hue)+'<span class="bn">'+esc(k)+'</span><span class="n">'+eur(sv[k])+'</span></div>'}).join('')+(own>0.004?'<div class="bs">'+tileH(catMeta(type,o.name).icon,catMeta(type,o.name).hue)+'<span class="bn">Bez podkategórie</span><span class="n">'+eur(own)+'</span></div>':'')+'</div>';
  }
  return '<div class="bpanel">'+sb+'<div class="tbl">'+a.slice(0,5).map(txRow).join('')+'</div><div class="bacts">'+
   (by==='cat'&&type==='Výdavok'?'<button class="btn ghost sm" data-a="bchart" data-v="'+esc(o.name)+'">Zobraziť v grafe po mesiacoch</button>':'')+
   '<button class="btn ghost sm" data-a="'+(by==='cat'?'fcat':'fitem')+'" data-v="'+esc(o.name)+'" data-t="'+type+'" data-b="stats">'+(a.length>5?'Všetky záznamy ('+a.length+')':'Otvoriť v Záznamoch')+ic('chev')+'</button></div></div>';
}
export function yearData(){
  var d=[];for(var i=0;i<12;i++)d.push({inc:0,exp:0});
  S.recs.forEach(function(r){
    if(r.date.slice(0,4)!==String(S.y)||!visible(r))return;
    if(S.chartCat&&(r.type!=='Výdavok'||topOf(r.type,r.cat)!==S.chartCat))return;
    var m=+r.date.slice(5,7)-1;if(r.type==='Príjem')d[m].inc+=r.amt;else d[m].exp+=r.amt});
  return d;
}
export function niceStep(x){var p=Math.pow(10,Math.floor(Math.log10(x||1))),n=x/p;return (n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10)*p}
export function barPath(x,y,w,h,r){if(h<=0)return '';r=Math.min(r,h,w/2);return 'M'+x+','+(y+h)+'V'+(y+r)+'Q'+x+','+y+' '+(x+r)+','+y+'H'+(x+w-r)+'Q'+(x+w)+','+y+' '+(x+w)+','+(y+r)+'V'+(y+h)+'Z'}
export function short(v){return v>=1000?(Math.round(v/100)/10).toString().replace('.',',')+' tis.':String(Math.round(v))}
export function drawMonth(el){
  var y=S.y,mi=S.m-1,nd=new Date(y,mi+1,0).getDate(),one=!!S.chartCat,pre=y+'-'+(mi<9?'0':'')+(mi+1)+'-';
  var d=[];for(var i=0;i<nd;i++)d.push({inc:0,exp:0});
  S.recs.forEach(function(r){
    if(r.date.slice(0,7)!==pre.slice(0,7)||!visible(r))return;
    if(S.chartCat&&(r.type!=='Výdavok'||topOf(r.type,r.cat)!==S.chartCat))return;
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
    var x0=d[i],b=r2(x0.inc-x0.exp);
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
  var ys=$('#ysum');if(ys)ys.innerHTML=(one?'':'<span>Príjmy <i class="n">'+eur(tot.inc)+'</i></span>')+'<span>Výdavky <i class="n">'+eur(tot.exp)+'</i></span>'+(one?'':'<span>Bilancia <i class="n">'+(r2(tot.inc-tot.exp)<0?'−':'+')+eur(r2(tot.inc-tot.exp))+'</i></span>');
  $('#ytbl').innerHTML=S.tbl?'<table class="t"><tr><th>Deň</th>'+(one?'':'<th>Príjmy</th>')+'<th>Výdavky</th></tr>'+d.map(function(x,i){return x.inc+x.exp>0?'<tr><td>'+(i+1)+'. '+MONTHS[mi]+'</td>'+(one?'':'<td class="n">'+eur(x.inc)+'</td>')+'<td class="n">'+eur(x.exp)+'</td></tr>':''}).join('')+'</table>':'';
}
export function drawYear(){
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
    var d=data[i],b=r2(d.inc-d.exp);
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
  var ys=$('#ysum');if(ys){var d0=S.mode==='month'?data[S.m-1]:null;ys.innerHTML=d0?'<b>'+MONTHS[S.m-1]+'</b>'+(one?'':'<span>Príjmy <i class="n">'+eur(d0.inc)+'</i></span>')+'<span>Výdavky <i class="n">'+eur(d0.exp)+'</i></span>'+(one?'':'<span>Bilancia <i class="n">'+(r2(d0.inc-d0.exp)<0?'−':'+')+eur(r2(d0.inc-d0.exp))+'</i></span>'):''}
  $('#ytbl').innerHTML=S.tbl?'<table class="t"><tr><th>Mesiac</th>'+(one?'':'<th>Príjmy</th>')+'<th>Výdavky</th>'+(one?'':'<th>Bilancia</th>')+'</tr>'+data.slice(first,last+1).map(function(d,k){var i=first+k;return '<tr><td>'+MONTHS[i]+'</td>'+(one?'':'<td class="n">'+eur(d.inc)+'</td>')+'<td class="n">'+eur(d.exp)+'</td>'+(one?'':'<td class="n">'+(r2(d.inc-d.exp)<0?'−':'')+eur(r2(d.inc-d.exp))+'</td>')+'</tr>'}).join('')+'</table>':'';
}
export var rt;

export function initStats() {
  window.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){if(S.loaded&&S.tab==='stats')drawYear()},120)});
}
