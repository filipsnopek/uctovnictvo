import { run } from './api.js';
import { $, $$, S, addDays, buzz, cap, errMsg, esc, eur, fmtAmt, fmtDate, isDesk, nextN, parseAmt, uid } from './core.js';
import { buildIdx, catMeta, catsOf, fallbackCat, itemIcon, itemKey, recIcon, suggest, topQuick } from './data.js';
import { confirmDlg, openModal, toast } from './dialogs.js';
import { GL } from './glyphs.js';
import { CI, P, catIc, ic, iconKey, tileGlyph, tileH, tileHue } from './icons.js';
import { render } from './nav.js';
import { gotoCats, gotoQuick } from './quick.js';
import { askDelete, dupNow, removeLocal } from './records.js';

export function mountForm(root,opt){
  var rec=opt.rec||null;
  var f={type:rec?rec.type:S.addType,cat:rec?rec.cat:'',manual:!!rec,open:false,newc:false,date:rec?rec.date:S.today,ico:'',iiT:false,iiOpen:false},hasIi=(S.caps||[]).indexOf('itemicon')>=0;
  root.innerHTML='<form class="qf" novalidate>'+
   '<div class="seg" role="group" aria-label="Typ záznamu"><button type="button" data-v="Výdavok">Výdavok</button><button type="button" data-v="Príjem">Príjem</button></div>'+
   (rec?'':'<div class="fld"><div class="lbl qlbl">Rýchly výber<button type="button" class="lnk act" data-eq="1">'+ic('edit')+'Upraviť</button></div><div class="picks" data-r="quick"></div></div>')+
   '<div class="fld"><label>Kategória a suma</label><div class="amwrap"><div class="amrow"><div class="amountbox" data-r="abox"><input data-r="amt" inputmode="decimal" placeholder="0,00" autocomplete="off" aria-label="Suma v eurách"><span class="cur">€</span></div><div class="catrow" data-r="catrow"></div></div>'+
   '<div class="cpop" data-r="cpop" hidden><div class="lbl qlbl">Kategória'+(rec?'':'<button type="button" class="lnk act" data-ec="1">'+ic('edit')+'Upraviť</button>')+'</div><div class="chips" data-r="cats"></div><div class="newc" data-r="newc" hidden><input class="inp" data-r="nci" value="📌" maxlength="4" style="width:64px;text-align:center" aria-label="Ikona"><input class="inp" data-r="ncn" placeholder="Názov kategórie" aria-label="Názov kategórie"><button type="button" class="btn" data-nc="1">Pridať</button></div></div></div><div class="err" data-r="e-amt" role="alert"></div></div>'+
   '<div class="fld ifld"><label>Položka</label><div class="drow">'+((S.caps||[]).indexOf('itemicon')>=0?'<span data-r="iir"></span>':'')+'<input class="inp" data-r="desc" autocomplete="off" placeholder="Napr. Kaufland, obed, benzín"></div>'+
   ((S.caps||[]).indexOf('itemicon')>=0?'<div class="chips iig" data-r="iig" hidden></div>':'')+'</div>'+
   '<div class="fld"><label>Poznámka <span class="opt">(nepovinné)</span></label><input class="inp" data-r="note" maxlength="500" autocomplete="off" placeholder="Napr. darček pre Imi, splátka na 3 mesiace"></div>'+
   '<div class="fld dfld"><label>Dátum</label><div class="dates"><button type="button" class="chip" data-d="0">Dnes</button><button type="button" class="chip" data-d="-1">Včera</button><span class="dpick"><span class="dv" data-r="dv"></span>'+ic('cal')+'<input class="dnat" type="date" data-r="date" aria-label="Dátum"></span></div><div class="err" data-r="e-date" role="alert"></div></div>'+
   '<div class="qsub'+(rec?' ed':'')+'"><button class="btn primary lg" type="submit" data-r="submit"></button>'+
   (rec?'<button type="button" class="btn danger" data-r="del">'+ic('trash')+'Zmazať</button>':'')+'</div></form>';
  var form=$('form',root),q=function(n){return $('[data-r="'+n+'"]',root)};
  var amt=q('amt'),desc=q('desc'),date=q('date');
  if(rec){amt.value=fmtAmt(rec.amt);desc.value=rec.desc;if(rec.note)q('note').value=rec.note}
  date.value=f.date;
  function drawType(){
    form.className='qf '+(f.type==='Príjem'?'t-inc':'t-exp');
    $$('.seg button',root).forEach(function(b){b.classList.toggle('on',b.getAttribute('data-v')===f.type)});
    desc.setAttribute('list',f.type==='Príjem'?'dlP':'dlV');
    q('submit').textContent=rec?'Uložiť zmeny':(f.type==='Príjem'?'Pridať príjem':'Pridať výdavok');
  }
  function drawDates(){q('dv').textContent=date.value?fmtDate(date.value):'Vybrať dátum';$$('[data-d]',root).forEach(function(b){b.classList.toggle('on',date.value===addDays(S.today,+b.getAttribute('data-d')))})}
  function drawQuick(){
    if(rec)return;
    var qs=topQuick(f.type),el=q('quick');
    function chip(o,i){return '<button type="button" class="chip q" data-q="'+i+'">'+catIc(recIcon(f.type,o.cat,o.name).icon)+esc(o.name)+'</button>'}
    function lay(html,nr,w){   /* chipy idú vždy do najkratšieho riadka */
      var rows=[],rw=[],k,j;for(j=0;j<nr;j++){rows.push('');rw.push(0)}
      html.forEach(function(h,i){k=0;for(j=1;j<nr;j++)if(rw[j]<rw[k])k=j;rw[k]+=w[i]+6;rows[k]+=h});
      return {rows:rows,max:Math.max.apply(null,rw)-6};
    }
    function put(html,avail,w){
      /* ak sa všetko zmestí do max. 3 riadkov, chipy sa len zalomia a vyplnia šírku; inak 3 riadky s posunom do strán */
      var rn=1,cur=0;w.forEach(function(x){if(cur>0&&cur+x>avail){rn++;cur=0}cur+=x+6});
      if(rn<=3){el.innerHTML='<div class="qwrap">'+html.join('')+'</div>';return}
      var nr=3,L=lay(html,3,w);
      el.innerHTML='<div class="qsc">'+L.rows.filter(Boolean).map(function(r){return '<div class="qrow">'+r+'</div>'}).join('')+'</div>';
    }
    if(!qs.length){el.innerHTML='<span class="muted">Po prvých záznamoch sa tu objavia tvoje najčastejšie položky.</span>';return}
    var html=qs.map(chip),tw=0,w=qs.map(function(o){var x=40+o.name.length*7.4;tw+=x+6;return x});
    var avail=Math.max(240,(root.clientWidth||360)-40);
    put(html,avail,w);
    /* po vložení do stránky sa rozloženie prepočíta zo skutočných šírok */
    setTimeout(function(){
      var a=el.clientWidth;if(!a||!el.isConnected)return;
      var cs=[].slice.call(el.querySelectorAll('.chip.q')).sort(function(x,y){return +x.getAttribute('data-q')-+y.getAttribute('data-q')});
      var rw=cs.map(function(c){return c.offsetWidth}),t=0;rw.forEach(function(x){t+=x+6});
      if(!t)return;
      put(html,a,rw);
    },0);
  }
  function drawCats(){
    var cur=f.cat||fallbackCat(f.type),m=catMeta(f.type,cur);
    q('catrow').innerHTML='<button type="button" class="cur-c" data-chg="1" aria-expanded="'+(f.open?'true':'false')+'" title="'+(f.manual?'Kategória':'Kategória sa vybrala sama')+'" aria-label="Zmeniť kategóriu">'+tileH(m.icon)+'<span class="cn">'+esc(cur)+'</span><svg class="chv'+(f.open?' up':'')+'" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>';
    q('cpop').hidden=!f.open;q('newc').hidden=!f.newc;drawIi();
    if(f.open)q('cats').innerHTML=catsOf(f.type).map(function(c){return '<button type="button" class="chip'+(c.name===cur?' on':'')+'" data-c="'+esc(c.name)+'">'+catIc(c.icon)+esc(c.name)+'</button>'}).join('')+'<button type="button" class="chip dash" data-new="1">+ Nová kategória</button>';
  }
  /** Ikona položky: vlastná ikona podľa názvu (platí pre všetky záznamy s týmto názvom). Farba dlaždice ostáva podľa kategórie. */
  function flashCat(){var b=q('catrow').firstChild;if(!b)return;b.classList.remove('fl');void b.offsetWidth;b.classList.add('fl');setTimeout(function(){b.classList.remove('fl')},1000)}
  function drawIi(){
    if(!hasIi)return;
    var nm=desc.value.trim();
    if(!f.iiT)f.ico=itemIcon(f.type,nm);
    var cur=f.cat||fallbackCat(f.type),ck=iconKey(catMeta(f.type,cur).icon),ph=ck&&GL[ck]?'--h:'+GL[ck].c:'';
    var cm=catMeta(f.type,cur).icon;
    var h1='<button type="button" class="iib'+(f.ico?' set':'')+'" data-ii="1" aria-expanded="'+(f.iiOpen?'true':'false')+'" aria-label="Ikona položky" title="Ikona položky">'+tileH(f.ico||cm,cm)+'</button>';
    if(f.iiH1!==h1){f.iiH1=h1;q('iir').innerHTML=h1}   /* bez zbytočného prekresľovania, aby sa nestratilo klepnutie po opustení poľa Položka */
    q('iig').hidden=!f.iiOpen;
    if(!f.iiOpen)f.iiH2='';
    if(f.iiOpen){
      var G=[],gf={};Object.keys(CI).forEach(function(k){var g=CI[k].g;if(!gf[g]){gf[g]=k;G.push(g)}});
      var ag=f.iiG||(f.ico&&CI[f.ico]?CI[f.ico].g:(CI[ck]?CI[ck].g:G[0]));
      var h2='<div class="itabs">'+G.map(function(g){return '<button type="button" class="itab tile hue-'+g+(g===ag?' on':'')+'" style="'+tileHue(gf[g])+'" data-ig="'+g+'" aria-label="Skupina ikon" aria-pressed="'+(g===ag)+'">'+tileGlyph(gf[g])+'</button>'}).join('')+'</div><div class="igrid">'+
        Object.keys(CI).filter(function(k){return CI[k].g===ag}).map(function(k){return '<button type="button" class="ipk tile hue-'+CI[k].g+(k===f.ico?' on':'')+'" style="'+ph+'" data-iv="'+k+'" aria-label="Ikona: '+k+'" aria-pressed="'+(k===f.ico)+'">'+tileGlyph(k)+'</button>'}).join('')+'</div>'+
        (f.ico?'<button type="button" class="irst" data-iv="">Vrátiť ikonu kategórie</button>':'');
      if(f.iiH2!==h2){f.iiH2=h2;q('iig').innerHTML=h2}}
  }
  drawType();drawQuick();drawCats();drawDates();
  function setErr(n,msg){q('e-'+n).textContent=msg||'';if(n==='amt')q('abox').classList.toggle('bad',!!msg)}
  root.addEventListener('click',function(e){
    var b;
    if(f.iiOpen&&!e.target.closest('[data-r="iig"],[data-ii]')){f.iiOpen=false;f.iiG='';drawIi()}
    if(f.open&&!e.target.closest('[data-r="cpop"],[data-r="catrow"]')){f.open=false;f.newc=false;drawCats()}
    if((b=e.target.closest('.seg [data-v]'))){f.type=b.getAttribute('data-v');f.cat='';f.manual=false;f.open=false;f.newc=false;drawType();drawQuick();drawCats();return}
    if((b=e.target.closest('[data-q]'))){
      var o=topQuick(f.type)[+b.getAttribute('data-q')];desc.value=o.name;
      if(o.cat&&!f.manual){var pc=f.cat;f.cat=o.cat;if(pc!==o.cat)setTimeout(flashCat,0)}
      var hadAmt=parseAmt(amt.value)>0;if(o.amt!=null&&!hadAmt)amt.value=fmtAmt(o.amt);
      drawCats();setErr('amt','');amt.focus();if(o.amt!=null&&!hadAmt)amt.select();return}
    if((b=e.target.closest('[data-ig]'))){f.iiG=b.getAttribute('data-ig');drawIi();return}
    if((b=e.target.closest('[data-iv]'))){f.ico=b.getAttribute('data-iv');f.iiT=true;f.iiOpen=false;f.iiG='';drawIi();return}
    if(e.target.closest('[data-ii]')){f.iiOpen=!f.iiOpen;f.iiG='';drawIi();if(f.iiOpen){var ig=q('iig');if(ig.scrollIntoView)ig.scrollIntoView({block:'nearest',behavior:'smooth'})}return}
    if(e.target.closest('[data-eq]')){gotoQuick(f.type);return}
    if(e.target.closest('[data-ec]')){gotoCats(f.type);return}
    if((b=e.target.closest('[data-c]'))){f.cat=b.getAttribute('data-c');f.manual=true;f.open=false;f.newc=false;drawCats();return}
    if(e.target.closest('[data-chg]')){f.open=!f.open;if(!f.open)f.newc=false;drawCats();return}
    if(e.target.closest('[data-new]')){f.newc=true;drawCats();q('ncn').focus();return}
    if(e.target.closest('[data-nc]')){newCat();return}
    if((b=e.target.closest('[data-d]'))){date.value=addDays(S.today,+b.getAttribute('data-d'));setErr('date','');drawDates();return}
    if(e.target.closest('[data-r="del"]')&&opt.onDelete)opt.onDelete();
  });
  form.addEventListener('submit',function(e){e.preventDefault();save()});
  date.addEventListener('click',function(){try{if(date.showPicker)date.showPicker()}catch(e){}});
  date.addEventListener('change',function(){drawDates();setErr('date','')});
  /* suma sa formátuje už počas písania (medzery po tisícoch, max. 2 desatinné miesta) */
  amt.addEventListener('input',function(){
    var raw=amt.value,pos=amt.selectionStart==null?raw.length:amt.selectionStart,sig=0,i;
    for(i=0;i<pos;i++)if(/[0-9.,]/.test(raw.charAt(i)))sig++;
    var t=raw.replace(/[^0-9.,]/g,''),lc=t.lastIndexOf(','),ld=t.lastIndexOf('.'),ls=Math.max(lc,ld),ip,dp=null;
    if(ls>=0){
      var sepCnt=(t.match(/[.,]/g)||[]).length,after=t.slice(ls+1);
      if(sepCnt>1&&lc>=0&&ld>=0||sepCnt===1||(sepCnt>1&&after.length<3&&lc===ls)){ip=t.slice(0,ls).replace(/[.,]/g,'');dp=after.replace(/[.,]/g,'').slice(0,2)}
      else{ip=t.replace(/[.,]/g,'')}
    }else ip=t;
    ip=ip.replace(/^0+(?=\d)/,'');
    var out=ip.replace(/\B(?=(\d{3})+(?!\d))/g,'\u00a0')+(dp!==null?','+dp:'');
    if(out!==raw){
      amt.value=out;var n=0,np=0;
      if(sig>0)for(np=0;np<out.length&&n<sig;np++)if(/[0-9,]/.test(out.charAt(np)))n++;
      try{amt.setSelectionRange(np,np)}catch(e){}
    }
  });
  amt.addEventListener('blur',function(){var n=parseAmt(amt.value);if(n>0&&n<=1e9)amt.value=fmtAmt(n)});
  amt.addEventListener('input',function(){if(parseAmt(amt.value)>0)setErr('amt','')});
  desc.addEventListener('input',function(){
    drawIi();
    if(f.manual)return;var s=suggest(f.type,desc.value),nc=s&&s.cat?s.cat:'';if(nc!==f.cat){f.cat=nc;drawCats();flashCat()}});
  desc.addEventListener('change',function(){
    var s=suggest(f.type,desc.value);if(!s)return;
    if(!f.manual&&s.cat){var pc2=f.cat;f.cat=s.cat;drawCats();if(pc2!==s.cat)flashCat()}
    if(!amt.value&&s.amt!=null)amt.value=fmtAmt(s.amt);
  });
  q('ncn').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();newCat()}});
  function newCat(){
    var name=q('ncn').value.trim();if(!name){q('ncn').focus();return}
    var icon=q('nci').value.trim()||'pin';
    run('addCategory',{type:f.type,name:name,icon:icon}).then(function(c){
      S.cats.push(c);f.cat=c.name;f.manual=true;f.open=false;f.newc=false;q('ncn').value='';drawCats()}).catch(function(er){toast(errMsg(er),{err:1})});
  }
  function save(){
    var a=parseAmt(amt.value),bad=false;
    if(!(a>0)){setErr('amt','Zadaj sumu väčšiu ako 0.');amt.focus();bad=true}
    if(a>1e9){setErr('amt','Suma je príliš vysoká.');amt.focus();bad=true}
    var yr=+(date.value||'0').slice(0,4);
    if(!date.value){setErr('date','Vyber dátum.');if(!bad)date.focus();bad=true}
    else if(yr<2000||yr>2100){setErr('date','Skontroluj rok dátumu.');if(!bad)date.focus();bad=true}
    if(bad)return;
    var d={id:rec?rec.id:uid(),date:date.value,type:f.type,cat:f.cat||fallbackCat(f.type),desc:cap(desc.value),amt:a,note:cap(q('note').value)};
    var key=(d.desc||d.cat).toLowerCase(),cents=Math.round(a*100);
    /* pri úprave sa kontroluje len keď sa zmenil deň, typ, suma alebo položka */
    var changed=!rec||rec.date!==d.date||rec.type!==d.type||Math.round(rec.amt*100)!==cents||(rec.desc||rec.cat).toLowerCase()!==key;
    if(changed){
      var same=S.recs.filter(function(r){return (!rec||r.id!==rec.id)&&r.type===d.type&&r.date===d.date&&Math.round(r.amt*100)===cents&&(r.desc||r.cat).toLowerCase()===key});
      if(same.length){
        var s0=same[0],sign=d.type==='Príjem'?'+':'−';
        q('submit').disabled=true;
        confirmDlg({title:'Možný duplikát',html:'<p class="dup-t">'+(same.length>1?'V ten istý deň už máš '+same.length+' rovnaké záznamy:':'V ten istý deň už je zapísaný rovnaký záznam:')+'</p><p class="dup-r"><b>'+esc((s0.desc||s0.cat)+', '+sign+eur(s0.amt)+' ('+s0.cat+')')+'</b></p><p class="dup-q">'+(rec?'Uložiť aj tak?':'Pridať aj tak?')+'</p>',ok:rec?'Uložiť aj tak':'Pridať aj tak'}).then(function(ok){
          q('submit').disabled=false;
          if(ok)commit(d);else try{amt.focus()}catch(e){}
        });
        return;
      }
    }
    commit(d);
  }
  function commit(d){
    q('submit').disabled=true;
    if(hasIi&&f.iiT&&d.desc){
      var ik=itemKey(d.type,d.desc);S.itemIcons=S.itemIcons||{};
      if(f.ico)S.itemIcons[ik]=f.ico;else delete S.itemIcons[ik];
      run('setItemIcon',{type:d.type,name:d.desc,icon:f.ico}).catch(function(er){toast('Ikona položky sa neuložila. '+errMsg(er),{err:1})});
    }
    if(rec){
      /* počas otvoreného formulára mohla dobehnúť synchronizácia a nahradiť objekty v S.recs */
      var cur=S.recs.filter(function(r){return r.id===rec.id})[0]||rec;
      var old=Object.assign({},cur);Object.assign(cur,d);buildIdx();opt.onDone(cur,false);
      run('updateRecord',d).catch(function(er){Object.assign(cur,old);buildIdx();render();toast('Zmeny sa neuložili. '+errMsg(er),{err:1})});
      toast('Zmeny uložené');
    }else{
      d.n=nextN();S.recs.push(d);S.addType=f.type;S.flashId=d.id;buildIdx();buzz(14);
      var sb=q('submit');if(sb){sb.classList.add('done');sb.innerHTML='<svg class="ic ck" viewBox="0 0 24 24" aria-hidden="true"><path d="'+P.check+'" pathLength="1"/></svg>'}
      setTimeout(function(){opt.onDone(d,true)},sb?330:0);setTimeout(function(){S.flashId=null},1900);
      var addP=run('addRecord',d);addP.catch(function(er){S.recs=S.recs.filter(function(r){return r.id!==d.id});buildIdx();render();toast('Záznam sa neuložil. '+errMsg(er),{err:1})});
      toast((d.type==='Príjem'?'Príjem pridaný: ':'Výdavok pridaný: ')+eur(d.amt)+(d.desc?' ('+d.desc+')':''),{undo:function(){removeLocal(d.id);addP.catch(function(){}).then(function(){return run('deleteRecord',d.id)}).catch(function(er){toast(errMsg(er),{err:1})})}});
    }
  }
}
export function openAdd(){
  if(!S.loaded||!$('#login').hidden)return;
  if(isDesk()){var a=$('#qaf [data-r="amt"]');if(a){a.focus();a.scrollIntoView({block:'nearest'})}return}
  openModal('Nový záznam',function(root,close){mountForm(root,{onDone:function(){close();render()}})});
}
export function mountPanel(){
  var qa=$('#qa');if(!isDesk()){qa.innerHTML='';return}
  qa.innerHTML='<div class="qa-in"><h2 class="qa-h">Nový záznam</h2><div id="qaf"></div></div>';
  mountForm($('#qaf'),{onDone:function(){render();mountPanel();var a=$('#qaf [data-r="amt"]');if(a)a.focus()}});
}
export function openEdit(id){
  var rec=S.recs.filter(function(r){return r.id===id})[0];if(!rec)return;
  openModal('Upraviť záznam',function(root,close){
    mountForm(root,{rec:rec,onDone:function(){close();render()},onDelete:function(){askDelete(id,close)}});
    var dq=document.createElement('button');dq.type='button';dq.className='btn ghost';dq.innerHTML=ic('copy')+'Duplikovať';dq.title='Duplikovať s dnešným dátumom';dq.setAttribute('aria-label','Duplikovať s dnešným dátumom');dq.onclick=function(){dupNow(id,close)};var qs=$('.qsub',root);if(qs)qs.insertBefore(dq,qs.querySelector('[data-r="del"]'));
  });
}
