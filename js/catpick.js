import { $, $$, S, esc } from './core.js';
import { catTree } from './data.js';
import { openModal } from './dialogs.js';
import { catIc, ic, tileH } from './icons.js';
import { drawList } from './list.js';

export function cselHtml(attrs,type,value,all){
  return '<div class="csel" data-ctype="'+esc(type||'')+'" data-call="'+esc(all||'')+'"><input type="hidden" '+attrs+' value="'+esc(value||'')+'"><button type="button" class="inp selbtn" data-cs="1" aria-haspopup="dialog">'+cselLabel(type,value,all)+ic('down')+'</button></div>';
}
export function cselCats(type){return type?catTree(type):catTree('Výdavok').concat(catTree('Príjem'))}
export function cselLabel(type,value,all){
  var c=cselCats(type).filter(function(x){return x.name===value})[0];
  return '<span class="csl">'+(c?catIc(c.icon)+'<span>'+esc(c.name)+'</span>':'<span>'+esc(all||'Vyber kategóriu')+'</span>')+'</span>';
}
export function cselSet(inp,type,value){var w=inp.closest('.csel');w.setAttribute('data-ctype',type||'');inp.value=value||'';w.querySelector('.selbtn').innerHTML=cselLabel(type,value,w.getAttribute('data-call'))+ic('down')}
export function cselOpen(btn){
  var w=btn.closest('.csel'),inp=w.querySelector('input'),type=w.getAttribute('data-ctype'),all=w.getAttribute('data-call'),list=cselCats(type);
  openModal('Kategória',function(root,close){
    var rows=(all?[{name:'',all:true}]:[]).concat(list);
    root.innerHTML='<div class="cs-list">'+rows.map(function(c){var on=c.name===inp.value;
      return '<button type="button" class="cs-row'+(on?' on':'')+(c.depth?' sub':'')+'" data-n="'+esc(c.name)+'">'+(c.all?'<span class="tile hue-other">'+ic('list')+'</span>':tileH(c.icon,c.hue))+'<span class="cs-n">'+esc(c.all?all:c.name)+'</span>'+(on?ic('check'):'')+'</button>'}).join('')+'</div>';
    root.addEventListener('click',function(e){
      var r=e.target.closest('.cs-row');if(!r)return;
      inp.value=r.getAttribute('data-n');btn.innerHTML=cselLabel(type,inp.value,all)+ic('down');
      close();inp.dispatchEvent(new Event('change',{bubbles:true}));
    });
  });
}
export function cmsLabel(type,sel){
  var l=cselCats(type).filter(function(c){return sel.indexOf(c.name)>=0});
  if(!l.length)return '<span class="csl"><span>Všetky kategórie</span></span>';
  return '<span class="csl">'+(l.length===1?catIc(l[0].icon)+'<span>'+esc(l[0].name)+'</span>':'<span>'+esc(l[0].name)+'</span><b class="cms-n">+'+(l.length-1)+'</b>')+'</span>';
}
export function cmsHtml(type,sel){return '<div class="csel" data-multi="1"><button type="button" class="inp selbtn" data-cm="1" aria-haspopup="dialog">'+cmsLabel(type,sel)+ic('down')+'</button></div>'}
export function cmsOpen(btn){
  var type=S.flt.type,list=cselCats(type);
  openModal('Kategórie',function(root,close){
    function cnt(){return S.flt.cats.length}
    root.innerHTML='<div class="cs-list">'+list.map(function(c){var on=S.flt.cats.indexOf(c.name)>=0;
      return '<button type="button" class="cs-row'+(on?' on':'')+(c.depth?' sub':'')+'" role="checkbox" aria-checked="'+on+'" data-n="'+esc(c.name)+'">'+tileH(c.icon,c.hue)+'<span class="cs-n">'+esc(c.name)+'</span><span class="cm-box">'+ic('check')+'</span></button>'}).join('')+'</div>'+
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

export function initCatpick() {
  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.selbtn[data-cs]');if(b){e.preventDefault();cselOpen(b)}});
  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.selbtn[data-cm]');if(b){e.preventDefault();cmsOpen(b)}});
}
