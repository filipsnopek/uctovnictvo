import { getSess, runRaw } from './api.js';
import { $, S } from './core.js';
import { h } from './html.js';

/* Zálohy tabuľky (Nastavenia > Zálohy): len prehľad automatických záloh. Potrebuje funkciu backupInfo
   v Apps Scripte; ak ju server nepozná (starší Code.gs/Api.gs), sekcia sa nezobrazí. */

var DAY=86400000;
function when(ts){
  try{var d=new Date(ts),z=function(n){return (n<10?'0':'')+n};return z(d.getDate())+'.'+z(d.getMonth()+1)+'.'+d.getFullYear()+' '+z(d.getHours())+':'+z(d.getMinutes())}catch(e){return ''}
}
function bk(){return S.bk||(S.bk={st:'idle',at:0})}

/** HTML sekcie Zálohy ('' keď ju server nepodporuje). */
export function backupHtml(){
  var b=bk();
  if(b.st==='noapi')return '';
  var body;
  if(b.st==='idle'||(b.st==='loading'&&!b.data))body='<div class="acc"><div><span>Načítavam zálohy…</span></div></div>';
  else if(b.st==='err'&&!b.data)body=h`<div class="acc"><div><span>Zálohy sa nepodarilo načítať. ${b.msg||''}</span></div><button class="btn ghost" data-a="bkreload">Skúsiť znova</button></div>`.toString();
  else{
    var d=b.data,items=(d.items||[]).filter(function(it){return it.type==='daily'||!it.type}),last=items[0],stale=!d.daily||!last||Date.now()-last.ts>2*DAY;
    body=h`<div class="acc qs"><div class="qst"><b>${stale?'Automatická záloha nebeží':'Automatická záloha beží'}</b><span>${stale
        ?(last?'Posledná záloha je z '+when(last.ts)+'. ':'Zatiaľ žiadna záloha. ')+'V Apps Scripte spusti funkciu setupBackup, ktorá zálohy znova zapne.'
        :'Tabuľka sa kopíruje na tvoj Google Disk každú noc (ponechá sa '+d.keepDaily+' dní). Posledná záloha: '+when(last.ts)+'.'}</span></div></div>`.toString()
      +items.slice(0,b.all?10:3).map(function(it){return h`<div class="acc"><div><b>Denná záloha</b><span>${when(it.ts)}</span></div><a class="btn ghost" href="${it.url}" target="_blank" rel="noopener">Otvoriť</a></div>`.toString()}).join('')
      +(items.length>3?'<div class="acc"><button class="btn ghost" data-a="bkall">'+(b.all?'Zobraziť menej':'Zobraziť všetky ('+Math.min(items.length,10)+')')+'</button></div>':'')
      +'<div class="acc"><div><b>Obnova zo zálohy</b><span>Hlavná tabuľka sa volá „Domáce účtovníctvo – appka“ (záloha je jej kópia a v názve má „Denná záloha“). 1) Otvor hlavnú tabuľku a jej hárok „Záznamy“ premenuj, napr. na „Záznamy stará“. 2) Otvor zálohu, v spodnej lište pravým klikom na hárok „Záznamy“ (prípadne aj ostatné) vyber Kopírovať do &gt; Existujúca tabuľka a zvoľ hlavnú tabuľku. 3) V hlavnej tabuľke premenuj nový hárok „Kópia Záznamy“ späť presne na „Záznamy“, inak ho appka nenájde.</span></div></div>'
      +h`<div class="acc"><div><span>Staršie zálohy nájdeš na Disku v priečinku.</span></div><a class="btn ghost" href="${d.folderUrl}" target="_blank" rel="noopener">Otvoriť priečinok</a></div>`.toString();
  }
  return '<h2 class="sech">Zálohy</h2><div class="tbl" id="bk">'+body+'</div>';
}

function redraw(){
  var el=$('#bk');if(!el||!el.parentNode)return;
  var t=document.createElement('div');t.innerHTML=backupHtml();var n=t.querySelector('#bk');
  if(n)el.innerHTML=n.innerHTML;
  else{var hd=el.previousElementSibling;if(hd&&hd.className==='sech')hd.remove();el.remove()}
}

/** Načíta zoznam záloh (najviac raz za minútu), potom prekreslí sekciu. */
export function loadBackups(force){
  var b=bk(),s=getSess();
  if(!s||b.st==='noapi'||b.st==='loading')return;
  if(!force&&b.data&&Date.now()-b.at<60000)return;
  b.st='loading';
  runRaw('backupInfo',undefined,s).then(function(d){b.st='ok';b.data=d;b.at=Date.now()},function(e){
    if(/Neznáma funkcia/.test(e&&e.message||''))b.st='noapi';else{b.st='err';b.msg=e&&e.message||''}
  }).then(redraw);
}
export function toggleBackups(){var b=bk();b.all=!b.all;redraw()}
export function reloadBackups(){loadBackups(true)}
