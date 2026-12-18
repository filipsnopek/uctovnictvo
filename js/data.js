import { $, S, base, esc, sortRecs } from './core.js';

export function catMeta(type,name){
  for(var i=0;i<S.cats.length;i++){var c=S.cats[i];if(c.type===type&&c.name===name)return c}
  return {type:type,name:name,icon:'pin',big:false};
}
/** Doplní podkategóriám farbu a „mimo bežných“ od nadradenej a zostaví mapu nadradených. Volá sa pri každom vykreslení. */
export function normCats(){
  var top={},par={};
  S.cats.forEach(function(c){if(!c.parent)top[c.type+'|'+c.name]=c});
  S.cats.forEach(function(c){
    var p=c.parent?top[c.type+'|'+c.parent]:null;
    if(c.parent&&!p){c.parent='';}
    if(p){par[c.type+'|'+c.name]=p.name;c.hue=p.icon;c.big=!!p.big}else{delete c.hue}
  });
  S.par=par;
}
/** Hlavná kategória: pre podkategóriu jej nadradená, inak sama. */
export function topOf(type,name){return (S.par||{})[type+'|'+name]||name}
/** „Doprava › Palivo“ pre podkategóriu, inak len názov. */
export function catLabel(type,name){var p=(S.par||{})[type+'|'+name];return p?p+' › '+name:name}
export function childrenOf(type,name){return catsOf(type).filter(function(c){return c.parent===name})}
/** Kategórie ako plochý strom: hlavná a hneď za ňou jej podkategórie (depth 1). Radené podľa používania. */
export function catTree(type){
  var cnt={};S.recs.forEach(function(r){if(r.type===type)cnt[r.cat]=(cnt[r.cat]||0)+1});
  var all=S.cats.filter(function(c){return c.type===type}),kids={},tot={};
  all.forEach(function(c){if(c.parent)(kids[c.parent]=kids[c.parent]||[]).push(c)});
  var tops=all.filter(function(c){return !c.parent});
  tops.forEach(function(c){tot[c.name]=(cnt[c.name]||0)+(kids[c.name]||[]).reduce(function(a,k){return a+(cnt[k.name]||0)},0)});
  tops.sort(function(a,b){return tot[b.name]-tot[a.name]});
  var out=[];
  tops.forEach(function(c){
    out.push(Object.assign({},c,{depth:0,total:tot[c.name]}));
    (kids[c.name]||[]).sort(function(a,b){return (cnt[b.name]||0)-(cnt[a.name]||0)}).forEach(function(k){out.push(Object.assign({},k,{depth:1,total:cnt[k.name]||0}))});
  });
  return out;
}
export function fallbackCat(t){return t==='Príjem'?'Ostatné príjmy':'Ostatné'}
export function catsOf(type){
  var cnt={};S.recs.forEach(function(r){if(r.type===type)cnt[r.cat]=(cnt[r.cat]||0)+1});
  return S.cats.filter(function(c){return c.type===type}).sort(function(a,b){return (cnt[b.name]||0)-(cnt[a.name]||0)});
}
export function buildIdx(){
  var idx={V:{},P:{}},full={V:{},P:{}};
  sortRecs(S.recs).forEach(function(r){
    var t=r.type==='Príjem'?'P':'V',b=base(r.desc);if(!b)return;
    var k=b.toLowerCase(),o=idx[t][k]||(idx[t][k]={name:b,n:0,cats:{},amts:[]});
    o.n++;o.cats[r.cat]=(o.cats[r.cat]||0)+1;if(o.amts.length<3)o.amts.push(r.amt);
    var f=r.desc.trim();if(f)full[t][f]=(full[t][f]||0)+1;
  });
  S.idx=idx;
  ['V','P'].forEach(function(t){
    var arr=Object.keys(full[t]).sort(function(a,b){return full[t][b]-full[t][a]}).slice(0,400);
    $('#dl'+t).innerHTML=arr.map(function(x){return '<option value="'+esc(x)+'">'}).join('');
  });
}
export function suggest(type,text){
  var o=S.idx[type==='Príjem'?'P':'V'][base(text).toLowerCase()];if(!o)return null;
  var best=null,bn=0;for(var c in o.cats)if(o.cats[c]>bn){best=c;bn=o.cats[c]}
  var fixed=o.amts.length>=3&&o.amts[0]===o.amts[1]&&o.amts[1]===o.amts[2]?o.amts[0]:null;
  return {cat:best,amt:fixed};
}
export function autoQuick(type){
  var o=S.idx[type==='Príjem'?'P':'V'];
  return Object.keys(o).map(function(k){return o[k]}).sort(function(a,b){return b.n-a.n}).slice(0,10).map(function(x){
    var s=suggest(type,x.name);return {name:x.name,cat:s&&s.cat||'',amt:s&&s.amt!=null?s.amt:null}});
}
export function topQuick(type){
  var mine=(S.quick||{})[type];
  return mine&&mine.length?mine:autoQuick(type);
}
export function hasMyQuick(type){var m=(S.quick||{})[type];return !!(m&&m.length)}
