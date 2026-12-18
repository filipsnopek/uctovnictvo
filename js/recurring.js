import { run } from './api.js';
import { cselHtml, cselSet } from './catpick.js';
import { emptyState } from './components.js';
import { $, $$, MONTHS_G, MS, S, cap, errMsg, esc, eur, nextN, parseAmt, uid } from './core.js';
import { buildIdx, catsOf, fallbackCat, recIcon, suggest } from './data.js';
import { confirmDlg, openModal, toast } from './dialogs.js';
import { ic, tileH } from './icons.js';
import { render } from './nav.js';

export function nextDue(r){
  var t=S.today.split('-'),y=+t[0],m=+t[1];
  if(r.last){y=+r.last.slice(0,4);m=+r.last.slice(5,7)+1;if(m>12){m=1;y++}}
  var dim=new Date(y,m,0).getDate(),d=Math.min(r.day,dim);
  return {t:new Date(y,m-1,d).getTime(),text:d+'. '+MONTHS_G[m-1]+(y!==+t[0]?' '+y:''),short:d+'. '+MS[m-1].toLowerCase()+(y!==+t[0]?' '+y:'')};
}
export function renderRec(){
  var ex=0,inc=0;S.rules.forEach(function(r){if(!r.active)return;if(r.type==='Príjem')inc+=r.amt;else ex+=r.amt});
  var rules=S.rules.slice().sort(function(a,b){return (b.active-a.active)||nextDue(a).t-nextDue(b).t||a.desc.localeCompare(b.desc)});
  $('#app').innerHTML='<div class="head"><div><h1>Pravidelné platby</h1><div class="sub">Zapisujú sa samy v zvolený deň mesiaca, keď appku otvoríš.</div></div><button class="btn primary" data-a="newrule">'+ic('plus')+'Pridať platbu</button></div>'+
   '<section class="hero" style="padding-bottom:12px"><div class="trio" style="margin-top:16px;grid-template-columns:1fr 1fr"><div><div class="t"><i class="sw exp"></i>Mesačné výdavky</div><div class="v n">'+eur(ex)+'</div></div><div><div class="t"><i class="sw inc"></i>Mesačné príjmy</div><div class="v n">'+eur(inc)+'</div></div></div></section>'+
   (rules.length?'<div class="tbl">'+rules.map(function(r){
     var m=recIcon(r.type,r.cat,r.desc);
     return '<div class="rl'+(r.active?'':' off')+'" role="button" tabindex="0" data-a="rule" data-v="'+esc(r.id)+'">'+tileH(m.icon,m.hue)+'<span class="rm">'+esc(r.desc)+'</span>'+
      '<span class="rs rmeta">'+(r.active?'<span class="rmi" title="Každý mesiac">'+ic('repeat')+r.day+'.</span><span class="rmi" title="Najbližšie '+nextDue(r).text+'">'+ic('cal')+nextDue(r).short+'</span>':'<span class="rmi">'+ic('pause')+'Pozastavená</span>')+'</span><span class="ra n">'+(r.type==='Príjem'?'+':'−')+eur(r.amt)+'</span>'+
      '<label class="switch rt" data-a="none"><input type="checkbox" data-a="rtoggle" data-v="'+esc(r.id)+'" aria-label="Aktívna: '+esc(r.desc)+'"'+(r.active?' checked':'')+'></label></div>'}).join('')+'</div>'
   :emptyState({icon:'repeat',title:'Žiadne pravidelné platby',text:'Hypotéka, internet či ETF sa budú zapisovať samy každý mesiac.',btns:'<button class="btn primary" data-a="newrule">'+ic('plus')+'Pridať platbu</button>'}));
}
export function openRule(id){
  var rule=id?S.rules.filter(function(r){return r.id===id})[0]:null,f={type:rule?rule.type:'Výdavok'};
  openModal(rule?'Upraviť platbu':'Nová pravidelná platba',function(root,close){
    root.innerHTML='<form class="qf" novalidate><div class="seg" role="group" aria-label="Typ"><button type="button" data-v="Výdavok">Výdavok</button><button type="button" data-v="Príjem">Príjem</button></div>'+
     '<div class="fld"><label>Názov</label><input class="inp" data-r="desc" autocomplete="off" placeholder="Napr. hypotéka, internet, ETF"></div>'+
     '<div class="field-row"><div class="fld"><label>Suma v eurách</label><input class="inp" data-r="amt" inputmode="decimal" placeholder="0,00"></div><div class="fld"><label>Deň v mesiaci</label><input class="inp" data-r="day" type="number" min="1" max="31" value="15"></div></div><div class="err" data-r="err" role="alert"></div>'+
     '<div class="fld"><label>Kategória</label>'+cselHtml('data-r="cat"',rule?rule.type:'Výdavok',rule?rule.cat:'','Vyber kategóriu')+'</div>'+
     (rule?'<div class="fld"><label class="switch"><input type="checkbox" data-r="act"> Platba je aktívna</label></div>':'<div class="fld"><label>Začať</label><select class="inp" data-r="start" style="width:100%"><option value="next">Od budúceho mesiaca</option><option value="this">Už tento mesiac, ak deň už nastal</option></select></div>')+
     '<button class="btn primary lg" type="submit" data-r="save">'+(rule?'Uložiť zmeny':'Pridať platbu')+'</button>'+(rule?'<button type="button" class="btn danger" data-r="del">'+ic('trash')+'Zmazať platbu</button>':'')+'</form>';
    var form=$('form',root),q=function(n){return $('[data-r="'+n+'"]',root)};
    function drawType(sel){
      form.className='qf '+(f.type==='Príjem'?'t-inc':'t-exp');
      $$('.seg button',root).forEach(function(b){b.classList.toggle('on',b.getAttribute('data-v')===f.type)});
      q('desc').setAttribute('list',f.type==='Príjem'?'dlP':'dlV');
      var cur=sel||(rule&&rule.type===f.type?rule.cat:'')||q('cat').value;
      var cl=catsOf(f.type);cselSet(q('cat'),f.type,cl.some(function(c){return c.name===cur})?cur:(cl[0]?cl[0].name:''));
    }
    if(rule){q('desc').value=rule.desc;q('amt').value=String(rule.amt).replace('.',',');q('day').value=rule.day;q('act').checked=rule.active}
    drawType();
    q('desc').addEventListener('change',function(){var s=suggest(f.type,q('desc').value);if(s&&s.cat)drawType(s.cat)});
    root.addEventListener('click',function(e){
      var b=e.target.closest('.seg [data-v]');if(b){f.type=b.getAttribute('data-v');drawType();return}
      if(e.target.closest('[data-r="del"]')){
        confirmDlg({title:'Zmazať platbu?',text:'Už vytvorené záznamy ostanú, nové sa pridávať nebudú.',ok:'Zmazať',danger:true}).then(function(ok){
          if(!ok)return;run('deleteRecurring',rule.id).then(function(rs){S.rules=rs;close();render();toast('Platba zmazaná')}).catch(function(er){toast(errMsg(er),{err:1})})});
      }
    });
    form.addEventListener('submit',function(e){
      e.preventDefault();var a=parseAmt(q('amt').value),nm=cap(q('desc').value);
      if(!nm){q('err').textContent='Zadaj názov platby.';q('desc').focus();return}
      if(!(a>0)){q('err').textContent='Zadaj sumu väčšiu ako 0.';q('amt').focus();return}
      if(a>1e9){q('err').textContent='Suma je príliš vysoká.';q('amt').focus();return}
      q('err').textContent='';
      var d={id:rule?rule.id:uid(),desc:nm,type:f.type,cat:q('cat').value||fallbackCat(f.type),amt:a,day:Math.min(31,Math.max(1,parseInt(q('day').value,10)||15)),active:rule?q('act').checked:true,start:rule?undefined:q('start').value};
      q('save').disabled=true;saveRule(d).then(close).catch(function(er){q('save').disabled=false;q('err').textContent=errMsg(er)});
    });
  });
}
export function saveRule(d){
  return run('saveRecurring',d).then(function(res){
    S.rules=res.rules;(res.created||[]).forEach(function(r){r.n=nextN();S.recs.push(r)});
    buildIdx();render();
    toast(res.created&&res.created.length?'Platba uložená, pridané záznamy: '+res.created.length:'Platba uložená');
  });
}
