#!/usr/bin/env python3
"""Vygeneruje index.preview.html: kópia index.html s vymyslenými dátami a falošným API.
Nepotrebuje prihlásenie ani Apps Script. Je to jediný samostatný súbor (app.js je vložený dovnútra), dá sa poslať aj otvoriť kdekoľvek. Po zmene app.js alebo index.html ho vygeneruj znova.
Použitie: python3 tools/make-preview.py"""
import pathlib
root = pathlib.Path(__file__).resolve().parent.parent
html = (root / 'index.html').read_text(encoding='utf-8')
mock = r"""<script>
/* NÁHĽAD: vymyslené dáta, žiadne spojenie so serverom ani s tvojou tabuľkou */
window.APP_CONFIG={apiUrl:'https://preview.invalid/exec',clientId:'preview.apps.googleusercontent.com'};
(function(){
  try{localStorage.setItem('uc_sess',JSON.stringify({token:'preview',email:'nahlad@example.com',name:'Náhľad',exp:Date.now()+864e5}))}catch(e){}
  var seed=7;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
  function pad(n){return ('0'+n).slice(-2)}
  var now=new Date(),today=now.getFullYear()+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate());
  var cats=[['Výdavok','Potraviny','🛒'],['Výdavok','Stravovanie','🍽️'],['Výdavok','Doprava a auto','🚗'],['Výdavok','Bývanie a účty','🏠'],['Výdavok','Zdravie','💊'],['Výdavok','Predplatné a služby','📱'],['Výdavok','Zábava a voľný čas','🎟️'],['Výdavok','Cestovanie','✈️'],['Výdavok','Investície','📈',null,true],['Výdavok','Ostatné','📌'],['Príjem','Mzda','💼'],['Príjem','Dividendy','💰'],['Príjem','Ostatné príjmy','📌']]
   .map(function(c){return {type:c[0],name:c[1],icon:c[2],budget:c[1]==='Potraviny'?450:c[1]==='Stravovanie'?120:null,big:!!c[4]}});
  var items=[['Potraviny','Kaufland',[18,65]],['Potraviny','Lidl',[12,48]],['Stravovanie','Obed',[6,14]],['Stravovanie','Káva',[2,5]],['Doprava a auto','Benzín',[45,70]],['Zdravie','Lekáreň',[8,35]],['Zábava a voľný čas','Kino',[10,26]],['Cestovanie','Ubytovanie',[90,260]]];
  var recs=[],n=0;
  for(var mo=0;mo<7;mo++){
    var d0=new Date(now.getFullYear(),now.getMonth()-mo,1),y=d0.getFullYear(),m=d0.getMonth()+1;
    function add(day,type,cat,desc,amt){var ds=y+'-'+pad(m)+'-'+pad(day);if(ds>today)return;recs.push({id:'p'+(++n),date:ds,type:type,cat:cat,desc:desc,amt:Math.round(amt*100)/100,n:n})}
    add(15,'Výdavok','Bývanie a účty','Hypotéka',520);add(15,'Výdavok','Bývanie a účty','Internet',17.2);add(15,'Výdavok','Investície','ETF svet',250);add(10,'Príjem','Mzda','Výplata',2350);
    if(mo%3===0)add(20,'Príjem','Dividendy','Dividenda',38.5);
    for(var k=0;k<16;k++){var it=items[Math.floor(rnd()*items.length)];add(1+Math.floor(rnd()*27),'Výdavok',it[0],it[1],it[2][0]+rnd()*(it[2][1]-it[2][0]))}
  }
  var rules=[{id:'rp1',desc:'Hypotéka',type:'Výdavok',cat:'Bývanie a účty',amt:520,day:15,active:true,last:''},{id:'rp2',desc:'Internet',type:'Výdavok',cat:'Bývanie a účty',amt:17.2,day:15,active:true,last:''},{id:'rp3',desc:'ETF svet',type:'Výdavok',cat:'Investície',amt:250,day:15,active:true,last:''},{id:'rp4',desc:'Stará služba',type:'Výdavok',cat:'Predplatné a služby',amt:9.9,day:15,active:false,last:''}];
  function same(c,t,nm){return c.type===t&&c.name.toLowerCase()===String(nm).toLowerCase()}
  function recat(t,a,b){var k=0;recs.forEach(function(r){if(r.type===t&&r.cat===a){r.cat=b;k++}});rules.forEach(function(r){if(r.type===t&&r.cat===a)r.cat=b});return k}
  var API={
    getInitialData:function(){return {records:recs,categories:cats,rules:rules,today:today,title:'Domáce účtovníctvo (náhľad)',createdCount:0}},
    addRecord:function(r){recs.push(r);return r},updateRecord:function(r){return r},deleteRecord:function(){return true},
    saveRecurring:function(r){return {rules:rules,created:[]}},deleteRecurring:function(){return rules},
    addCategory:function(c){var nm=(c.name||'').trim();if(!nm)throw new Error('Chýba názov kategórie.');if(cats.some(function(x){return same(x,c.type,nm)}))throw new Error('Kategória s týmto názvom už existuje.');
      var o={type:c.type,name:nm,icon:c.icon||'📌',budget:c.budget||null,big:!!c.big};cats.push(o);return o},
    updateCategory:function(c){var nm=(c.name||'').trim();var cur=cats.filter(function(x){return same(x,c.type,c.oldName)})[0];if(!cur)throw new Error('Kategória sa nenašla.');
      if(nm.toLowerCase()!==c.oldName.toLowerCase()&&cats.some(function(x){return same(x,c.type,nm)}))throw new Error('Kategória s týmto názvom už existuje.');
      var old=cur.name;cur.name=nm;cur.icon=c.icon||'📌';cur.budget=c.budget||null;cur.big=!!c.big;if(old!==nm)recat(c.type,old,nm);return {type:cur.type,name:cur.name,icon:cur.icon,budget:cur.budget,big:cur.big}},
    deleteCategory:function(c){var fb=c.type==='Príjem'?'Ostatné príjmy':'Ostatné';if(c.name===fb)throw new Error('Túto kategóriu nemožno zmazať, používa sa ako predvolená.');
      var k=recat(c.type,c.name,fb);cats=cats.filter(function(x){return !same(x,c.type,c.name)});return {type:c.type,name:c.name,movedTo:fb,moved:k,fallbackAdded:null}}
  };
  window.fetch=function(url,opt){
    return new Promise(function(res){setTimeout(function(){
      var out;try{var req=JSON.parse(opt.body);out={ok:true,data:JSON.parse(JSON.stringify(API[req.fn](req.arg)))}}catch(e){out={ok:false,error:e.message}}
      res({json:function(){return Promise.resolve(out)}})},120)});
  };
  document.addEventListener('DOMContentLoaded',function(){
    var b=document.createElement('div');b.textContent='Náhľad s vymyslenými dátami. Zmeny sa nikam neukladajú.';
    b.style.cssText='position:fixed;left:8px;bottom:70px;z-index:99;background:#0f3d33;color:#fff;font:12px/1.3 sans-serif;padding:6px 10px;border-radius:8px;opacity:.85;pointer-events:none;max-width:150px';
    document.body.appendChild(b);
  });
})();
</script>"""
assert '<script src="config.js"></script>' in html
out = html.replace('<script src="config.js"></script>', mock)
# app.js vložený priamo, aby sa náhľad dal otvoriť ako jediný súbor (aj po stiahnutí)
appjs = (root / 'app.js').read_text(encoding='utf-8').replace('</script>', '<\\/script>')
assert '<script src="app.js"></script>' in out
out = out.replace('<script src="app.js"></script>', '<script>' + appjs + '</script>')
(root / 'index.preview.html').write_text(out, encoding='utf-8')
print('index.preview.html hotový')
