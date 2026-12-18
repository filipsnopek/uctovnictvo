import { run } from './api.js';
import { cselHtml } from './catpick.js';
import { emptyState } from './components.js';
import { $, $$, S, cap, errMsg, esc, eur, isDesk, parseAmt } from './core.js';
import { fallbackCat, hasMyQuick, recIcon, topQuick } from './data.js';
import { openModal, toast } from './dialogs.js';
import { mountPanel } from './form.js';
import { ic, tileH } from './icons.js';
import { render } from './nav.js';

export function qList(t){var d=S.qd&&S.qd[t];return d||topQuick(t).map(function(x){return {name:x.name,cat:x.cat||'',amt:x.amt}})}
export function qSave(t,list){
  S.qd=S.qd||{};S.qd[t]=list;
  var items=[];
  ['Výdavok','Príjem'].forEach(function(k){
    var src=S.qd[k]||(hasMyQuick(k)?qList(k):[]);
    src.forEach(function(x){var nm=cap(x.name);if(nm)items.push({type:k,name:nm,cat:x.cat||'',amt:x.amt})})});
  render();
  return run('saveQuick',{items:items}).then(function(res){S.quick=res||{};S.qd={};render();mountPanel()}).catch(function(er){S.qd={};render();toast('Uloženie sa nepodarilo. '+errMsg(er),{err:1})});
}
export function gotoCats(type){
  var x=$('#layer .ov [data-x]');if(x)x.click();
  S.from='';S.tab='cat';S.catTab=type==='Príjem'?'Príjem':'Výdavok';render();window.scrollTo(0,0);
}
export function gotoQuick(type){
  var x=$('#layer .ov [data-x]');if(x)x.click();
  S.from='';S.tab='quick';S.qt=type==='Príjem'?'Príjem':'Výdavok';render();window.scrollTo(0,0);
}
export function renderQuick(){
  var t=S.qt==='Príjem'?'Príjem':'Výdavok',custom=!!(S.qd&&S.qd[t])||hasMyQuick(t),list=qList(t);
  var seg='<div class="seg catseg" role="group" aria-label="Typ">'+[['Výdavok','Výdavky'],['Príjem','Príjmy']].map(function(x){return '<button data-a="qtab" data-v="'+x[0]+'" class="'+(t===x[0]?'on':'')+'">'+x[1]+' <span class="cn">'+qList(x[0]).length+'</span></button>'}).join('')+'</div>';
  var rows=list.map(function(x,i){
    var cat=x.cat||fallbackCat(t),m=recIcon(t,cat,x.name);
    return '<div class="rl qr" role="button" tabindex="0" data-a="qedit" data-i="'+i+'" aria-label="Upraviť: '+esc(x.name)+'">'+tileH(m.icon,m.hue)+'<span class="rm">'+esc(x.name)+'</span>'+
      '<span class="rs">'+esc(cat)+(x.amt!=null?' · '+eur(x.amt):'')+'</span>'+
      '<span class="ra go"><button type="button" class="qgrip" data-grip="1" aria-label="Presunúť: ťahaním alebo šípkami hore a dole">'+ic('grip')+'</button></span></div>'}).join('');
  $('#app').innerHTML='<div class="head"><div><h1>Rýchly výber</h1><div class="sub">'+(custom?'Tvoj vlastný výber. Poradie zmeníš ťahaním za ikonu vpravo.':'Zatiaľ sa skladá sám z najčastejších položiek. Keď niečo zmeníš, uloží sa ako tvoj vlastný.')+'</div></div><button class="btn primary" data-a="qnew">'+ic('plus')+'Pridať položku</button></div>'+seg+
   (list.length?'<div class="tbl qtbl">'+rows+'</div>':emptyState({sm:1,icon:'bolt',title:'Zoznam je prázdny',text:'Po prvých záznamoch sa výber zloží sám alebo si pridaj vlastnú položku.',btns:'<button class="btn primary" data-a="qnew">'+ic('plus')+'Pridať položku</button>'}))+
   (custom?'<button class="lnk act qauto" data-a="qauto">Obnoviť automatický výber</button>':'');
}
export function openQuickItem(t,i){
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

export function initQuick() {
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
}
