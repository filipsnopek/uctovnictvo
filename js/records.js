import { run } from './api.js';
import { selUpdate } from './bulk.js';
import { $, $$, S, buzz, errMsg, eur, nextN, reduced, uid } from './core.js';
import { buildIdx } from './data.js';
import { confirmDlg, openModal, toast } from './dialogs.js';
import { openEdit } from './form.js';
import { ic } from './icons.js';
import { render } from './nav.js';

export function removeLocal(id){S.recs=S.recs.filter(function(r){return r.id!==id});buildIdx();render()}
export function askDelete(id,after){
  var rec=S.recs.filter(function(r){return r.id===id})[0];if(!rec)return;
  confirmDlg({title:'Zmazať záznam?',text:(rec.desc||rec.cat)+', '+(rec.type==='Príjem'?'+':'−')+eur(rec.amt)+'. Zmazanie môžeš hneď vrátiť späť.',ok:'Zmazať',danger:true}).then(function(ok){
    if(!ok)return;deleteNow(id,after);
  });
}
export function collapseRows(id,cb){
  var rows=$$('#app .tx').filter(function(r){return r.getAttribute('data-v')===id});
  if(!rows.length||reduced()||!rows[0].animate){cb();return}
  var n=rows.length;
  rows.forEach(function(r){
    var h=r.offsetHeight;r.style.overflow='hidden';
    r.animate([{height:h+'px',opacity:1},{height:'0px',opacity:0,paddingTop:'0px',paddingBottom:'0px'}],{duration:230,easing:'ease-in'}).onfinish=function(){if(--n===0)cb()}});
}
export function dupNow(id,after){
  var rec=S.recs.filter(function(r){return r.id===id})[0];if(!rec)return;
  if(after)after();
  var d={id:uid(),date:S.today,type:rec.type,cat:rec.cat,desc:rec.desc,amt:rec.amt,note:rec.note||'',n:nextN()};
  S.recs.push(d);S.flashId=d.id;buildIdx();buzz(14);render();setTimeout(function(){S.flashId=null},1900);
  var dupP=run('addRecord',d);dupP.catch(function(er){S.recs=S.recs.filter(function(r){return r.id!==d.id});buildIdx();render();toast('Duplikovanie sa nepodarilo. '+errMsg(er),{err:1})});
  toast('Duplikované s dnešným dátumom',{undo:function(){removeLocal(d.id);dupP.catch(function(){}).then(function(){return run('deleteRecord',d.id)}).catch(function(er){toast(errMsg(er),{err:1})})}});
}
export function rowMenu(id){
  var rec=S.recs.filter(function(r){return r.id===id})[0];if(!rec)return;
  openModal(rec.desc||rec.cat,function(root,close){
    root.innerHTML='<div class="menu">'+
     '<button class="mi" data-k="e">'+ic('edit')+'Upraviť</button>'+
     '<button class="mi" data-k="d">'+ic('copy')+'Duplikovať s dnešným dátumom</button>'+
     (S.tab==='list'&&$('#lst')?'<button class="mi" data-k="s">'+ic('checks')+'Vybrať viac</button>':'')+
     '<button class="mi dng" data-k="x">'+ic('trash')+'Zmazať</button></div>';
    root.addEventListener('click',function(e){var b=e.target.closest('[data-k]');if(!b)return;var k=b.getAttribute('data-k');
      if(k==='e'){close();openEdit(id)}else if(k==='d'){dupNow(id,close)}else if(k==='s'){close();S.selOn=true;S.sel={};S.sel[id]=1;selUpdate()}else{close();askDelete(id)}});
  },{small:true,guard:800});
}
export function deleteNow(id,after){
  var rec=S.recs.filter(function(r){return r.id===id})[0];if(!rec)return;
  if(after)after();buzz(18);
  var d=Object.assign({},rec);collapseRows(id,function(){removeLocal(id)});
  var delP=run('deleteRecord',id);delP.catch(function(er){S.recs.push(d);buildIdx();render();toast('Zmazanie zlyhalo. '+errMsg(er),{err:1})});
  toast('Záznam zmazaný',{undo:function(){S.recs.push(d);S.flashId=d.id;setTimeout(function(){S.flashId=null},1900);buildIdx();render();delP.catch(function(){}).then(function(){return run('addRecord',d)}).catch(function(er){toast(errMsg(er),{err:1})})}});
}
