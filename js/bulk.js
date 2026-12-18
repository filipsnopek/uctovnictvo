import { run } from './api.js';
import { $, $$, S, buzz, esc, eur, r2 } from './core.js';
import { buildIdx, catTree } from './data.js';
import { confirmDlg, openModal, toast } from './dialogs.js';
import { ic, tileH } from './icons.js';
import { render } from './nav.js';

/* ---- hromadný výber záznamov ---- */
export function selIds(){return Object.keys(S.sel).filter(function(i){return S.sel[i]})}
export function togSel(id){if(S.sel[id])delete S.sel[id];else S.sel[id]=1;selUpdate()}
export function selPlural(n){return n+' '+(n===1?'vybraný':n<=4?'vybrané':'vybraných')}
export function selUpdate(){
  var on=S.selOn&&S.tab==='list'&&!!$('#lst');
  document.body.classList.toggle('selmode',on);
  var l=$('#lst');if(l)l.classList.toggle('selm',on);
  $$('#lst .tx').forEach(function(r){var s=on&&!!S.sel[r.getAttribute('data-v')];r.classList.toggle('sel',s);if(on)r.setAttribute('aria-pressed',s?'true':'false');else r.removeAttribute('aria-pressed')});
  var b=$('.selbtn2');if(b){b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false')}
  var bar=$('#selbar');
  if(!on){if(bar)bar.remove();return}
  var n=selIds().length,all=(S.lastIds||[]).length&&(S.lastIds||[]).every(function(i){return S.sel[i]});
  if(!bar){bar=document.createElement('div');bar.id='selbar';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Hromadné úpravy');document.body.appendChild(bar)}
  bar.innerHTML='<button type="button" class="ibtn" data-a="selx" aria-label="Zrušiť výber">'+ic('close')+'</button>'+
   '<div class="sb-i"><b class="sb-n" aria-live="polite">'+(n?selPlural(n):'Nič nevybraté')+'</b><button type="button" class="lnk act" data-a="selall">'+(all?'Zrušiť všetky':'Vybrať všetky ('+(S.lastIds||[]).length+')')+'</button></div>'+
   '<button type="button" class="btn ghost sm" data-a="selcat"'+(n?'':' disabled')+'>'+ic('tag')+'Kategória</button>'+
   '<button type="button" class="btn dangerfill sm" data-a="seldel"'+(n?'':' disabled')+' aria-label="Zmazať vybrané">'+ic('trash')+'</button>';
}
export function recPick(r){return {id:r.id,date:r.date,type:r.type,cat:r.cat,desc:r.desc,amt:r.amt,note:r.note||''}}
export function seqRun(items,fn){
  var bad=[];
  return items.reduce(function(p,it){return p.then(function(){return fn(it).catch(function(){bad.push(it)})})},Promise.resolve()).then(function(){return bad});
}
/* hromadná operácia jedným volaním; ak backend ešte nemá bulkRecords, spadne späť na jednotlivé volania. Vráti zoznam položiek, ktoré zlyhali. */
export function bulkRun(op,items,single){
  if(!items.length)return Promise.resolve([]);
  if(S.noBulk)return seqRun(items,single);
  /* server berie najviac 500 záznamov naraz, väčší výber sa pošle po častiach */
  if(items.length>400){
    var bad=[],chunks=[];for(var i=0;i<items.length;i+=400)chunks.push(items.slice(i,i+400));
    return chunks.reduce(function(p,c){return p.then(function(){return bulkRun(op,c,single).then(function(b){bad=bad.concat(b)})})},Promise.resolve()).then(function(){return bad});
  }
  return run('bulkRecords',{op:op,items:items}).then(function(r){
    var f={};((r&&r.failed)||[]).forEach(function(i){f[i]=1});
    return items.filter(function(d){return f[d.id]});
  },function(e){
    if(/Neznáma funkcia/.test(e&&e.message||'')){S.noBulk=1;return seqRun(items,single)}
    return items.slice();
  });
}
export function bulkCat(){
  var ids=selIds(),recs=S.recs.filter(function(r){return S.sel[r.id]});if(!recs.length)return;
  var types={};recs.forEach(function(r){types[r.type]=1});
  if(Object.keys(types).length>1){toast('Na hromadnú zmenu kategórie vyber len výdavky alebo len príjmy.',{err:1});return}
  var type=recs[0].type,list=catTree(type);
  openModal('Presunúť do kategórie ('+ids.length+')',function(root,close){
    root.innerHTML='<div class="cs-list">'+list.map(function(c){return '<button type="button" class="cs-row'+(c.depth?' sub':'')+'" data-n="'+esc(c.name)+'">'+tileH(c.icon,c.hue)+'<span class="cs-n">'+esc(c.name)+'</span></button>'}).join('')+'</div>';
    root.addEventListener('click',function(e){
      var b=e.target.closest('.cs-row');if(!b)return;var to=b.getAttribute('data-n');close();
      var ch=recs.filter(function(r){return r.cat!==to});
      S.selOn=false;S.sel={};
      if(!ch.length){render();toast('Všetky vybrané záznamy už v tejto kategórii sú.');return}
      var old=ch.map(recPick);ch.forEach(function(r){r.cat=to});buildIdx();render();buzz(14);
      bulkRun('update',ch.map(recPick),function(d){return run('updateRecord',d)}).then(function(bad){
        if(bad.length){var bi={};bad.forEach(function(d){bi[d.id]=1});old.forEach(function(o){if(bi[o.id]){var r=S.recs.filter(function(x){return x.id===o.id})[0];if(r)r.cat=o.cat}});buildIdx();render();toast('Nepodarilo sa presunúť '+bad.length+' z '+ch.length+' záznamov.',{err:1})}
      });
      toast('Presunuté do „'+to+'“: '+ch.length+(ch.length===1?' záznam':ch.length<=4?' záznamy':' záznamov'),{undo:function(){
        old.forEach(function(o){var r=S.recs.filter(function(x){return x.id===o.id})[0];if(r)r.cat=o.cat});buildIdx();render();
        bulkRun('update',old,function(d){return run('updateRecord',d)}).then(function(bad){if(bad.length)toast('Vrátenie sa nepodarilo pri '+bad.length+' záznamoch.',{err:1})});
      }});
    });
  });
}
export function bulkDel(){
  var recs=S.recs.filter(function(r){return S.sel[r.id]});if(!recs.length)return;
  var tot=0;recs.forEach(function(r){tot+=r.type==='Príjem'?r.amt:-r.amt});
  tot=r2(tot);confirmDlg({title:'Zmazať '+recs.length+(recs.length===1?' záznam?':recs.length<=4?' záznamy?':' záznamov?'),text:'Spolu '+(tot<0?'−':'+')+eur(Math.abs(tot))+'. Zmazanie môžeš hneď vrátiť späť.',ok:'Zmazať',danger:true}).then(function(ok){
    if(!ok)return;
    var del=recs.map(recPick),gone={};del.forEach(function(d){gone[d.id]=1});
    S.selOn=false;S.sel={};S.recs=S.recs.filter(function(r){return !gone[r.id]});buildIdx();render();buzz(18);
    bulkRun('delete',del,function(d){return run('deleteRecord',d.id)}).then(function(bad){
      if(bad.length){bad.forEach(function(d){S.recs.push(d)});buildIdx();render();toast('Nepodarilo sa zmazať '+bad.length+' z '+del.length+' záznamov.',{err:1})}
    });
    toast('Zmazané záznamy: '+del.length,{undo:function(){
      del.forEach(function(d){if(!S.recs.some(function(r){return r.id===d.id}))S.recs.push(Object.assign({},d))});buildIdx();render();
      bulkRun('add',del,function(d){return run('addRecord',d)}).then(function(bad){if(bad.length)toast('Obnovenie sa nepodarilo pri '+bad.length+' záznamoch.',{err:1})});
    }});
  });
}
