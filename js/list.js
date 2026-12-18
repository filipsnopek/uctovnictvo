import { selUpdate } from './bulk.js';
import { cmsHtml } from './catpick.js';
import { dayLabel, emptyState, txRow } from './components.js';
import { catLabel, topOf } from './data.js';
import { $, S, esc, eur, r2, sortRecs } from './core.js';
import { ic } from './icons.js';
import { inPeriod, periodZa, pnav } from './period.js';

export function renderList(){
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
export function drawList(){
  var f=S.flt,q=f.q.trim().toLowerCase(),filtered=!!(f.q.trim()||f.type||f.cats.length);
  var inP=S.recs.filter(inPeriod);
  var a=sortRecs(inP).filter(function(r){return (!f.type||r.type===f.type)&&(!f.cats.length||f.cats.indexOf(r.cat)>=0||f.cats.indexOf(topOf(r.type,r.cat))>=0)&&(!q||(r.desc+' '+catLabel(r.type,r.cat)+' '+(r.note||'')).toLowerCase().indexOf(q)>=0)});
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
    Object.keys(dayTot).forEach(function(k){dayTot[k]=r2(dayTot[k])});
    shown.forEach(function(r){
      if(r.date!==last){last=r.date;out+='<div class="dh'+(r.date===S.today?' today':'')+'"><span>'+dayLabel(r.date)+'</span><span class="n">'+(dayTot[r.date]<0?'−':'+')+eur(dayTot[r.date])+'</span></div>'}
      out+=txRow(r);
    });
    out+='</div>';
    if(a.length>shown.length)out+='<div style="text-align:center;margin-top:14px"><button class="btn ghost" data-a="more">Zobraziť ďalšie ('+(a.length-shown.length)+')</button></div>';
  }
  $('#lst').innerHTML=out;selUpdate();
}
