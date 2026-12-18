import { run } from './api.js';
import { $, $$, S, cap, errMsg, esc } from './core.js';
import { buildIdx, catMeta, catsOf, fallbackCat } from './data.js';
import { confirmDlg, openModal, toast } from './dialogs.js';
import { CI, GN, catIc, ic, iconKey, tileGlyph, tileH, tileHue } from './icons.js';
import { render } from './nav.js';

export var EMOJIS_OLD=['🛒','🍽️','🚗','🏠','🔧','📦','👕','💊','💇','📱','🎟️','✈️','👶','🎁','🛡️','📈','🏷️','🐾','📚','⚽','💼','💰','↩️','📌'];
export function catUse(type,name){
  var n=0,m=0;
  S.recs.forEach(function(r){if(r.type===type&&r.cat===name)n++});
  S.rules.forEach(function(r){if(r.type===type&&r.cat===name)m++});
  return {recs:n,rules:m};
}
export function isFallbackCat(type,name){return name===fallbackCat(type)}
export function offBadge(){return '<i class="offb" role="img" title="Mimo bežných výdavkov" aria-label="Mimo bežných výdavkov">'+ic('eyeoff')+'</i>'}
export function renderCats(){
  S.catTab=S.catTab==='Príjem'?'Príjem':'Výdavok';
  function group(type,title){
    var list=catsOf(type);
    var legend=list.some(function(c){return c.big})?'<div class="sub offleg">'+offBadge()+'Mimo bežných výdavkov. Pri zapnutom prepínači „Bez investícií a veľkých nákupov“ sa nezapočítavajú.</div>':'';
    return legend+(list.length?'<div class="tbl">'+list.map(function(c){
      var u=catUse(type,c.name),bits=[u.recs+' '+(u.recs===1?'záznam':u.recs>=2&&u.recs<=4?'záznamy':'záznamov')];
      return '<div class="rl" role="button" tabindex="0" data-a="cat" data-t="'+esc(type)+'" data-v="'+esc(c.name)+'" aria-label="Upraviť kategóriu: '+esc(c.name)+'">'+
       ''+tileH(c.icon)+'<span class="rm">'+esc(c.name)+(c.big?offBadge():'')+'</span><span class="rs">'+esc(bits.join(' · '))+'</span>'+
       '<span class="ra">'+ic('edit')+'</span></div>'}).join('')+'</div>'
     :'<div class="sub">Zatiaľ žiadne kategórie.</div>');
  }
  $('#app').innerHTML='<div class="head"><div><h1>Kategórie</h1><div class="sub">Pridaj, premenuj alebo zmaž kategórie. Premenovanie sa prepíše aj v histórii.</div></div><button class="btn primary" data-a="newcat">'+ic('plus')+'Pridať kategóriu</button></div>'+
   '<div class="seg catseg" role="group" aria-label="Typ">'+[['Výdavok','Výdavky'],['Príjem','Príjmy']].map(function(x){return '<button data-a="cattab" data-v="'+x[0]+'" class="'+(S.catTab===x[0]?'on':'')+'">'+x[1]+' <span class="cn">'+catsOf(x[0]).length+'</span></button>'}).join('')+'</div>'+
   group(S.catTab,'');
}
export function openCat(type,name){
  var cat=name?catMeta(type,name):null,f={type:cat?cat.type:(type||'Výdavok'),icon:cat?(iconKey(cat.icon)||cat.icon):'pin'},fb=cat&&isFallbackCat(cat.type,cat.name);
  openModal(cat?'Upraviť kategóriu':'Nová kategória',function(root,close){
    root.innerHTML='<form class="qf" novalidate>'+
     (cat?'':'<div class="seg" role="group" aria-label="Typ"><button type="button" data-v="Výdavok">Výdavok</button><button type="button" data-v="Príjem">Príjem</button></div>')+
     '<div class="fld"><label>Názov</label><input class="inp" data-r="name" autocomplete="off" maxlength="40" placeholder="Napr. Zvieratá, Šport"'+(fb?' disabled':'')+'>'+(fb?'<div class="sub" style="margin-top:6px">Táto kategória sa používa ako predvolená, názov sa nedá zmeniť.</div>':'')+'</div>'+
     '<div class="fld"><label>Ikona</label><div class="chips iemo" data-r="emo"></div></div>'+
     '<div data-r="exp"><div class="fld"><label class="switch swrow"><input type="checkbox" data-r="big"><span><b>Mimo bežných výdavkov</b><i>Investície a veľké nákupy. Dajú sa skryť z Prehľadu a Grafov.</i></span></label></div></div>'+
     '<div class="err" data-r="err" role="alert"></div>'+
     '<button class="btn primary lg" type="submit" data-r="save">'+(cat?'Uložiť zmeny':'Pridať kategóriu')+'</button>'+
     (cat&&!fb&&(S.caps||[]).indexOf('merge')>=0&&catsOf(cat.type).length>1?'<button type="button" class="btn quiet" data-r="mrg">Zlúčiť s inou kategóriou</button><div class="fld" data-r="mrgl" hidden><label>Presunúť všetko do</label><div class="chips" data-r="mrgc"></div></div>':'')+(cat&&!fb?'<button type="button" class="btn danger" data-r="del">'+ic('trash')+'Zmazať kategóriu</button>':'')+'</form>';
    var form=$('form',root),q=function(n){return $('[data-r="'+n+'"]',root)};
    function drawEmo(){
      var G=[],gk={};Object.keys(CI).forEach(function(k){var g=CI[k].g;if(!gk[g]){gk[g]=[];G.push(g)}gk[g].push(k)});
      q('emo').innerHTML=G.map(function(g){return '<div class="ihd">'+esc(GN[g]||g)+'</div><div class="igrid">'+gk[g].map(function(k){return '<button type="button" class="ipk tile hue-'+g+(k===f.icon?' on':'')+'" style="'+tileHue(k)+'" data-e="'+k+'" aria-label="Ikona: '+k+'" aria-pressed="'+(k===f.icon)+'">'+tileGlyph(k)+'</button>'}).join('')+'</div>'}).join('')}
    function draw(){
      form.className='qf '+(f.type==='Príjem'?'t-inc':'t-exp');
      $$('.seg button',root).forEach(function(b){b.classList.toggle('on',b.getAttribute('data-v')===f.type)});
      q('exp').hidden=f.type==='Príjem';drawEmo();
    }
    if(cat){q('name').value=cat.name;q('big').checked=!!cat.big}
    draw();
    /** Počas ukladania: tlačidlo ukazuje točenie, zvyšok formulára je zablokovaný. */
    function busy(on,label){
      form.classList.toggle('wait',on);
      var sv=q('save');sv.disabled=on;sv.classList.toggle('busy',on);
      if(on){sv.setAttribute('data-t',sv.textContent);sv.textContent=label||'Ukladám…'}
      else if(sv.hasAttribute('data-t')){sv.textContent=sv.getAttribute('data-t');sv.removeAttribute('data-t')}
    }
    root.addEventListener('click',function(e){
      var b=e.target.closest('.seg [data-v]');if(b){f.type=b.getAttribute('data-v');draw();return}
      var em=e.target.closest('[data-e]');if(em){f.icon=em.getAttribute('data-e');drawEmo();return}
      if(e.target.closest('[data-r="mrg"]')){
        q('mrgc').innerHTML=catsOf(cat.type).filter(function(c){return c.name!==cat.name}).map(function(c){return '<button type="button" class="chip" data-mg="'+esc(c.name)+'">'+catIc(c.icon)+esc(c.name)+'</button>'}).join('');
        q('mrgl').hidden=false;e.target.closest('[data-r="mrg"]').style.display='none';return}
      var mg=e.target.closest('[data-mg]');if(mg){
        var tg=mg.getAttribute('data-mg'),uu=catUse(cat.type,cat.name);
        confirmDlg({title:'Zlúčiť „'+cat.name+'“ do „'+tg+'“?',text:'Všetky záznamy, pravidelné platby a rýchle položky z kategórie „'+cat.name+'“ sa presunú do „'+tg+'“ a „'+cat.name+'“ sa zmaže. Nedá sa to vrátiť.',ok:'Zlúčiť',danger:true}).then(function(ok){
          if(!ok)return;busy(true,'Zlučujem…');
          run('deleteCategory',{type:cat.type,name:cat.name,moveTo:tg}).then(function(res){
            if(res.movedTo!==tg)throw new Error('Backend nepodporuje zlúčenie. Nasaď novú verziu v Apps Script.');
            S.cats=S.cats.filter(function(c){return !(c.type===cat.type&&c.name===cat.name)});
            recatLocal(cat.type,cat.name,tg);
            ['Výdavok','Príjem'].forEach(function(t){((S.quick||{})[t]||[]).forEach(function(x){if(t===cat.type&&x.cat===cat.name)x.cat=tg})});
            close();buildIdx();render();toast('Kategórie zlúčené')}).catch(function(er){busy(false);toast(errMsg(er),{err:1})})});
        return}
      if(e.target.closest('[data-r="del"]')){
        var u=catUse(cat.type,cat.name),to=fallbackCat(cat.type),txt=(u.recs||u.rules)?
          (u.recs?u.recs+' '+(u.recs===1?'záznam':u.recs<=4?'záznamy':'záznamov'):'')+(u.recs&&u.rules?' a ':'')+(u.rules?u.rules+' '+(u.rules===1?'pravidelná platba':u.rules<=4?'pravidelné platby':'pravidelných platieb'):'')+' sa presunie do kategórie „'+to+'“. Záznamy sa nemažú.':'Kategória nemá žiadne záznamy.';
        confirmDlg({title:'Zmazať kategóriu „'+cat.name+'“?',text:txt,ok:'Zmazať',danger:true}).then(function(ok){
          if(!ok)return;busy(true,'Mažem…');
          run('deleteCategory',{type:cat.type,name:cat.name}).then(function(res){
            S.cats=S.cats.filter(function(c){return !(c.type===cat.type&&c.name===cat.name)});
            if(res.fallbackAdded)S.cats.push(res.fallbackAdded);
            recatLocal(cat.type,cat.name,res.movedTo);recatQuickLocal(cat.type,cat.name,res.movedTo);
            close();buildIdx();render();toast('Kategória zmazaná')}).catch(function(er){busy(false);toast(errMsg(er),{err:1})})});
      }
    });
    form.addEventListener('submit',function(e){
      e.preventDefault();var nm=cap(q('name').value);
      if(!nm){q('err').textContent='Zadaj názov kategórie.';q('name').focus();return}
      q('err').textContent='';
      var d={type:f.type,name:nm,icon:f.icon||'pin',big:f.type==='Výdavok'&&q('big').checked};
      if(cat)d.oldName=cat.name;
      busy(true);
      run(cat?'updateCategory':'addCategory',d).then(function(res){
        if(cat){
          S.cats=S.cats.map(function(c){return c.type===cat.type&&c.name===cat.name?{type:res.type,name:res.name,icon:res.icon,big:res.big}:c});
          if(res.name!==cat.name){recatLocal(cat.type,cat.name,res.name);recatQuickLocal(cat.type,cat.name,res.name);buildIdx()}
        }else S.cats.push({type:res.type,name:res.name,icon:res.icon,big:res.big});
        close();render();toast(cat?'Kategória uložená':'Kategória pridaná');
      }).catch(function(er){busy(false);q('err').textContent=errMsg(er)});
    });
  });
}
export function recatQuickLocal(type,from,to){
  [S.quick,S.qd].forEach(function(o){((o||{})[type]||[]).forEach(function(x){if(x.cat===from)x.cat=to})});
}
export function recatLocal(type,from,to){
  S.recs.forEach(function(r){if(r.type===type&&r.cat===from)r.cat=to});
  S.rules.forEach(function(r){if(r.type===type&&r.cat===from)r.cat=to});
  if(!S.flt.type||S.flt.type===type){var fi=S.flt.cats.indexOf(from);if(fi>=0){S.flt.cats.splice(fi,1);if(S.flt.cats.indexOf(to)<0)S.flt.cats.push(to)}}
}
